import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import { privateDilemmaOf } from '../private-dilemmas.ts';

export interface DiscardDilemmaChangesInput {
  readonly identity: string;
  readonly dilemmaId: string;
}

/** A player discards the changes in review of a private dilemma: games keep playing it as it was. */
export class DiscardDilemmaChangesUseCase {
  readonly #repository: DilemmaRepository;

  constructor(repository: DilemmaRepository) {
    this.#repository = repository;
  }

  async execute({ identity, dilemmaId }: DiscardDilemmaChangesInput): Promise<void> {
    const dilemma = await privateDilemmaOf(this.#repository, identity, dilemmaId);
    if (dilemma.discardChanges()) await this.#repository.save(dilemma);
  }
}
