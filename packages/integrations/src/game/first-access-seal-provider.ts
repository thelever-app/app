import type {
  GetConsent,
  GetResearchConsent,
  ObjectsToAnalytics,
} from '@thelever-app/consent/published';
import type { Seal, SealProvider } from '@thelever-app/game';
import type { GetFirstAccess } from '@thelever-app/identity/published';

/**
 * The seal of a player from their first access: the version of the game consent they gave last,
 * those of the research and commercial licence consents that stand, and whether they are under 18
 * today, which they are while they have not declared their age.
 */
export class FirstAccessSealProvider implements SealProvider {
  readonly #getFirstAccess: GetFirstAccess;
  readonly #getConsent: GetConsent;
  readonly #objectsToAnalytics: ObjectsToAnalytics;
  readonly #getResearchConsent: GetResearchConsent;

  constructor(
    getFirstAccess: GetFirstAccess,
    getConsent: GetConsent,
    objectsToAnalytics: ObjectsToAnalytics,
    getResearchConsent: GetResearchConsent,
  ) {
    this.#getFirstAccess = getFirstAccess;
    this.#getConsent = getConsent;
    this.#objectsToAnalytics = objectsToAnalytics;
    this.#getResearchConsent = getResearchConsent;
  }

  async sealFor(identity: string): Promise<Seal> {
    const [firstAccess, consent, objects, research] = await Promise.all([
      this.#getFirstAccess.execute(identity),
      this.#getConsent.execute(identity),
      this.#objectsToAnalytics.execute(identity),
      this.#getResearchConsent.execute(identity),
    ]);
    return {
      gameConsentVersion: String(consent.gameConsentVersion ?? 0),
      researchConsentVersion: versionOf(research.researchVersion),
      commercialLicenceConsentVersion: versionOf(research.commercialLicenceVersion),
      underEighteen: firstAccess?.underEighteen ?? true,
      objectsToAnalytics: objects,
    };
  }
}

function versionOf(version: number | undefined): string | null {
  return version === undefined ? null : String(version);
}
