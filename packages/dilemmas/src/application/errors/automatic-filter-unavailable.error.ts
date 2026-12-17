/**
 * The automatic filter cannot review dilemmas now: the service behind it did not answer, or gave
 * no valid review. Nothing is saved, and the player can try again later.
 */
export class AutomaticFilterUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('the automatic filter is unavailable', options);
    this.name = 'AutomaticFilterUnavailableError';
  }
}
