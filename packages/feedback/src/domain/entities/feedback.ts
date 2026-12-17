import { CommentVO } from '../vos/comment.vo.ts';
import type { FeedbackMoment } from '../vos/feedback-moment.vo.ts';
import { RatingVO } from '../vos/rating.vo.ts';

export interface FeedbackSnapshot {
  readonly id: string;
  readonly identity: string;
  readonly givenAt: Date;
  readonly rating: number;
  readonly comment: string | null;
  readonly moment: FeedbackMoment;
  /** The language of the app when it was given. */
  readonly language: string;
  /** The ambience of the game or of the daily dilemma it was given after; none from Settings. */
  readonly ambience: string | null;
  /** The version of the web that asked for it, when it knows it. */
  readonly webVersion: string | null;
}

/** What a player tells the team of TheLever, tied to their identity and kept 13 months. */
export class Feedback {
  readonly #snapshot: FeedbackSnapshot;

  private constructor(snapshot: FeedbackSnapshot) {
    this.#snapshot = snapshot;
  }

  /** The player chose a face and maybe wrote a comment: the rating is needed, the comment is not. */
  static give({
    rating,
    comment,
    ...given
  }: Omit<FeedbackSnapshot, 'rating'> & { readonly rating: number | null }): Feedback {
    return new Feedback({
      ...given,
      rating: new RatingVO(rating).value,
      comment: CommentVO.of(comment)?.value ?? null,
    });
  }

  static fromSnapshot(snapshot: FeedbackSnapshot): Feedback {
    return new Feedback(snapshot);
  }

  get identity(): string {
    return this.#snapshot.identity;
  }

  toSnapshot(): FeedbackSnapshot {
    return { ...this.#snapshot, givenAt: new Date(this.#snapshot.givenAt) };
  }
}
