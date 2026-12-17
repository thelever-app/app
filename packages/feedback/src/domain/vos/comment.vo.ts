import { CommentTooLongError } from '../errors/comment-too-long.error.ts';

/** What the player wrote besides the rating, without the spaces around it. */
export class CommentVO {
  static readonly #MAX_LENGTH = 500;

  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  /** None when the player wrote nothing, or only spaces. */
  static of(text: string | null): CommentVO | null {
    const trimmed = (text ?? '').trim();
    if (trimmed === '') return null;
    if (trimmed.length > CommentVO.#MAX_LENGTH) {
      throw new CommentTooLongError(CommentVO.#MAX_LENGTH);
    }
    return new CommentVO(trimmed);
  }
}
