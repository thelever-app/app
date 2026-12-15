export class WorldRankingOnlyForAdultsError extends Error {
  constructor() {
    super('the spicy world ranking is only for adults');
    this.name = 'WorldRankingOnlyForAdultsError';
  }
}
