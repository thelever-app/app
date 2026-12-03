export class InvalidGameNameError extends Error {
  constructor(name: string) {
    super(`a sent game is named with 1 to 40 characters, not "${name}"`);
    this.name = 'InvalidGameNameError';
  }
}
