import type {
  CastDailyVote,
  FindDailyVote,
  FindScheduledDailyDilemma,
  ReadDailyDilemma,
} from '@thelever-app/dilemmas/published';
import type {
  DailyDilemmaReading,
  DailyDilemmas,
  LeagueAmbience,
  LeagueDayDilemma,
} from '@thelever-app/game';

/**
 * The daily dilemmas and the votes of the day of Dilemas, as the leagues of Partida use them: the
 * one place each vote of the day lives, whether given alone or in a league.
 */
export class DilemmasDailyDilemmas implements DailyDilemmas {
  readonly #findScheduled: FindScheduledDailyDilemma;
  readonly #findVote: FindDailyVote;
  readonly #read: ReadDailyDilemma;
  readonly #cast: CastDailyVote;

  constructor({
    findScheduled,
    findVote,
    read,
    cast,
  }: {
    readonly findScheduled: FindScheduledDailyDilemma;
    readonly findVote: FindDailyVote;
    readonly read: ReadDailyDilemma;
    readonly cast: CastDailyVote;
  }) {
    this.#findScheduled = findScheduled;
    this.#findVote = findVote;
    this.#read = read;
    this.#cast = cast;
  }

  async dilemmaOf(day: string, ambience: LeagueAmbience): Promise<LeagueDayDilemma | null> {
    const scheduled = await this.#findScheduled.execute({ day, ambience });
    return (
      scheduled && {
        dilemmaId: scheduled.dilemmaId,
        version: scheduled.version,
        optionIds: scheduled.optionIds,
      }
    );
  }

  async voteOf(identity: string, dilemma: LeagueDayDilemma): Promise<string | null> {
    const vote = await this.#findVote.execute({
      identity,
      dilemmaId: dilemma.dilemmaId,
      version: dilemma.version,
    });
    return vote === null ? null : (dilemma.optionIds[vote.position] ?? null);
  }

  async read(dilemma: LeagueDayDilemma, language: string): Promise<DailyDilemmaReading> {
    return this.#read.execute({ dilemmaId: dilemma.dilemmaId, version: dilemma.version, language });
  }

  async cast({
    identity,
    day,
    ambience,
    dilemma,
    optionId,
    underEighteen,
  }: Parameters<DailyDilemmas['cast']>[0]): Promise<void> {
    const scheduled = await this.#findScheduled.execute({ day, ambience });
    if (!scheduled) throw new Error(`no ${ambience} daily dilemma on ${day}`);
    // The option of the original, in the language of the original.
    await this.#cast.execute({
      identity,
      day,
      ambience,
      language: scheduled.language,
      optionId,
      worldPrediction: null,
      underEighteen,
      // The version the day of the league opened with, though a new one came out since.
      version: dilemma.version,
    });
  }
}
