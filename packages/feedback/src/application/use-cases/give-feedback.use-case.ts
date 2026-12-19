import { Feedback } from '../../domain/entities/feedback.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { FeedbackMoment } from '../../domain/vos/feedback-moment.vo.ts';
import type { FeedbackRepository } from '../ports/feedback-repository.port.ts';

export interface GiveFeedbackInput {
  readonly identity: string;
  /** The face the player chose, from 1 to 5; none if they chose none. */
  readonly rating: number | null;
  /** What the player would improve, as the device names it; none if they chose none. */
  readonly improvements: readonly string[];
  readonly comment: string | null;
  readonly moment: FeedbackMoment;
  readonly language: string;
  readonly ambience: string | null;
  readonly webVersion: string | null;
}

/**
 * Keeps what a player tells the team, whether or not they object to product analytics: giving it
 * is their own act.
 */
export interface GiveFeedback {
  execute(input: GiveFeedbackInput): Promise<void>;
}

export class GiveFeedbackUseCase implements GiveFeedback {
  readonly #feedback: FeedbackRepository;
  readonly #ids: IdGenerator;
  readonly #clock: Clock;

  constructor(feedback: FeedbackRepository, ids: IdGenerator, clock: Clock) {
    this.#feedback = feedback;
    this.#ids = ids;
    this.#clock = clock;
  }

  async execute(input: GiveFeedbackInput): Promise<void> {
    await this.#feedback.save(
      Feedback.give({ ...input, id: this.#ids.generate(), givenAt: this.#clock.now() }),
    );
  }
}
