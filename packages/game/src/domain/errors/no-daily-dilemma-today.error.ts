/** The curation team scheduled no daily dilemma of the ambience of the league for its day. */
export class NoDailyDilemmaTodayError extends Error {
  constructor(day: string) {
    super(`there is no daily dilemma for the league on ${day}`);
    this.name = 'NoDailyDilemmaTodayError';
  }
}
