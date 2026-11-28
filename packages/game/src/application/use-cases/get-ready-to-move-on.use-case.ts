import { PlayerNotInRoomError } from '../../domain/errors/player-not-in-room.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { keepSomeoneInTheGap } from '../../domain/services/keep-someone-in-the-gap.ts';
import { handOverHostIfAway } from '../../domain/services/host-handover.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findCurrentGame } from './find-current-game.ts';
import { notifyGame } from './notify-game.ts';
import { recordEndIfJustEnded } from './record-usage.ts';
import type { Usage } from '../ports/usage.port.ts';

export interface GetReadyToMoveOnInput {
  readonly roomId: string;
  readonly playerId: string;
  /**
   * The position of the round whose reveal the player is ready to move on from or, from a screen of
   * the game results, the number of rounds plus the number of that screen.
   */
  readonly fromPosition: number;
}

/**
 * Any player is ready to move on from the reveal of a round or from a screen of the game results,
 * and everyone hears it. Once every connected player still in the game is, everyone moves on, as
 * the host would take them. A host still disconnected when the game ends hands the role over, so
 * someone can start the rematch.
 */
export class GetReadyToMoveOnUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #notifier: PlayerNotifier;
  readonly #clock: Clock;
  readonly #randomness: Randomness;
  readonly #usage: Usage;

  constructor(
    roomRepository: RoomRepository,
    gameRepository: GameRepository,
    notifier: PlayerNotifier,
    clock: Clock,
    usage: Usage,
    randomness: Randomness,
  ) {
    this.#randomness = randomness;
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#notifier = notifier;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({ roomId, playerId, fromPosition }: GetReadyToMoveOnInput): Promise<void> {
    const { room, game } = await findCurrentGame(
      this.#roomRepository,
      this.#gameRepository,
      roomId,
    );
    if (!room.hasPlayer(playerId)) throw new PlayerNotInRoomError(playerId);

    const stageBefore = game.stage.kind;
    if (game.getReadyToMoveOn(playerId, fromPosition, room.connectedPlayerIds, this.#clock.now())) {
      keepSomeoneInTheGap(room, game, this.#randomness);
    }
    if (game.stage.kind === 'ended') handOverHostIfAway(room, game);
    const gameEvents = game.pullEvents();
    if (gameEvents.length === 0) return;
    const roomEvents = room.pullEvents();
    await this.#gameRepository.save(game);
    if (roomEvents.length > 0) await this.#roomRepository.save(room);
    await recordEndIfJustEnded(this.#usage, room, game, stageBefore);

    await notifyGame({ room, game }, { roomEvents, gameEvents }, this.#notifier);
  }
}
