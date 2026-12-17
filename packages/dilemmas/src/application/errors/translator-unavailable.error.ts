/**
 * The translator cannot translate now: the service behind it did not answer. Nothing is saved, and
 * the player can try again later.
 */
export class TranslatorUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('the translator is unavailable', options);
    this.name = 'TranslatorUnavailableError';
  }
}
