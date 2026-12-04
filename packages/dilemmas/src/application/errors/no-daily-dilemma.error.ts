export class NoDailyDilemmaError extends Error {
  constructor(day: string, ambience: string) {
    super(`there is no ${ambience} daily dilemma on ${day}`);
    this.name = 'NoDailyDilemmaError';
  }
}
