import { LicenceNeedsResearchError } from '../errors/licence-needs-research.error.ts';
import { NotCurrentVersionError } from '../errors/not-current-version.error.ts';
import type { DatasetConsent, DatasetConsentVersions } from '../vos/dataset-consent.vo.ts';

/**
 * The version of a consent an identity gave, and when, which proves it (art. 7.1 GDPR); and when
 * it was withdrawn, which keeps the proof of what was given before.
 */
export interface ConsentGrant {
  readonly version: number;
  readonly givenAt: Date;
  /** Null while it stands. */
  readonly withdrawnAt: Date | null;
}

/** A research id whose consent was withdrawn, kept until its research records are deleted. */
export interface RetiredResearchId {
  readonly researchId: string;
  readonly retiredAt: Date;
}

export interface ResearchConsentSnapshot {
  readonly identity: string;
  /** The last research consent given, if any. */
  readonly research: ConsentGrant | null;
  /** The last commercial licence consent given, if any. */
  readonly commercialLicence: ConsentGrant | null;
  /** The id the research records carry while the research consent stands. */
  readonly researchId: string | null;
  readonly retiredResearchIds: readonly RetiredResearchId[];
  /** When the research question was first answered, with or without giving anything. */
  readonly answeredAt: Date | null;
  /** When the reminder was shown, which happens once. */
  readonly remindedAt: Date | null;
}

/**
 * What an adult answered to the research question: the research consent and, only with it, the
 * commercial licence consent, each given and withdrawn on its own. Neither is needed to play.
 * While the research consent stands, the identity has a research id, which is all its research
 * records carry of it; withdrawing retires that id, and giving it again starts with another, so
 * what enters from then on cannot be linked to what entered before.
 */
export class ResearchConsent {
  readonly #identity: string;
  #research: ConsentGrant | null;
  #commercialLicence: ConsentGrant | null;
  #researchId: string | null;
  #retiredResearchIds: RetiredResearchId[];
  #answeredAt: Date | null;
  #remindedAt: Date | null;

  private constructor(snapshot: ResearchConsentSnapshot) {
    this.#identity = snapshot.identity;
    this.#research = snapshot.research;
    this.#commercialLicence = snapshot.commercialLicence;
    this.#researchId = snapshot.researchId;
    this.#retiredResearchIds = [...snapshot.retiredResearchIds];
    this.#answeredAt = snapshot.answeredAt;
    this.#remindedAt = snapshot.remindedAt;
  }

  /** Who has not been asked the research question yet. */
  static unanswered(identity: string): ResearchConsent {
    return new ResearchConsent({
      identity,
      research: null,
      commercialLicence: null,
      researchId: null,
      retiredResearchIds: [],
      answeredAt: null,
      remindedAt: null,
    });
  }

  static fromSnapshot(snapshot: ResearchConsentSnapshot): ResearchConsent {
    return new ResearchConsent(snapshot);
  }

  get identity(): string {
    return this.#identity;
  }

  /** Whether the research question was answered, so it is not asked again on opening the app. */
  get isAnswered(): boolean {
    return this.#answeredAt !== null;
  }

  /** The id the research records carry, while the research consent stands. */
  get researchId(): string | undefined {
    return this.#researchId ?? undefined;
  }

  /** Whether the reminder is still to show: never shown, and the research consent not given. */
  get isReminderDue(): boolean {
    return this.#remindedAt === null && this.versionOf('research') === undefined;
  }

  /** The version of the consent given last and not withdrawn, if any. */
  versionOf(consent: DatasetConsent): number | undefined {
    const grant = consent === 'research' ? this.#research : this.#commercialLicence;
    return grant && !grant.withdrawnAt ? grant.version : undefined;
  }

  /** The question was answered, whatever was given: the first time is the one kept. */
  answer(now: Date): void {
    this.#answeredAt ??= now;
  }

  /** The reminder was shown: the first time is the one kept, and there is no second. */
  remind(now: Date): void {
    this.#remindedAt ??= now;
  }

  /**
   * Gives the research consent in the version published now, with the research id its records
   * will carry. Given while it stands, it changes nothing.
   */
  giveResearch(
    version: number,
    researchId: string,
    current: DatasetConsentVersions,
    now: Date,
  ): void {
    if (version !== current.research) throw new NotCurrentVersionError('research', version);
    if (this.versionOf('research') !== undefined) return;
    this.#research = { version, givenAt: now, withdrawnAt: null };
    this.#researchId = researchId;
  }

  /** Gives the commercial licence consent, which needs the research consent to stand. */
  giveCommercialLicence(version: number, current: DatasetConsentVersions, now: Date): void {
    if (this.versionOf('research') === undefined) throw new LicenceNeedsResearchError();
    if (version !== current['commercial-licence']) {
      throw new NotCurrentVersionError('commercial-licence', version);
    }
    if (this.versionOf('commercial-licence') !== undefined) return;
    this.#commercialLicence = { version, givenAt: now, withdrawnAt: null };
  }

  /**
   * Withdraws the research consent and, with it, the commercial licence consent. Its research id
   * is retired until its research records are deleted.
   */
  withdrawResearch(now: Date): void {
    if (!this.#research || this.#research.withdrawnAt) return;
    this.#research = { ...this.#research, withdrawnAt: now };
    if (this.#researchId) {
      this.#retiredResearchIds.push({ researchId: this.#researchId, retiredAt: now });
      this.#researchId = null;
    }
    this.withdrawCommercialLicence(now);
  }

  /** Withdraws the commercial licence consent alone: the research consent stays as it was. */
  withdrawCommercialLicence(now: Date): void {
    if (!this.#commercialLicence || this.#commercialLicence.withdrawnAt) return;
    this.#commercialLicence = { ...this.#commercialLicence, withdrawnAt: now };
  }

  /** The research records of a retired research id have been deleted: nothing links to it now. */
  forgetRetiredResearchId(researchId: string): void {
    this.#retiredResearchIds = this.#retiredResearchIds.filter(
      (retired) => retired.researchId !== researchId,
    );
  }

  /**
   * A device signs in to the account of this identity. An account that was never asked goes on
   * with what the device answered, research id included, so its research records stay as they
   * are. One that answered keeps its own answer: the consent of the device is withdrawn, and its
   * research id is retired here. Either way the research ids of the device become those of the
   * account, which is who can still have their records deleted.
   */
  takeOver(ofTheDevice: ResearchConsent, now: Date): void {
    this.#remindedAt ??= ofTheDevice.#remindedAt;
    if (this.isAnswered) {
      ofTheDevice.withdrawResearch(now);
      this.#retiredResearchIds.push(...ofTheDevice.#retiredResearchIds);
      ofTheDevice.#retiredResearchIds = [];
      return;
    }
    this.#research = ofTheDevice.#research;
    this.#commercialLicence = ofTheDevice.#commercialLicence;
    this.#researchId = ofTheDevice.#researchId;
    this.#retiredResearchIds.push(...ofTheDevice.#retiredResearchIds);
    this.#answeredAt = ofTheDevice.#answeredAt;
    ofTheDevice.#research = null;
    ofTheDevice.#commercialLicence = null;
    ofTheDevice.#researchId = null;
    ofTheDevice.#retiredResearchIds = [];
    ofTheDevice.#answeredAt = null;
    ofTheDevice.#remindedAt = null;
  }

  /**
   * A device signs out of the account of this identity and plays on as a new one, which goes on
   * with what the account answered: the consents that stand, as they were given, and a research
   * id of its own, so nothing links its research records to those of the account.
   */
  copyFor(identity: string, researchId: string): ResearchConsent {
    const stands = (consent: DatasetConsent) => this.versionOf(consent) !== undefined;
    return new ResearchConsent({
      identity,
      research: stands('research') ? this.#research : null,
      commercialLicence: stands('commercial-licence') ? this.#commercialLicence : null,
      researchId: stands('research') ? researchId : null,
      retiredResearchIds: [],
      answeredAt: this.#answeredAt,
      remindedAt: this.#remindedAt,
    });
  }

  toSnapshot(): ResearchConsentSnapshot {
    return {
      identity: this.#identity,
      research: this.#research,
      commercialLicence: this.#commercialLicence,
      researchId: this.#researchId,
      retiredResearchIds: [...this.#retiredResearchIds],
      answeredAt: this.#answeredAt,
      remindedAt: this.#remindedAt,
    };
  }
}
