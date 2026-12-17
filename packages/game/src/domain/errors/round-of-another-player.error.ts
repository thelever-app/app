export class RoundOfAnotherPlayerError extends Error {
  constructor(playerId: string, roundId: number) {
    super(
      `player ${playerId} cannot remove or change round ${roundId}, with the dilemma of another`,
    );
    this.name = 'RoundOfAnotherPlayerError';
  }
}
