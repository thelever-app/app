import type { FirstAccessRepository } from '../ports/first-access-repository.port.ts';

/**
 * Whether an identity was already an adult at a moment, by the age it declared. Who never declared
 * it, or never opened the app, is taken for under 18.
 */
export interface WasAdultOn {
  execute(identity: string, on: Date): Promise<boolean>;
}

export class WasAdultOnUseCase implements WasAdultOn {
  readonly #repository: FirstAccessRepository;

  constructor(repository: FirstAccessRepository) {
    this.#repository = repository;
  }

  async execute(identity: string, on: Date): Promise<boolean> {
    const firstAccess = await this.#repository.findByIdentity(identity);
    return firstAccess !== undefined && !firstAccess.isUnderEighteen(on);
  }
}
