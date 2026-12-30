/** The commercial licence consent only exists with the research consent: it is never given alone. */
export class LicenceNeedsResearchError extends Error {
  constructor() {
    super('the commercial licence consent needs the research consent');
    this.name = 'LicenceNeedsResearchError';
  }
}
