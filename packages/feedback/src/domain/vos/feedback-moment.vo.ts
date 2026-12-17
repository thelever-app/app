/**
 * Where the player gave their feedback: at the end of a game, live or sent; at the result of the
 * daily dilemma voted alone; or from Settings, whenever they wanted.
 */
export const FEEDBACK_MOMENTS = ['game-end', 'daily-result', 'settings'] as const;

export type FeedbackMoment = (typeof FEEDBACK_MOMENTS)[number];
