export class CannotStopWaitingError extends Error {
  constructor(memberId: string) {
    super(
      `the group does not wait for member ${memberId}: the sender, or someone with nothing left to play`,
    );
    this.name = 'CannotStopWaitingError';
  }
}
