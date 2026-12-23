import { DilemmaNotLikeableError } from '../../domain/errors/dilemma-not-likeable.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';

export interface LikeFromCatalogInput {
  readonly identity: string;
  readonly dilemmaId: string;
  /** Whether they like it, or take the like back. */
  readonly liked: boolean;
}

/**
 * From the catalog, a player likes a public dilemma they did not create, or takes that like back:
 * one given after playing it stays as it is.
 */
export class LikeFromCatalogUseCase {
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #likes: DilemmaLikes;
  readonly #seals: SealProvider;
  readonly #clock: Clock;

  constructor(
    dilemmaCatalog: DilemmaCatalog,
    likes: DilemmaLikes,
    seals: SealProvider,
    clock: Clock,
  ) {
    this.#dilemmaCatalog = dilemmaCatalog;
    this.#likes = likes;
    this.#seals = seals;
    this.#clock = clock;
  }

  async execute({ identity, dilemmaId, liked }: LikeFromCatalogInput): Promise<void> {
    const version = await this.#dilemmaCatalog.likeableFromCatalog(dilemmaId, identity);
    if (version === null) throw new DilemmaNotLikeableError(dilemmaId);
    if (!liked) {
      await this.#likes.unlikeFromCatalog(identity, dilemmaId);
      return;
    }
    await this.#likes.likeFromCatalog({
      identity,
      dilemmaId,
      version,
      seal: await this.#seals.sealFor(identity),
      at: this.#clock.now(),
    });
  }
}
