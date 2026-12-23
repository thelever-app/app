import { isInTheCatalog } from '../open-by-link.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

/**
 * What Dilemmas publishes to the other contexts for a like from the catalog: the version of that
 * dilemma that identity would like; null if it cannot, since the catalog does not show the dilemma
 * or the identity created it.
 */
export interface LikeableFromCatalog {
  execute(input: { readonly dilemmaId: string; readonly identity: string }): Promise<number | null>;
}

export class LikeableFromCatalogUseCase implements LikeableFromCatalog {
  readonly #dilemmaRepository: DilemmaRepository;

  constructor(dilemmaRepository: DilemmaRepository) {
    this.#dilemmaRepository = dilemmaRepository;
  }

  async execute({
    dilemmaId,
    identity,
  }: {
    readonly dilemmaId: string;
    readonly identity: string;
  }): Promise<number | null> {
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    return dilemma && isInTheCatalog(dilemma) && !dilemma.isCreatedBy(identity)
      ? dilemma.version
      : null;
  }
}
