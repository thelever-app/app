export class WorldNicknameNotFoundError extends Error {
  constructor(id: string) {
    super(`there is no world nickname ${id}`);
    this.name = 'WorldNicknameNotFoundError';
  }
}
