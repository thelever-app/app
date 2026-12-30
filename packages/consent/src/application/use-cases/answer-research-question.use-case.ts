import type { ResearchConsent } from '../../domain/entities/research-consent.ts';
import { UnderEighteenError } from '../../domain/errors/under-eighteen.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import {
  DATASET_CONSENTS,
  type DatasetConsent,
  type DatasetConsentVersions,
} from '../../domain/vos/dataset-consent.vo.ts';
import type { Ages } from '../ports/ages.port.ts';
import type { AnalyticsObjectionRepository } from '../ports/analytics-objection-repository.port.ts';
import type {
  ConsentCount,
  ConsentCounters,
  ConsentMoment,
  ConsentOutcome,
} from '../ports/consent-counters.port.ts';
import type { DeletionLog } from '../ports/deletion-log.port.ts';
import type { ResearchConsentRepository } from '../ports/research-consent-repository.port.ts';
import type { ResearchIds } from '../ports/research-ids.port.ts';
import { type ResearchConsentView, researchConsentViewOf } from '../research-consent-view.ts';

export interface AnswerResearchQuestionInput {
  readonly identity: string;
  /** Whether the checkbox of the research consent was ticked when continuing. */
  readonly research: boolean;
  /** Whether the checkbox of the commercial licence consent was ticked when continuing. */
  readonly commercialLicence: boolean;
  /**
   * The consents the checkboxes showed as given: only what the person ticked or unticked gives or
   * withdraws, also when it was changed meanwhile on another device.
   */
  readonly shownAsGiven: readonly DatasetConsent[];
  /** The version of each text the app showed, which has to be the current one to give it. */
  readonly shown: DatasetConsentVersions;
  readonly moment: ConsentMoment;
  /** The language the app was in. */
  readonly language: string;
  /** Whether the browser sends Global Privacy Control, which stands for rejecting the licence. */
  readonly globalPrivacyControl: boolean;
}

/**
 * An adult continues from the research question with its checkboxes as they are: what they ticked
 * is given. Withdrawing is only done from the settings, where the checkboxes show
 * what stands: there, what they unticked is withdrawn, which the deletion log keeps
 * so that a restored backup does not bring it back. The commercial licence consent is never taken
 * from a browser that sends Global Privacy Control; one given before stands until it is withdrawn.
 * Each answer is counted, without who gave it, unless they object to product analytics; in the
 * settings only what changes is an answer.
 */
export class AnswerResearchQuestionUseCase {
  readonly #repository: ResearchConsentRepository;
  readonly #current: DatasetConsentVersions;
  readonly #researchIds: ResearchIds;
  readonly #ages: Ages;
  readonly #objections: AnalyticsObjectionRepository;
  readonly #counters: ConsentCounters;
  readonly #clock: Clock;
  readonly #deletionLog: DeletionLog;

  constructor(
    repository: ResearchConsentRepository,
    current: DatasetConsentVersions,
    researchIds: ResearchIds,
    ages: Ages,
    objections: AnalyticsObjectionRepository,
    counters: ConsentCounters,
    clock: Clock,
    deletionLog: DeletionLog,
  ) {
    this.#repository = repository;
    this.#current = current;
    this.#researchIds = researchIds;
    this.#ages = ages;
    this.#objections = objections;
    this.#counters = counters;
    this.#clock = clock;
    this.#deletionLog = deletionLog;
  }

  async execute(input: AnswerResearchQuestionInput): Promise<ResearchConsentView> {
    const { identity, shown, shownAsGiven, moment, language } = input;
    if (await this.#ages.isUnderEighteen(identity)) throw new UnderEighteenError();
    const consent = await this.#repository.findByIdentity(identity);
    const now = this.#clock.now();
    const before = givenOf(consent);

    const showed = (kind: DatasetConsent) => shownAsGiven.includes(kind);
    if (input.research && !showed('research') && !before.research) {
      consent.giveResearch(shown.research, this.#researchIds.next(), this.#current, now);
    }
    if (moment === 'settings') {
      if (!input.research && showed('research')) consent.withdrawResearch(now);
      if (!input.commercialLicence && showed('commercial-licence')) {
        consent.withdrawCommercialLicence(now);
      }
    }
    // Withdrawn on another device while this one showed it as given: the licence has nothing to join.
    const withdrawnElsewhere = showed('research') && !before.research;
    if (
      input.commercialLicence &&
      !showed('commercial-licence') &&
      !withdrawnElsewhere &&
      !input.globalPrivacyControl &&
      !before['commercial-licence']
    ) {
      consent.giveCommercialLicence(shown['commercial-licence'], this.#current, now);
    }
    consent.answer(now);
    await this.#repository.save(consent);

    const after = givenOf(consent);
    for (const kind of DATASET_CONSENTS) {
      if (before[kind] && !after[kind]) {
        await this.#deletionLog.datasetConsentWithdrawn(identity, kind);
      }
    }
    // The licence is only offered with the research consent, and never to a browser that rejects it.
    const offered: Record<DatasetConsent, boolean> = {
      research: true,
      'commercial-licence': after.research && !input.globalPrivacyControl,
    };
    const counts = DATASET_CONSENTS.flatMap((kind): ConsentCount[] => {
      const outcome = outcomeOf(before[kind], after[kind], offered[kind]);
      // In the settings the checkboxes are how it was left, not a question: only a change counts.
      if (!outcome || (moment === 'settings' && outcome === 'not-given')) return [];
      return [{ consent: kind, outcome, moment, language }];
    });
    if (counts.length > 0 && !(await this.#objections.objectedAt(identity))) {
      await this.#counters.count(counts);
    }
    return researchConsentViewOf(consent, this.#current);
  }
}

/** Which consents stand. */
function givenOf(consent: ResearchConsent): Record<DatasetConsent, boolean> {
  return {
    research: consent.versionOf('research') !== undefined,
    'commercial-licence': consent.versionOf('commercial-licence') !== undefined,
  };
}

/** What an answer did to a consent; nothing if it stands as it was or it was not offered. */
function outcomeOf(before: boolean, after: boolean, offered: boolean): ConsentOutcome | undefined {
  if (before && after) return undefined;
  if (after) return 'given';
  if (before) return 'withdrawn';
  return offered ? 'not-given' : undefined;
}
