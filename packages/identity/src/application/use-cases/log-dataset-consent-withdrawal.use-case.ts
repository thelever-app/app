import { DataDeletion, type DeletionReason } from '../../domain/entities/data-deletion.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { DataDeletionRepository } from '../ports/data-deletion-repository.port.ts';
import type { DatasetConsentName } from '../ports/personal-data-store.port.ts';

/** An identity withdrew the research consent or the commercial licence consent: what the log keeps. */
export interface LogDatasetConsentWithdrawal {
  execute(identity: string, consent: DatasetConsentName): Promise<void>;
}

const REASONS: Readonly<Record<DatasetConsentName, DeletionReason>> = {
  research: 'research-consent-withdrawn',
  'commercial-licence': 'commercial-licence-consent-withdrawn',
};

/**
 * Keeps in the deletion log that an identity withdrew one of the consents about the dataset,
 * already done, so that it is withdrawn again after a backup is restored.
 */
export class LogDatasetConsentWithdrawalUseCase implements LogDatasetConsentWithdrawal {
  readonly #deletions: DataDeletionRepository;
  readonly #ids: IdGenerator;
  readonly #clock: Clock;

  constructor(deletions: DataDeletionRepository, ids: IdGenerator, clock: Clock) {
    this.#deletions = deletions;
    this.#ids = ids;
    this.#clock = clock;
  }

  async execute(identity: string, consent: DatasetConsentName): Promise<void> {
    const now = this.#clock.now();
    const deletion = DataDeletion.request({
      id: this.#ids.generate(),
      identity,
      reason: REASONS[consent],
      now,
    });
    deletion.erased(now);
    await this.#deletions.save(deletion);
  }
}
