import type { Clock } from '../../domain/ports/clock.port.ts';
import { SentGameNotClosedError } from '../../domain/errors/sent-game-not-closed.error.ts';
import { DilemmaNotRevealedError } from '../../domain/errors/dilemma-not-revealed.error.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGameOf } from './find-sent-game.ts';

export interface LikeSentDilemmaInput {
  readonly identity: string;
  readonly sentGameId: string;
  /** The position of the dilemma whose reveal the member sees. */
  readonly position: number;
  /** Whether they like it, or take the like back. */
  readonly liked: boolean;
}

/** In the result of a sent game, a member likes the dilemma of a reveal, or takes it back. */
export class LikeSentDilemmaUseCase {
  readonly #repository: SentGameRepository;
  readonly #likes: DilemmaLikes;
  readonly #sealProvider: SealProvider;
  readonly #clock: Clock;

  constructor(
    repository: SentGameRepository,
    likes: DilemmaLikes,
    sealProvider: SealProvider,
    clock: Clock,
  ) {
    this.#repository = repository;
    this.#likes = likes;
    this.#sealProvider = sealProvider;
    this.#clock = clock;
  }

  async execute({ identity, sentGameId, position, liked }: LikeSentDilemmaInput): Promise<void> {
    const { game } = await findSentGameOf(this.#repository, sentGameId, identity);
    const at = this.#clock.now();
    if (!game.isClosedAt(at)) throw new SentGameNotClosedError(sentGameId);
    const dilemma = game.dilemmas[position];
    if (!dilemma) throw new DilemmaNotRevealedError(position);
    if (!liked) {
      await this.#likes.unlike(identity, dilemma.dilemmaId);
      return;
    }
    await this.#likes.like({
      identity,
      dilemmaId: dilemma.dilemmaId,
      version: dilemma.version,
      seal: await this.#sealProvider.sealFor(identity),
      at,
    });
  }
}
