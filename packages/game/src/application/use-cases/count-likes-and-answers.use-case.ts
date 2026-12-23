import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { CountedDilemma, DilemmaPlayQueries } from '../ports/dilemma-play-queries.port.ts';

/** What the rating of a dilemma counts, as Game keeps it. */
export interface LikesAndAnswers {
  readonly dilemmaId: string;
  /** The likes given in the reveal of a game. */
  readonly gameLikes: number;
  /** The likes given from the catalog. */
  readonly catalogLikes: number;
  /** The answers the games of the rooms and the sent games gave it. */
  readonly answers: number;
}

/** How another context learns what the rating of some dilemmas counts: their likes and answers. */
export interface CountLikesAndAnswers {
  /** One for each dilemma asked, in the same order, with zeros for one nobody liked nor answered. */
  execute(dilemmas: readonly CountedDilemma[]): Promise<readonly LikesAndAnswers[]>;
}

export class CountLikesAndAnswersUseCase implements CountLikesAndAnswers {
  readonly #likes: DilemmaLikes;
  readonly #plays: DilemmaPlayQueries;

  constructor(likes: DilemmaLikes, plays: DilemmaPlayQueries) {
    this.#likes = likes;
    this.#plays = plays;
  }

  async execute(dilemmas: readonly CountedDilemma[]): Promise<readonly LikesAndAnswers[]> {
    if (dilemmas.length === 0) return [];
    const [likes, answers] = await Promise.all([
      this.#likes.countsOf(dilemmas),
      this.#plays.answersOf(dilemmas),
    ]);
    const likesOf = new Map(likes.map((counts) => [counts.dilemmaId, counts]));
    const answersOf = new Map(answers.map((counts) => [counts.dilemmaId, counts.answers]));
    return dilemmas.map(({ dilemmaId }) => ({
      dilemmaId,
      gameLikes: likesOf.get(dilemmaId)?.game ?? 0,
      catalogLikes: likesOf.get(dilemmaId)?.catalog ?? 0,
      answers: answersOf.get(dilemmaId) ?? 0,
    }));
  }
}
