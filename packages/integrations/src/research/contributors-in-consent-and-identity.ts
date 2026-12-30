import type { FindResearchId } from '@thelever-app/consent/published';
import type { WasAdultOn } from '@thelever-app/identity/published';
import type { Contributor, Contributors } from '@thelever-app/research';

/** Who may enter the dataset: by their research consent in Consent and their age in Identity. */
export class ContributorsInConsentAndIdentity implements Contributors {
  readonly #findResearchId: FindResearchId;
  readonly #wasAdultOn: WasAdultOn;

  constructor(findResearchId: FindResearchId, wasAdultOn: WasAdultOn) {
    this.#findResearchId = findResearchId;
    this.#wasAdultOn = wasAdultOn;
  }

  async find(identity: string, playedOn: string): Promise<Contributor> {
    return {
      researchConsent: (await this.#findResearchId.execute(identity)) ?? null,
      adultWhenPlaying: await this.#wasAdultOn.execute(
        identity,
        new Date(`${playedOn}T00:00:00.000Z`),
      ),
    };
  }
}
