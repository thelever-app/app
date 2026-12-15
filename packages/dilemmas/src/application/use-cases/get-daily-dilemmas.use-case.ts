import { type PredictedShare, WorldPrediction } from '../../domain/vos/world-prediction.vo.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import { DAILY_AMBIENCES, type DailyAmbience } from '../../domain/services/daily-dilemma.ts';
import { inLanguage, scheduledOriginal, today } from '../daily-dilemma-of.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DailySchedule } from '../ports/daily-schedule.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';
import { worldOutcomeOf, type WorldOutcome } from '../world-outcome.ts';

export interface GetDailyDilemmasInput {
  readonly identity: string;
  /** The day of the device, in its time zone: it must be today somewhere. */
  readonly day: string;
  readonly language: string;
  readonly underEighteen: boolean;
}

export interface DailyDilemmaOutput {
  readonly ambience: DailyAmbience;
  /** The original and its version, which a league plays and the world result counts. */
  readonly dilemmaId: string;
  readonly version: number;
  /** The public id of the dilemma as read, for the share card and the public web. */
  readonly publicId: string;
  readonly name?: string;
  readonly category: Category;
  readonly language: string;
  readonly text: string;
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
  /** What the player voted and how the world voted, once they voted; null until then. */
  readonly yours: {
    readonly optionId: string;
    /** The share of the world the player predicted for each option; null for a vote in a league. */
    readonly worldPrediction: readonly PredictedShare[] | null;
    readonly world: WorldOutcome;
  } | null;
}

/**
 * The daily dilemmas of the day of the device, in its language: the classic one and, from 18, the
 * spicy one, each with the vote of the player and the world result once they voted. A day with no
 * daily dilemma scheduled has none. Showing the world result to a vote given in a league without a
 * prediction of the world marks it seen.
 */
export class GetDailyDilemmasUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #schedule: DailySchedule;
  readonly #votes: DailyVoteRepository;
  readonly #worldResults: WorldResultRepository;
  readonly #clock: Clock;

  constructor(
    dilemmaRepository: DilemmaRepository,
    schedule: DailySchedule,
    votes: DailyVoteRepository,
    worldResults: WorldResultRepository,
    clock: Clock,
  ) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#schedule = schedule;
    this.#votes = votes;
    this.#worldResults = worldResults;
    this.#clock = clock;
  }

  async execute({
    identity,
    day,
    language,
    underEighteen,
  }: GetDailyDilemmasInput): Promise<DailyDilemmaOutput[]> {
    today(day, this.#clock);
    const ambiences = DAILY_AMBIENCES.filter(
      (ambience) => ambience === 'classic' || !underEighteen,
    );
    const daily: DailyDilemmaOutput[] = [];
    for (const ambience of ambiences) {
      const original = await scheduledOriginal(
        this.#dilemmaRepository,
        this.#schedule,
        day,
        ambience,
      );
      if (!original) continue;
      const read = await inLanguage(this.#dilemmaRepository, original, language);
      // The vote of the day, also if given on a former version of the dilemma.
      const vote = (await this.#votes.findOf(identity)).find(
        (given) => given.day === day && given.ambience === ambience,
      );
      const world =
        vote &&
        worldOutcomeOf(
          read,
          {
            published: await this.#worldResults.publishedCountsOf(original.id, original.version),
            answers: await this.#worldResults.answersOf(original.id, original.version),
          },
          vote.position,
          vote.worldPrediction,
        );
      // Once shown how the world voted, a vote given in a league can no longer predict it.
      if (vote && world?.shown && !vote.worldPrediction && !vote.worldSeen) {
        await this.#votes.save({ ...vote, worldSeen: true });
      }
      daily.push({
        ambience,
        dilemmaId: original.id,
        version: original.version,
        publicId: read.publicId,
        ...(read.name !== undefined && { name: read.name }),
        category: read.category,
        language: read.language,
        text: read.text,
        options: read.options.map(({ id, text }) => ({ optionId: id, text })),
        yours:
          vote && world
            ? {
                optionId: read.options[vote.position]!.id,
                worldPrediction:
                  vote.worldPrediction &&
                  new WorldPrediction(vote.worldPrediction).sharesOf(
                    read.options.map(({ id }) => id),
                  ),
                world,
              }
            : null,
      });
    }
    return daily;
  }
}
