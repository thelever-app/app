export class NicknameInPlayError extends Error {
  constructor(memberId: string) {
    super(`member ${memberId} is the sender, or answered or skipped a dilemma: the nickname stays`);
    this.name = 'NicknameInPlayError';
  }
}
