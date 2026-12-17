import type { Feedback } from '../../domain/entities/feedback.ts';

/** The feedback of the players, by identity. */
export interface FeedbackRepository {
  save(feedback: Feedback): Promise<void>;
  /** That of an identity, oldest first. */
  ofIdentity(identity: string): Promise<Feedback[]>;
  erase(identity: string): Promise<void>;
}
