/** A device claims one nickname of a sent game, once. */
export class AlreadyAMemberError extends Error {
  constructor(sentGameId: string) {
    super(`this device is already a member of sent game ${sentGameId}`);
    this.name = 'AlreadyAMemberError';
  }
}
