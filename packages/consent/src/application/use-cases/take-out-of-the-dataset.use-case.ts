import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';
import type { ResearchDataset } from '../ports/research-dataset.port.ts';

export interface TakeOutOfTheDatasetOutput {
  /** How many retired research ids it deleted the research records of. */
  readonly takenOut: number;
}

/**
 * Deletes the research records of every retired research id, and then the id, so nothing links to
 * them any more: those of who withdrew the research consent or deleted their data, and of the
 * device whose account had answered on its own. One it cannot delete does not stop the others; it
 * fails at the end, so the next run tries again.
 */
export class TakeOutOfTheDatasetUseCase {
  readonly #repository: ResearchConsentRepository;
  readonly #dataset: ResearchDataset;
  readonly #runCommand: <T>(command: () => Promise<T>) => Promise<T>;

  constructor(
    repository: ResearchConsentRepository,
    dataset: ResearchDataset,
    /** Runs each identity in a command of its own, so one that fails does not undo the others. */
    runCommand: <T>(command: () => Promise<T>) => Promise<T> = (command) => command(),
  ) {
    this.#repository = repository;
    this.#dataset = dataset;
    this.#runCommand = runCommand;
  }

  async execute(): Promise<TakeOutOfTheDatasetOutput> {
    let takenOut = 0;
    const errors: unknown[] = [];
    for (const identity of await this.#repository.findIdentitiesWithRetiredResearchIds()) {
      try {
        takenOut += await this.#runCommand(() => this.#takeOut(identity));
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, `${errors.length} players could not be taken out`);
    }
    return { takenOut };
  }

  async #takeOut(identity: string): Promise<number> {
    const consent = await this.#repository.findByIdentity(identity);
    const { retiredResearchIds } = consent.toSnapshot();
    for (const { researchId } of retiredResearchIds) {
      await this.#dataset.takeOut(researchId);
      consent.forgetRetiredResearchId(researchId);
    }
    await this.#repository.save(consent);
    return retiredResearchIds.length;
  }
}
