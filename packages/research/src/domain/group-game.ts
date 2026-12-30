import type { GamePlayed, DilemmaPlayed, PartOfDay, VoteCast } from '@thelever-app/events';

/**
 * A game a group played, as the context where it was played gives it just before deleting it: who
 * played it, by identity, and what they did in each dilemma revealed. The options go by their
 * position in the dilemma. None of it is kept as it is: only what the consent gate lets through.
 */
export interface GroupGame {
  readonly playedIn: GamePlayed['playedIn'];
  readonly playedOn: { readonly date: string; readonly partOfDay: PartOfDay | null };
  readonly variant: GamePlayed['variant'];
  readonly ambience: string;
  readonly language: string | null;
  readonly secondsPerDilemma: number | null;
  readonly players: readonly GroupPlayer[];
  readonly dilemmas: readonly GroupDilemma[];
}

export interface GroupPlayer {
  /** Who they were in the game, which only tells its players apart. */
  readonly playerId: string;
  /** Null once nobody is behind them: they deleted their data or withdrew the game consent. */
  readonly identity: string | null;
  /** Whether the game knows they were under 18 in it. */
  readonly underEighteen: boolean;
}

export interface GroupDilemma {
  readonly id: string;
  readonly version: number;
  readonly position: number;
  readonly origin: DilemmaPlayed['origin'];
  readonly private: boolean;
  /** Whose name took the gap; null without a gap. */
  readonly personInTheGap: string | null;
  readonly revealedBy: DilemmaPlayed['revealedBy'];
  readonly revealMs: number | null;
  /** What each player did in it; the person in the gap has no vote to give. */
  readonly answers: readonly GroupAnswer[];
  readonly reactions: readonly GroupReaction[];
  /** Who liked it in its reveal. */
  readonly likes: readonly {
    readonly playerId: string;
    readonly consentWhenPlaying: number | null;
  }[];
}

export interface GroupAnswer {
  readonly playerId: string;
  readonly vote: VoteCast['vote'] | null;
  readonly optionOrder: readonly number[] | null;
  readonly responseMs: number | null;
  readonly language: string | null;
  readonly votePredictions: readonly { readonly about: string; readonly option: number }[];
  readonly distributionPrediction:
    readonly { readonly option: number; readonly percentage: number }[] | null;
  /** The version of the research consent they had given when they answered, if any. */
  readonly consentWhenPlaying: number | null;
}

export interface GroupReaction {
  readonly playerId: string;
  readonly emoji: string;
  /** Whose vote it is to; null for one to the dilemma. */
  readonly about: string | null;
  readonly consentWhenPlaying: number | null;
}
