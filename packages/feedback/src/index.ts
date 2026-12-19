/**
 * @thelever-app/feedback
 *
 * The Feedback context: what players tell the team of TheLever, a face from 1 to 5, what they
 * would improve and an optional comment, tied to their identity and kept 13 months. Not product analytics: who objects to it can
 * still give it. How often it is asked for is counted there.
 */
export { Feedback, type FeedbackSnapshot } from './domain/entities/feedback.ts';
export { FEEDBACK_MOMENTS, type FeedbackMoment } from './domain/vos/feedback-moment.vo.ts';
export { IMPROVEMENTS, type Improvement } from './domain/vos/improvement.vo.ts';
export { RatingMissingError } from './domain/errors/rating-missing.error.ts';
export { InvalidRatingError } from './domain/errors/invalid-rating.error.ts';
export { CommentTooLongError } from './domain/errors/comment-too-long.error.ts';
export { UnknownImprovementError } from './domain/errors/unknown-improvement.error.ts';
export type { Clock } from './domain/ports/clock.port.ts';
export type { IdGenerator } from './domain/ports/id-generator.port.ts';
export type { FeedbackRepository } from './application/ports/feedback-repository.port.ts';
export {
  type GiveFeedback,
  type GiveFeedbackInput,
  GiveFeedbackUseCase,
} from './application/use-cases/give-feedback.use-case.ts';
export {
  type EraseFeedbackData,
  EraseFeedbackDataUseCase,
  type ExportFeedbackData,
  ExportFeedbackDataUseCase,
  type FeedbackData,
} from './application/use-cases/feedback-personal-data.use-case.ts';
