import type { FeedbackMoment } from '../../domain/vos/feedback-moment.vo.ts';
import type { Improvement } from '../../domain/vos/improvement.vo.ts';
import type { FeedbackRepository } from '../ports/feedback-repository.port.ts';

/** A feedback as the file a player downloads shows it. */
export interface FeedbackData {
  readonly givenAt: string;
  readonly rating: number;
  readonly improvements: readonly Improvement[];
  readonly comment: string | null;
  readonly moment: FeedbackMoment;
  readonly language: string;
  readonly ambience: string | null;
  readonly webVersion: string | null;
}

/** The feedback of an identity, oldest first. */
export interface ExportFeedbackData {
  execute(identity: string): Promise<FeedbackData[] | undefined>;
}

export class ExportFeedbackDataUseCase implements ExportFeedbackData {
  readonly #feedback: FeedbackRepository;

  constructor(feedback: FeedbackRepository) {
    this.#feedback = feedback;
  }

  async execute(identity: string): Promise<FeedbackData[] | undefined> {
    const kept = await this.#feedback.ofIdentity(identity);
    if (kept.length === 0) return undefined;
    return kept.map((feedback) => {
      const { givenAt, rating, improvements, comment, moment, language, ambience, webVersion } =
        feedback.toSnapshot();
      return {
        givenAt: givenAt.toISOString(),
        rating,
        improvements,
        comment,
        moment,
        language,
        ambience,
        webVersion,
      };
    });
  }
}

/** Deletes every feedback of an identity, when its data are deleted. */
export interface EraseFeedbackData {
  execute(identity: string): Promise<void>;
}

export class EraseFeedbackDataUseCase implements EraseFeedbackData {
  readonly #feedback: FeedbackRepository;

  constructor(feedback: FeedbackRepository) {
    this.#feedback = feedback;
  }

  async execute(identity: string): Promise<void> {
    await this.#feedback.erase(identity);
  }
}
