import type { DatasetConsent } from '../../domain/vos/dataset-consent.vo.ts';

/**
 * Where it is kept that the game data of an identity were deleted, to delete them again after a
 * restore; and that it withdrew a consent about the dataset, to withdraw it again.
 */
export interface DeletionLog {
  gameConsentWithdrawn(identity: string): Promise<void>;
  datasetConsentWithdrawn(identity: string, consent: DatasetConsent): Promise<void>;
}
