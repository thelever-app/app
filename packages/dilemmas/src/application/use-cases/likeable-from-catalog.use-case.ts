import { isInTheCatalog } from '../open-by-link.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

/**
 * What Dilemmas publishes to the other contexts for a like from the catalog: whether that identity
 * can give it to that dilemma, one the catalog shows that it did not create.
 */
export interface LikeableFromCatalog {
  execute(input: { readonly dilemmaId: string; readonly identity: string }): Promise<boolean>;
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
  }): Promise<boolean> {
    const dilemma = await this.#dilemmaRepository.findById(dilemmaId);
    return dilemma !== undefined && isInTheCatalog(dilemma) && !dilemma.isCreatedBy(identity);
  }
}
