export class MemberNotFoundError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} is not in the sent game`);
    this.name = 'MemberNotFoundError';
  }
}
