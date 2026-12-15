export class WorldNicknameMissingError extends Error {
  constructor() {
    super('a world nickname cannot be empty');
    this.name = 'WorldNicknameMissingError';
  }
}
