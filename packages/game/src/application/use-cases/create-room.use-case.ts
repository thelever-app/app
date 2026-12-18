import { Room } from '../../domain/entities/room.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { RoomCodeVO } from '../../domain/vos/room-code.vo.ts';
import { RoomCodeUnavailableError } from '../errors/room-code-unavailable.error.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import { findLobbyDilemmas } from './find-lobby-dilemmas.ts';
import { recordUsage } from './record-usage.ts';
import type { Usage } from '../ports/usage.port.ts';

/** With over 28 million codes, ten taken in a row means something is wrong, not bad luck. */
const CODE_ATTEMPTS = 10;

export interface CreateRoomInput {
  readonly hostNickname: string;
  /** Who creates the room, from their verified token. */
  readonly hostIdentity: string;
  /** The ambience the host chose, which sets up the room. */
  readonly ambience: string;
  /** The avatar the host chose before creating the room. */
  readonly hostAvatar: { readonly face: string; readonly hair: string; readonly color: string };
  /** The language of the device of the host or, with a first dilemma, the language of that dilemma. */
  readonly dilemmaLanguage: string;
  /**
   * A dilemma in that language, for the first round, specific: of the general catalog, in
   * exploration or a private one of the host that can be played.
   */
  readonly firstRoundDilemmaId?: string;
  /** The dilemmas the device of the host says they played. */
  readonly hostPlayedDilemmaIds?: readonly string[];
}

export interface CreateRoomOutput {
  readonly roomId: string;
  readonly code: string;
  readonly hostId: string;
}

/**
 * A player creates a room, with a code no other room has, and becomes its host; from the public page
 * of a dilemma, a room whose first round is that dilemma.
 */
export class CreateRoomUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #idGenerator: IdGenerator;
  readonly #randomness: Randomness;
  readonly #clock: Clock;
  readonly #sealProvider: SealProvider;
  readonly #usage: Usage;

  constructor(
    roomRepository: RoomRepository,
    dilemmaCatalog: DilemmaCatalog,
    idGenerator: IdGenerator,
    randomness: Randomness,
    clock: Clock,
    /** Whether the host is under 18, by the age they declared. */
    sealProvider: SealProvider,
    usage: Usage,
  ) {
    this.#roomRepository = roomRepository;
    this.#dilemmaCatalog = dilemmaCatalog;
    this.#idGenerator = idGenerator;
    this.#randomness = randomness;
    this.#clock = clock;
    this.#sealProvider = sealProvider;
    this.#usage = usage;
  }

  async execute({ firstRoundDilemmaId, ...input }: CreateRoomInput): Promise<CreateRoomOutput> {
    const [firstRoundDilemma] =
      firstRoundDilemmaId === undefined
        ? []
        : await findLobbyDilemmas(
            this.#dilemmaCatalog,
            input.dilemmaLanguage,
            [firstRoundDilemmaId],
            input.hostIdentity,
            { alsoInExploration: true },
          );
    const code = await this.#freeCode();
    const { face, hair, color } = input.hostAvatar;
    const hostAvatar = new AvatarVO(face, hair, color);
    const createdAt = this.#clock.now();
    const { underEighteen: hostUnderEighteen } = await this.#sealProvider.sealFor(
      input.hostIdentity,
    );
    const room = Room.create(
      {
        ...input,
        hostAvatar,
        hostUnderEighteen,
        code,
        createdAt,
        ...(firstRoundDilemma && { firstRoundDilemma }),
      },
      this.#idGenerator,
    );

    await this.#roomRepository.save(room);
    await recordUsage(this.#usage, {
      kind: 'room-created',
      identity: input.hostIdentity,
      roomId: room.id,
    });

    return { roomId: room.id, code: room.code, hostId: room.host.id };
  }

  async #freeCode(): Promise<string> {
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const code = RoomCodeVO.generate(this.#randomness).value;
      if (!(await this.#roomRepository.findByCode(code))) return code;
    }
    throw new RoomCodeUnavailableError();
  }
}
