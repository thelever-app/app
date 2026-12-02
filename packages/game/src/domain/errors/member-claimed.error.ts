export class MemberClaimedError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} was already claimed on another device`);
    this.name = 'MemberClaimedError';
  }
}
