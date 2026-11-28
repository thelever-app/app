export class RequestToComeBackNotFoundError extends Error {
  constructor(playerId: string) {
    super(`nobody expelled as player ${playerId} is asking to come back`);
    this.name = 'RequestToComeBackNotFoundError';
  }
}
