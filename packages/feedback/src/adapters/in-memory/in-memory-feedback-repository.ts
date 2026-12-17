import type { FeedbackRepository } from '../../application/ports/feedback-repository.port.ts';
import { Feedback, type FeedbackSnapshot } from '../../domain/entities/feedback.ts';

export class InMemoryFeedbackRepository implements FeedbackRepository {
  readonly #kept: FeedbackSnapshot[] = [];

  async save(feedback: Feedback): Promise<void> {
    this.#kept.push(feedback.toSnapshot());
  }

  async ofIdentity(identity: string): Promise<Feedback[]> {
    return this.#kept
      .filter((kept) => kept.identity === identity)
      .sort((a, b) => a.givenAt.getTime() - b.givenAt.getTime())
      .map((kept) => Feedback.fromSnapshot({ ...kept, givenAt: new Date(kept.givenAt) }));
  }

  async erase(identity: string): Promise<void> {
    for (let index = this.#kept.length - 1; index >= 0; index -= 1) {
      if (this.#kept[index]?.identity === identity) this.#kept.splice(index, 1);
    }
  }
}
