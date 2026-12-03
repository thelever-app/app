export class InvalidDeadlineError extends Error {
  constructor(hours: unknown) {
    super(`a sent game lasts 2 hours, 8 hours or 24 hours, not ${String(hours)} hours`);
    this.name = 'InvalidDeadlineError';
  }
}
