/** What the player would improve is chosen from a closed list: anything else is not kept. */
export class UnknownImprovementError extends Error {
  constructor(improvement: string) {
    super(`the improvement ${improvement} is not one of the list`);
    this.name = 'UnknownImprovementError';
  }
}
