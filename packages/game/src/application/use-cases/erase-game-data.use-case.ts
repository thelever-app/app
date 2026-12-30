import type { HistoryRepository } from '../ports/history-repository.port.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { moveOnIfEveryoneIsReady } from '../../domain/services/move-on-if-everyone-is-ready.ts';
import { revealIfEveryoneAnswered } from '../../domain/services/reveal-if-everyone-answered.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { notifyGame } from './notify-game.ts';
import { notifyRoom } from './notify-room.ts';

/** How another context deletes the game data of an identity. */
export interface EraseGameData {
  execute(identity: string): Promise<void>;
}

/**
 * Who withdrew the game consent or deleted their data keeps nothing in the rooms that are still
 * kept: they leave each one, their answers, predictions and reactions go, and so do those of the
 * others about them; for the others they stay as the generic nickname of the room, tied to nobody.
 * From a lobby they are simply out of it. In each sent game, the member they claimed, or kept for
 * them, is free again, without their answers nor what the others predicted about them. They leave
 * each league, and every day of it forgets their answer, what the others predicted about them and
 * their points.
 */
export class EraseGameDataUseCase implements EraseGameData {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #notifier: PlayerNotifier;
  readonly #clock: Clock;
  readonly #randomness: Randomness;
  readonly #sentGameRepository: SentGameRepository | undefined;
  readonly #leagues:
    { readonly leagues: LeagueRepository; readonly days: LeagueDayRepository } | undefined;
  readonly #history: HistoryRepository | undefined;

  constructor(
    roomRepository: RoomRepository,
    gameRepository: GameRepository,
    notifier: PlayerNotifier,
    clock: Clock,
    randomness: Randomness,
    sentGameRepository?: SentGameRepository,
    leagues?: { readonly leagues: LeagueRepository; readonly days: LeagueDayRepository },
    history?: HistoryRepository,
  ) {
    this.#history = history;
    this.#leagues = leagues;
    this.#randomness = randomness;
    this.#sentGameRepository = sentGameRepository;
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#notifier = notifier;
    this.#clock = clock;
  }

  async execute(identity: string): Promise<void> {
    const players: string[] = [];
    for (const roomId of await this.#roomRepository.findIdsTiedTo(identity)) {
      const player = await this.#eraseFrom(roomId, identity);
      if (player) players.push(player);
    }
    await this.#history?.forget(identity, players);
    const sentGames = this.#sentGameRepository;
    if (sentGames) {
      for (const sentGameId of await sentGames.findIdsWith(identity)) {
        const game = await sentGames.findById(sentGameId);
        if (!game) continue;
        game.forget(identity);
        await sentGames.save(game);
      }
    }
    if (this.#leagues) await this.#eraseFromLeagues(identity, this.#leagues);
  }

  async #eraseFromLeagues(
    identity: string,
    { leagues, days }: { readonly leagues: LeagueRepository; readonly days: LeagueDayRepository },
  ): Promise<void> {
    for (const leagueId of await leagues.findIdsWith(identity)) {
      const league = await leagues.findById(leagueId);
      const member = league?.forget(identity);
      if (!league || !member) continue;
      for (const day of await days.findBetween(league.id, '0000-01-01', '9999-12-31')) {
        day.forgetMember(member.id);
        await days.save(day);
      }
      if (league.members.length === 0) {
        await leagues.delete(league.id);
      } else {
        await leagues.save(league);
      }
    }
  }

  /** The player the identity was in the room, if it played there. */
  async #eraseFrom(roomId: string, identity: string): Promise<string | undefined> {
    const room = await this.#roomRepository.findById(roomId);
    if (!room) return undefined;
    const player = room.playerWith(identity);
    if (!player) {
      // Expelled, or gone after playing: the room forgets the identity, which nobody in it sees.
      room.forget(identity);
      await this.#roomRepository.save(room);
      return undefined;
    }
    const now = this.#clock.now();
    const games = [];
    for (const gameId of await this.#gameRepository.idsOfRoom(roomId)) {
      const game = await this.#gameRepository.findById(gameId);
      if (game) games.push(game);
    }
    const current = games.find(({ id }) => id === room.currentGameId);

    const wasOpen = room.isOpenAt(now);
    if (room.isInLobby) {
      room.leave(player.id, [], now);
    } else if (!room.hasLeft(player.id)) {
      room.leave(player.id, current?.playerIds ?? [], now);
    }
    for (const game of games) game.forget(player.id);
    // A closed room is as its group left it: nothing is revealed in it any more.
    if (current && wasOpen && !room.isInLobby) {
      if (!current.runOutRound(now)) {
        revealIfEveryoneAnswered(room, current, now);
        moveOnIfEveryoneIsReady(room, current, now, this.#randomness);
      }
    }
    room.forget(identity);

    const roomEvents = room.pullEvents();
    await this.#roomRepository.save(room);
    for (const game of games) await this.#gameRepository.save(game);
    if (current) {
      await notifyGame(
        { room, game: current },
        { roomEvents, gameEvents: current.pullEvents() },
        this.#notifier,
      );
    } else {
      await notifyRoom(room, roomEvents, this.#notifier);
    }
    return player.id;
  }
}
