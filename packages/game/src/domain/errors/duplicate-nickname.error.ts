/** Two members of a sent game never have the same nickname. */
export class DuplicateNicknameError extends Error {
  constructor(nickname: string) {
    super(`nickname ${nickname} is already in the sent game`);
    this.name = 'DuplicateNicknameError';
  }
}
