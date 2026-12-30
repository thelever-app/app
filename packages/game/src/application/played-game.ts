import type { AmbienceOrCustom } from '../domain/vos/ambience.vo.ts';
import type { Seal, VotePrediction } from '../domain/vos/answer.vo.ts';
import type { DidNotVoteReason, RevealedBy } from '../domain/entities/game.ts';
import type { DilemmaOrigin } from '../domain/vos/round.vo.ts';
import type { PredictedShare } from '../domain/vos/distribution-prediction.vo.ts';
import type { DilemmaLanguage, RoomVariant } from '../domain/vos/room-settings.vo.ts';

/**
 * What a group played, as it stands just before its game data are deleted: only the dilemmas it
 * got to reveal, with what each player did in them and who is behind each player. It is for
 * whoever keeps something of it after that; the Game context keeps none.
 */
export interface PlayedGame {
  readonly variant: RoomVariant;
  readonly ambience: AmbienceOrCustom;
  /** Null where each one reads it in their own language, with none in common. */
  readonly dilemmaLanguage: DilemmaLanguage | null;
  /** Null where nobody plays against the clock. */
  readonly timePerDilemmaSeconds: number | null;
  readonly players: readonly PlayerOfPlayedGame[];
  readonly dilemmas: readonly DilemmaOfPlayedGame[];
}

export interface PlayerOfPlayedGame {
  readonly playerId: string;
  /**
   * Null when nobody is behind them: they deleted their data, withdrew the game consent or left
   * the league, or the nickname was never claimed.
   */
  readonly identity: string | null;
  /** Whether the game knows that they were under 18 in it; where it does not, it is false. */
  readonly underEighteen: boolean;
}

export interface DilemmaOfPlayedGame {
  readonly dilemmaId: string;
  readonly version: number;
  /** In the order of the dilemma, which is the same in every language. */
  readonly optionIds: readonly string[];
  readonly position: number;
  /** Of the round it was played in, or the daily dilemma, which comes with the day. */
  readonly origin: DilemmaOrigin | 'daily';
  readonly private: boolean;
  readonly personInTheGap: string | null;
  /** Null where nobody reveals it: the game closes. */
  readonly revealedBy: RevealedBy | null;
  /** How long the group spent on its reveal, if it was measured. */
  readonly timeSpentMs: number | null;
  readonly answers: readonly AnswerOfPlayedGame[];
  readonly reactions: readonly {
    readonly playerId: string;
    /** Whose vote it is to; null for one to the dilemma. */
    readonly aboutId: string | null;
    readonly emoji: string;
    readonly seal: Seal;
  }[];
  /** The likes given to it while the group played. */
  readonly likes: readonly { readonly playerId: string; readonly seal: Seal }[];
}

/** What a player did in a dilemma: an answer, or the reason for not giving one. */
export interface AnswerOfPlayedGame {
  readonly playerId: string;
  /** Null when they did not vote, and for the person in the gap, who has no vote to give. */
  readonly vote: string | null;
  /** Null when they voted, and for the person in the gap. */
  readonly didNotVote: DidNotVoteReason | null;
  readonly votePredictions: readonly VotePrediction[];
  readonly distributionPrediction: readonly PredictedShare[] | null;
  readonly optionOrder: readonly string[] | null;
  readonly responseTimeMs: number | null;
  readonly language: string | null;
  /** Null where none is kept with the answer. */
  readonly seal: Seal | null;
}
