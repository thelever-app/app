import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PushSubscriptionSnapshot } from '../../domain/vos/push-subscription.vo.ts';
import type { BlockedCreators } from '../ports/blocked-creators.port.ts';
import type { DailyReminderRepository } from '../ports/daily-reminder-repository.port.ts';
import type { DailyRequests } from '../ports/daily-requests.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { WorldNicknameRepository } from '../ports/world-nickname-repository.port.ts';
import type { WorldPointsRepository } from '../ports/world-points-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';
import { weekOf } from '../../domain/services/world-week.ts';

/**
 * What Dilemmas keeps of a player: the dilemmas they created, whether they are blocked, the marks of the dilemmas they voted alone, never the option,
 * their votes to the daily dilemmas while they are kept, their daily reminder and their place in
 * the world ranking.
 */
export interface DilemmasData {
  /** The dilemmas they created, private and public, in the language they wrote each one in. */
  readonly createdDilemmas: readonly {
    readonly dilemmaId: string;
    readonly language: string;
    readonly text: string;
    readonly options: readonly string[];
    readonly status: string;
    readonly visibility: 'private' | 'public';
    /** The changes in review, if any. */
    readonly changesInReview: { readonly text: string; readonly options: readonly string[] } | null;
  }[];
  /** Why the curation team blocked them from creating dilemmas, if it did. */
  readonly creatorBlock: {
    readonly facts: Readonly<Record<string, string>>;
    readonly rule: string;
    readonly decidedAt: Date;
  } | null;
  readonly votedAlone: readonly { readonly dilemmaId: string; readonly version: number }[];
  readonly dailyVotes: readonly {
    readonly day: string;
    readonly ambience: string;
    readonly dilemmaId: string;
    readonly version: number;
    /** The position of the option voted, from 0. */
    readonly position: number;
    /** The share predicted for each option, by its position; null for a vote given in a league. */
    readonly worldPrediction: readonly number[] | null;
  }[];
  /** Once offered, with where its notices go while it is on. */
  readonly dailyReminder: {
    readonly on: boolean;
    readonly subscription: PushSubscriptionSnapshot | null;
    readonly timeZone: string;
    readonly language: string;
    readonly lastNotifiedOn: string | null;
  } | null;
  /** The world points of each day and of each week, and the world nickname, if it has any. */
  readonly worldRanking: {
    readonly points: readonly {
      readonly day: string;
      readonly ambience: string;
      readonly points: number;
    }[];
    /** Each week by the Monday it starts on. */
    readonly weeks: readonly {
      readonly week: string;
      readonly ambience: string;
      readonly points: number;
    }[];
    readonly nickname: {
      readonly nickname: string;
      readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
    } | null;
  } | null;
}

export interface ExportDilemmasData {
  execute(identity: string): Promise<DilemmasData | undefined>;
}

export class ExportDilemmasDataUseCase implements ExportDilemmasData {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;
  readonly #reminders: DailyReminderRepository;
  readonly #worldPoints: WorldPointsRepository;
  readonly #worldNicknames: WorldNicknameRepository;
  readonly #dilemmas: DilemmaRepository;
  readonly #blockedCreators: BlockedCreators;

  constructor(
    worldResults: WorldResultRepository,
    dailyVotes: DailyVoteRepository,
    reminders: DailyReminderRepository,
    worldPoints: WorldPointsRepository,
    worldNicknames: WorldNicknameRepository,
    dilemmas: DilemmaRepository,
    blockedCreators: BlockedCreators,
  ) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
    this.#reminders = reminders;
    this.#worldPoints = worldPoints;
    this.#worldNicknames = worldNicknames;
    this.#dilemmas = dilemmas;
    this.#blockedCreators = blockedCreators;
  }

  async execute(identity: string): Promise<DilemmasData | undefined> {
    const createdDilemmas = (await this.#dilemmas.findCreatedBy(identity)).map((dilemma) => {
      const { pending } = dilemma;
      return {
        dilemmaId: dilemma.id,
        language: dilemma.language,
        text: dilemma.text,
        options: dilemma.options.map(({ text }) => text),
        status: dilemma.status,
        visibility: dilemma.visibility,
        changesInReview: pending
          ? { text: pending.text, options: pending.options.map(({ text }) => text) }
          : null,
      };
    });
    const creatorBlock = (await this.#blockedCreators.find(identity)) ?? null;
    const votedAlone = await this.#worldResults.receiptsOf(identity);
    const dailyVotes = (await this.#dailyVotes.findOf(identity)).map(
      ({ day, ambience, dilemmaId, version, position, worldPrediction }) => ({
        day,
        ambience,
        dilemmaId,
        version,
        position,
        worldPrediction,
      }),
    );
    const reminder = (await this.#reminders.find(identity))?.toSnapshot();
    const dailyReminder = reminder
      ? {
          on: reminder.subscription !== null,
          subscription: reminder.subscription,
          timeZone: reminder.timeZone,
          language: reminder.language,
          lastNotifiedOn: reminder.lastNotifiedOn,
        }
      : null;
    const worldRanking = await this.#worldRankingOf(identity);
    return createdDilemmas.length === 0 &&
      !creatorBlock &&
      votedAlone.length === 0 &&
      dailyVotes.length === 0 &&
      !dailyReminder &&
      !worldRanking
      ? undefined
      : { createdDilemmas, creatorBlock, votedAlone, dailyVotes, dailyReminder, worldRanking };
  }

  async #worldRankingOf(identity: string): Promise<DilemmasData['worldRanking']> {
    const points = (await this.#worldPoints.findOf(identity)).map(
      ({ day, ambience, points: scored }) => ({ day, ambience, points: scored }),
    );
    const chosen = (await this.#worldNicknames.findOf(identity))?.toSnapshot();
    if (points.length === 0 && !chosen) return null;
    const weeks = new Map<string, { week: string; ambience: string; points: number }>();
    for (const { day, ambience, points: scored } of points) {
      const week = weekOf(day);
      const key = `${week} ${ambience}`;
      const total = weeks.get(key) ?? { week, ambience, points: 0 };
      weeks.set(key, { ...total, points: total.points + scored });
    }
    return {
      points,
      weeks: [...weeks.values()],
      nickname: chosen ? { nickname: chosen.nickname, avatar: chosen.avatar } : null,
    };
  }
}

/**
 * Deleting the data of a player deletes their private dilemmas, or withdraws those someone
 * reported, leaves the public ones without their author, forgets whether they were blocked, which
 * dilemmas they voted alone, their votes to the daily dilemmas, their daily reminder, their world
 * points and world nickname, and what they asked the automatic filter today; the world result keeps
 * the answers.
 */
export interface EraseDilemmasData {
  execute(identity: string): Promise<void>;
}

export class EraseDilemmasDataUseCase implements EraseDilemmasData {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;
  readonly #reminders: DailyReminderRepository;
  readonly #worldPoints: WorldPointsRepository;
  readonly #worldNicknames: WorldNicknameRepository;
  readonly #createdDilemmas: { deleteAllOf(identity: string): Promise<void> };
  readonly #dailyRequests: DailyRequests;
  readonly #blockedCreators: BlockedCreators;

  constructor(
    worldResults: WorldResultRepository,
    dailyVotes: DailyVoteRepository,
    reminders: DailyReminderRepository,
    worldPoints: WorldPointsRepository,
    worldNicknames: WorldNicknameRepository,
    createdDilemmas: { deleteAllOf(identity: string): Promise<void> },
    dailyRequests: DailyRequests,
    blockedCreators: BlockedCreators,
  ) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
    this.#reminders = reminders;
    this.#worldPoints = worldPoints;
    this.#worldNicknames = worldNicknames;
    this.#createdDilemmas = createdDilemmas;
    this.#dailyRequests = dailyRequests;
    this.#blockedCreators = blockedCreators;
  }

  async execute(identity: string): Promise<void> {
    await this.#createdDilemmas.deleteAllOf(identity);
    await this.#blockedCreators.unblock(identity);
    await this.#worldResults.forgetReceiptsOf(identity);
    await this.#dailyVotes.forgetOf(identity);
    await this.#reminders.forget(identity);
    await this.#worldPoints.forgetOf(identity);
    await this.#worldNicknames.forgetOf(identity);
    await this.#dailyRequests.forgetOf(identity);
  }
}
