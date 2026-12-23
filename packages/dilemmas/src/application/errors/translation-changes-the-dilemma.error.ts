/** The correction of a translation asks for an older age, or is more compromising, than its original. */
export class TranslationChangesTheDilemmaError extends Error {
  constructor() {
    super('the correction does not say the same as the original');
    this.name = 'TranslationChangesTheDilemmaError';
  }
}
