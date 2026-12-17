export class CommentTooLongError extends Error {
  constructor(maxLength: number) {
    super(`the comment is longer than ${maxLength} characters`);
    this.name = 'CommentTooLongError';
  }
}
