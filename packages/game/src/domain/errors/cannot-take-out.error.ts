export class CannotTakeOutError extends Error {
  constructor(memberId: string) {
    super(
      `member ${memberId} cannot be taken out: the sender, or someone with nothing left to play`,
    );
    this.name = 'CannotTakeOutError';
  }
}
