import type { RequestToComeBackStatus } from '../../domain/entities/room.ts';
import { RequestToComeBackNotFoundError } from '../../domain/errors/request-to-come-back-not-found.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { PlayerNotifier } from '../ports/player-notifier.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import { findRoom } from './find-room.ts';
import { notifyGame } from './notify-game.ts';
import { notifyRoom } from './notify-room.ts';

export interface RequestToComeBackInput {
  readonly roomId: string;
  /** Who asks, from their verified token: someone expelled from the room. */
  readonly identity: string;
}

/** Where the request to come back is for who asked, and whether letting them in took them into a game in progress. */
export interface RequestToComeBackOutput {
  readonly status: RequestToComeBackStatus;
  readonly joinedLate: boolean;
}

/** Someone expelled asks the host to let them back in, as the player they were; the host learns it. */
export class RequestToComeBackUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #notifier: PlayerNotifier;
  readonly #clock: Clock;

  constructor(roomRepository: RoomRepository, notifier: PlayerNotifier, clock: Clock) {
    this.#roomRepository = roomRepository;
    this.#notifier = notifier;
    this.#clock = clock;
  }

  async execute({ roomId, identity }: RequestToComeBackInput): Promise<RequestToComeBackStatus> {
    const room = await findRoom(this.#roomRepository, roomId);

    room.requestToComeBack(identity, this.#clock.now());
    const events = room.pullEvents();
    await this.#roomRepository.save(room);
    await Promise.allSettled(events.map((event) => this.#notifier.notify([room.host.id], event)));
    return 'waiting';
  }
}

/** Who waits to come back asks how it goes, which keeps their request alive. */
export class CheckRequestToComeBackUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #clock: Clock;

  constructor(roomRepository: RoomRepository, gameRepository: GameRepository, clock: Clock) {
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#clock = clock;
  }

  async execute({ roomId, identity }: RequestToComeBackInput): Promise<RequestToComeBackOutput> {
    const room = await findRoom(this.#roomRepository, roomId);

    const status = room.requestToComeBackOf(identity, this.#clock.now());
    if (status === 'waiting') await this.#roomRepository.save(room);
    const player = room.playerWith(identity);
    const gameId = room.currentGameId;
    const game =
      status === 'let-in' && gameId ? await this.#gameRepository.findById(gameId) : undefined;
    const joinedLate =
      player !== undefined && game?.stage.kind === 'rounds' && game.playerIds.includes(player.id);
    return { status, joinedLate };
  }
}

/** Who waits to come back stops asking; the host no longer sees it. */
export class CancelRequestToComeBackUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #notifier: PlayerNotifier;

  constructor(roomRepository: RoomRepository, notifier: PlayerNotifier) {
    this.#roomRepository = roomRepository;
    this.#notifier = notifier;
  }

  async execute({ roomId, identity }: RequestToComeBackInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);

    room.cancelRequestToComeBack(identity);
    const events = room.pullEvents();
    if (events.length === 0) return;
    await this.#roomRepository.save(room);
    await Promise.allSettled(events.map((event) => this.#notifier.notify([room.host.id], event)));
  }
}

export interface AnswerRequestToComeBackInput {
  readonly roomId: string;
  /** The host, who answers. */
  readonly hostId: string;
  /** The player that whoever asks was. */
  readonly playerId: string;
  readonly letIn: boolean;
}

/**
 * The host lets back in someone expelled, or not. Let in, they are a player of the room again and,
 * with a game in its rounds, they join it late like anyone else; everyone sees them.
 */
export class AnswerRequestToComeBackUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #notifier: PlayerNotifier;
  readonly #idGenerator: IdGenerator;
  readonly #randomness: Randomness;
  readonly #clock: Clock;
  readonly #sealProvider: SealProvider;

  constructor(ports: {
    readonly roomRepository: RoomRepository;
    readonly gameRepository: GameRepository;
    readonly notifier: PlayerNotifier;
    readonly idGenerator: IdGenerator;
    readonly randomness: Randomness;
    readonly clock: Clock;
    /** Whether who comes back is under 18, by the age they declared. */
    readonly sealProvider: SealProvider;
  }) {
    this.#roomRepository = ports.roomRepository;
    this.#gameRepository = ports.gameRepository;
    this.#notifier = ports.notifier;
    this.#idGenerator = ports.idGenerator;
    this.#randomness = ports.randomness;
    this.#clock = ports.clock;
    this.#sealProvider = ports.sealProvider;
  }

  async execute({ roomId, hostId, playerId, letIn }: AnswerRequestToComeBackInput): Promise<void> {
    const room = await findRoom(this.#roomRepository, roomId);
    const identity = room.identityAskingAs(playerId);
    if (!identity) throw new RequestToComeBackNotFoundError(playerId);
    const { underEighteen } = await this.#sealProvider.sealFor(identity);

    const player = room.answerRequestToComeBack(
      hostId,
      playerId,
      letIn,
      { underEighteen },
      this.#idGenerator,
      this.#randomness,
      this.#clock.now(),
    );
    const roomEvents = room.pullEvents();
    await this.#roomRepository.save(room);
    const gameId = room.currentGameId;
    const game = gameId ? await this.#gameRepository.findById(gameId) : undefined;
    if (!game) {
      await notifyRoom(room, roomEvents, this.#notifier);
      return;
    }
    if (player && game.stage.kind === 'rounds' && !game.playerIds.includes(player.id)) {
      game.joinLate(player.id, this.#randomness);
      await this.#gameRepository.save(game);
    }
    await notifyGame({ room, game }, { roomEvents, gameEvents: game.pullEvents() }, this.#notifier);
  }
}
