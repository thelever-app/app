export class WorldResultAlreadySeenError extends Error {
  constructor(day: string, ambience: string) {
    super(`this identity already saw how the world voted the ${ambience} daily dilemma of ${day}`);
    this.name = 'WorldResultAlreadySeenError';
  }
}
