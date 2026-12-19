import { CommentVO } from '../vos/comment.vo.ts';
import type { FeedbackMoment } from '../vos/feedback-moment.vo.ts';
import { type Improvement, ImprovementsVO } from '../vos/improvement.vo.ts';
import { RatingVO } from '../vos/rating.vo.ts';

export interface FeedbackSnapshot {
  readonly id: string;
  readonly identity: string;
  readonly givenAt: Date;
  readonly rating: number;
  /** What the player would improve, each once and in the order of the list; none if none. */
  readonly improvements: readonly Improvement[];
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

  /**
   * The player chose a face and maybe what they would improve and a comment: the rating is needed,
   * the rest is not. The comment does not need the improvement something else, as the webs already
   * installed send it alone.
   */
  static give({
    rating,
    improvements,
    comment,
    ...given
  }: Omit<FeedbackSnapshot, 'rating' | 'improvements'> & {
    readonly rating: number | null;
    readonly improvements: readonly string[];
  }): Feedback {
    return new Feedback({
      ...given,
      rating: new RatingVO(rating).value,
      improvements: new ImprovementsVO(improvements).value,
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
    return {
      ...this.#snapshot,
      givenAt: new Date(this.#snapshot.givenAt),
      improvements: [...this.#snapshot.improvements],
    };
  }
}
