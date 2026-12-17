import { familyIdsOf } from '../dilemma-family.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

/** How another context learns which dilemmas go with one: its original and its translations. */
export interface FindDilemmaFamily {
  execute(dilemmaId: string): Promise<readonly string[]>;
}

export class FindDilemmaFamilyUseCase implements FindDilemmaFamily {
  readonly #repository: DilemmaRepository;
  readonly #languages: readonly string[];

  /** `languages`: every language a dilemma of the catalog is played in. */
  constructor(repository: DilemmaRepository, languages: readonly string[]) {
    this.#repository = repository;
    this.#languages = languages;
  }

  async execute(dilemmaId: string): Promise<readonly string[]> {
    return familyIdsOf(this.#repository, dilemmaId, this.#languages);
  }
}
