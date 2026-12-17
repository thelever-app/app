export class NotChooserError extends Error {
  constructor(playerId: string, roundId: number) {
    super(`player ${playerId} neither put the dilemma of round ${roundId} nor is the host`);
    this.name = 'NotChooserError';
  }
}
