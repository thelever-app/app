export class RandomRoundError extends Error {
  constructor(roundId: number) {
    super(`round ${roundId} is random: nobody puts its dilemma`);
    this.name = 'RandomRoundError';
  }
}
