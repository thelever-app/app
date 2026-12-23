export class SomeoneElseAnsweredError extends Error {
  constructor(sentGameId: string) {
    super(`sent game ${sentGameId} cannot be deleted: someone other than the sender has answered`);
    this.name = 'SomeoneElseAnsweredError';
  }
}
