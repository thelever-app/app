export class NotAMemberError extends Error {
  constructor(sentGameId: string) {
    super(`this device has claimed no nickname of sent game ${sentGameId}`);
    this.name = 'NotAMemberError';
  }
}
