/** A player under 18 wrote a dilemma the app classified for adults only, which they cannot create yet. */
export class AdultsOnlyDilemmaForAMinorError extends Error {
  constructor() {
    super('a player under 18 cannot create a dilemma for adults only');
    this.name = 'AdultsOnlyDilemmaForAMinorError';
  }
}
