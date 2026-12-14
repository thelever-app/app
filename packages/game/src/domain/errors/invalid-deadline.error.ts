export class InvalidDeadlineError extends Error {
  constructor(hours: unknown) {
    super(`a sent game lasts 24 hours, 3 days or 1 week, not ${String(hours)} hours`);
    this.name = 'InvalidDeadlineError';
  }
}
