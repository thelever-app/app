import type { AccountRepository } from '../ports/account-repository.port.ts';
import type { PersonalDataStore } from '../ports/personal-data-store.port.ts';

/**
 * Everything the personal data stores keep of a holder, one section each, as the file a player
 * downloads; the stores that keep nothing of it are left out. With an account that has the
 * identities of devices merged into it, each section lists what each identity keeps.
 */
export class ExportPersonalDataUseCase {
  readonly #stores: readonly PersonalDataStore[];
  readonly #accounts: AccountRepository;

  constructor(stores: readonly PersonalDataStore[], accounts: AccountRepository) {
    this.#stores = stores;
    this.#accounts = accounts;
  }

  async execute(identity: string): Promise<Record<string, unknown>> {
    const identities = (await this.#accounts.findByIdentity(identity))?.identities ?? [identity];
    const sections: Record<string, unknown> = {};
    for (const store of this.#stores) {
      const kept = [];
      for (const each of identities) {
        const data = await store.export(each);
        if (data !== undefined) kept.push({ identity: each, data });
      }
      if (identities.length === 1) {
        if (kept[0]) sections[store.section] = kept[0].data;
      } else if (kept.length > 0) {
        sections[store.section] = kept;
      }
    }
    return sections;
  }
}
