/**
 * The automatic filter cannot review now: its provider did not answer, refused for its limits of
 * spend or use, or gave no review that keeps to the rules.
 */
export class DilemmaFilterUnavailableError extends Error {
  constructor(reason: string, options?: ErrorOptions) {
    super(`the automatic filter is unavailable (${reason})`, options);
    this.name = 'DilemmaFilterUnavailableError';
  }
}
