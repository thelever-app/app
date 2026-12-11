import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { HistoryRepository } from '../ports/history-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { EraseGameData } from './erase-game-data.use-case.ts';

/** How another context passes to an account what a device had in this one. */
export interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/**
 * A device signs in to an account: its player in each room, or that the room expelled it, its member
 * in each sent game and league, its likes and the history kept for it are of the account. Where the account already is, the
 * account wins: the device leaves as whoever deletes their data, and a dilemma both liked keeps the
 * like of the account.
 */
export class MergeIdentityUseCase implements MergeIdentity {
  readonly #rooms: RoomRepository;
  readonly #sentGames: SentGameRepository;
  readonly #leagues: LeagueRepository;
  readonly #likes: DilemmaLikes;
  readonly #history: HistoryRepository;
  readonly #eraseGameData: EraseGameData;

  constructor({
    rooms,
    sentGames,
    leagues,
    likes,
    history,
    eraseGameData,
  }: {
    readonly rooms: RoomRepository;
    readonly sentGames: SentGameRepository;
    readonly leagues: LeagueRepository;
    readonly likes: DilemmaLikes;
    readonly history: HistoryRepository;
    readonly eraseGameData: EraseGameData;
  }) {
    this.#rooms = rooms;
    this.#sentGames = sentGames;
    this.#leagues = leagues;
    this.#likes = likes;
    this.#history = history;
    this.#eraseGameData = eraseGameData;
  }

  async execute({ from, into }: { from: string; into: string }): Promise<void> {
    for (const roomId of await this.#rooms.findIdsTiedTo(from)) {
      const room = await this.#rooms.findById(roomId);
      if (room?.relink(from, into)) await this.#rooms.save(room);
    }
    for (const sentGameId of await this.#sentGames.findIdsWith(from)) {
      const game = await this.#sentGames.findById(sentGameId);
      if (game?.relink(from, into)) await this.#sentGames.save(game);
    }
    for (const leagueId of await this.#leagues.findIdsWith(from)) {
      const league = await this.#leagues.findById(leagueId);
      if (league?.relink(from, into)) await this.#leagues.save(league);
    }
    await this.#likes.moveAllOf(from, into);
    await this.#history.moveAllOf(from, into);
    // What is still of the device is where the account already was.
    await this.#eraseGameData.execute(from);
  }
}
