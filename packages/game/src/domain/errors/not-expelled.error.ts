export class NotExpelledError extends Error {
  constructor(roomId: string) {
    super(`only a player expelled from room ${roomId} asks to come back`);
    this.name = 'NotExpelledError';
  }
}
