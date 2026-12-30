import type { DatasetConsent, DeletionLog } from '@thelever-app/consent';
import type {
  LogDatasetConsentWithdrawal,
  LogGameConsentWithdrawal,
} from '@thelever-app/identity/published';

/** The deletion log is Identity's. */
export class DeletionLogInIdentity implements DeletionLog {
  readonly #logOfTheGame: LogGameConsentWithdrawal;
  readonly #logOfTheDataset: LogDatasetConsentWithdrawal;

  constructor(
    logOfTheGame: LogGameConsentWithdrawal,
    logOfTheDataset: LogDatasetConsentWithdrawal,
  ) {
    this.#logOfTheGame = logOfTheGame;
    this.#logOfTheDataset = logOfTheDataset;
  }

  async gameConsentWithdrawn(identity: string): Promise<void> {
    await this.#logOfTheGame.execute(identity);
  }

  async datasetConsentWithdrawn(identity: string, consent: DatasetConsent): Promise<void> {
    await this.#logOfTheDataset.execute(identity, consent);
  }
}
