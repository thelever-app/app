/** Publishing grants a licence on the text, so only a player aged 18 or over may publish. */
export class PublishingOnlyForAdultsError extends Error {
  constructor() {
    super('only a player aged 18 or over may publish a dilemma');
    this.name = 'PublishingOnlyForAdultsError';
  }
}
