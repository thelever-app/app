import type { EraseAnalyticsData, ExportAnalyticsData } from '@thelever-app/analytics/published';
import type {
  EraseConsentData,
  ExportConsentData,
  ListResearchIds,
  WithdrawDatasetConsentAgain,
} from '@thelever-app/consent/published';
import type { EraseDilemmasData, ExportDilemmasData } from '@thelever-app/dilemmas/published';
import type { EraseFeedbackData, ExportFeedbackData } from '@thelever-app/feedback/published';
import type {
  EraseGameData,
  ExportLikes,
  ForgetLikes,
  GetHistory,
} from '@thelever-app/game/published';
import type {
  DatasetConsentsOfIdentity,
  GameDataOfIdentity,
  IdentitiesOfEmail,
  PersonalDataStore,
} from '@thelever-app/identity';
import type {
  EraseModerationData,
  ExportModerationData,
  SendersWithEmail,
} from '@thelever-app/moderation/published';
import type { ExportResearchRecords } from '@thelever-app/research/published';

/** What a context publishes to export and erase the data of an identity. */
interface Published {
  readonly export: { execute(identity: string): Promise<unknown> };
  readonly erase: { execute(identity: string): Promise<void> };
}

/** A personal data store of Identity on top of what another context publishes. */
class PublishedPersonalData implements PersonalDataStore {
  readonly section: string;
  readonly #published: Published;

  constructor(section: string, published: Published) {
    this.section = section;
    this.#published = published;
  }

  async export(identity: string): Promise<unknown> {
    return this.#published.export.execute(identity);
  }

  async erase(identity: string): Promise<void> {
    await this.#published.erase.execute(identity);
  }
}

/** The legal documents accepted, with their dates, and the objection to product analytics. */
export function consentPersonalData(
  exportData: ExportConsentData,
  erase: EraseConsentData,
): PersonalDataStore {
  return new PublishedPersonalData('consent', { export: exportData, erase });
}

/**
 * The research records, by the research ids of the player in Consent. Erasing them is part of
 * erasing its data: it retires the ids, and what enters the dataset takes out of it those retired.
 */
export function researchPersonalData(
  listResearchIds: ListResearchIds,
  exportRecords: ExportResearchRecords,
): PersonalDataStore {
  return new PublishedPersonalData('research', {
    export: {
      execute: async (identity) => {
        const records = await exportRecords.execute(await listResearchIds.execute(identity));
        return records.length > 0 ? records : undefined;
      },
    },
    erase: { execute: async () => {} },
  });
}

/** The marks of the dilemmas voted alone. */
export function dilemmasPersonalData(
  exportData: ExportDilemmasData,
  erase: EraseDilemmasData,
): PersonalDataStore {
  return new PublishedPersonalData('dilemmas', { export: exportData, erase });
}

/** Reports, notices, the decisions on their nickname and their moderation notices. */
export function moderationPersonalData(
  exportData: ExportModerationData,
  erase: EraseModerationData,
): PersonalDataStore {
  return new PublishedPersonalData('moderation', { export: exportData, erase });
}

/** The analytics events. */
export function analyticsPersonalData(
  exportData: ExportAnalyticsData,
  erase: EraseAnalyticsData,
): PersonalDataStore {
  return new PublishedPersonalData('analytics', { export: exportData, erase });
}

/** What the player told the team, with its rating and comment. */
export function feedbackPersonalData(
  exportData: ExportFeedbackData,
  erase: EraseFeedbackData,
): PersonalDataStore {
  return new PublishedPersonalData('feedback', { export: exportData, erase });
}

/** The likes, which outlive the rooms, and the game data of the rooms still kept. */
export function gamePersonalData(
  exportLikes: ExportLikes,
  eraseGameData: EraseGameData,
  forgetLikes: ForgetLikes,
): PersonalDataStore {
  return new PublishedPersonalData('likes', {
    export: exportLikes,
    erase: {
      execute: async (identity) => {
        await eraseGameData.execute(identity);
        await forgetLikes.execute(identity);
      },
    },
  });
}

/**
 * The leagues the player is in, with what they answered and got, in Game. Erasing them is part of
 * erasing the game data, which the store of the likes does.
 */
export function leaguePersonalData(exportLeagues: {
  execute(identity: string): Promise<unknown>;
}): PersonalDataStore {
  return new PublishedPersonalData('leagues', {
    export: exportLeagues,
    erase: { execute: async () => {} },
  });
}

/**
 * The history kept in the account, in Game. Erasing it is part of erasing the game data, which the
 * store of the likes does.
 */
export function historyPersonalData(getHistory: GetHistory): PersonalDataStore {
  return new PublishedPersonalData('history', {
    export: {
      execute: async (identity) => {
        const entries = await getHistory.execute(identity);
        return entries.length > 0 ? entries : undefined;
      },
    },
    erase: { execute: async () => {} },
  });
}

/** The game data that withdrawing the game consent deletes, in Game. */
export class GameDataOfIdentityInGame implements GameDataOfIdentity {
  readonly #eraseGameData: EraseGameData;

  constructor(eraseGameData: EraseGameData) {
    this.#eraseGameData = eraseGameData;
  }

  async erase(identity: string): Promise<void> {
    await this.#eraseGameData.execute(identity);
  }
}

/** The consents about the dataset of an identity, which Consent withdraws again after a restore. */
export function datasetConsentsOfIdentity(
  withdrawAgain: WithdrawDatasetConsentAgain,
): DatasetConsentsOfIdentity {
  return {
    withdrawAgain: (identity, consent, withdrawnAt) =>
      withdrawAgain.execute({ identity, consent, withdrawnAt }),
  };
}

/** Whoever sent a notice of the web form proves a request is theirs by its email, which Moderation keeps. */
export class IdentitiesOfEmailInModeration implements IdentitiesOfEmail {
  readonly #senders: SendersWithEmail;

  constructor(senders: SendersWithEmail) {
    this.#senders = senders;
  }

  async identitiesOf(email: string): Promise<readonly string[]> {
    return this.#senders.execute(email);
  }
}
