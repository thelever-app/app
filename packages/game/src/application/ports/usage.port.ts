/**
 * A fact of use of the game, for the product analytics: never a vote, a prediction, a reaction
 * nor which dilemmas are played.
 */
export type UsageFact =
  | { readonly kind: 'room-created'; readonly identity: string; readonly roomId: string }
  /** Someone joined the room of someone else, not again after leaving it. */
  | { readonly kind: 'room-joined'; readonly identity: string; readonly roomId: string }
  | {
      readonly kind: 'game-started' | 'game-ended';
      /** Who plays it, each once: not who was forgotten, who is tied to nobody. */
      readonly identities: readonly string[];
      /** How many play it, the forgotten ones too. */
      readonly players: number;
      readonly roomId: string;
      readonly gameId: string;
    }
  /**
   * Someone sent a game to their group; another to the same group from the end of one, or not; with
   * the dilemma of a result (the daily dilemma, a room or a sent game), or not; from the end of the
   * game of a room, to go on tomorrow, or not.
   */
  | {
      readonly kind: 'sent-game-sent';
      readonly identity: string;
      readonly sentGameId: string;
      /** How many members it has, the sender too. */
      readonly members: number;
      readonly deadlineHours: number;
      readonly fromAnother: boolean;
      readonly fromDilemma: 'daily' | 'room' | 'sent-game' | 'catalog' | 'my-dilemmas' | null;
      readonly fromRoom: boolean;
    }
  /** Someone claimed a nickname of a sent game; someone finished its dilemmas. */
  | {
      readonly kind: 'sent-game-claimed' | 'sent-game-finished';
      readonly identity: string;
      readonly sentGameId: string;
    }
  /** A sent game closed: because everyone finished, or its deadline ended. */
  | {
      readonly kind: 'sent-game-closed';
      /** Who claimed a member, each once: who never opened the link is tied to nobody. */
      readonly identities: readonly string[];
      readonly sentGameId: string;
      readonly by: 'everyone' | 'deadline' | 'sender';
      readonly members: number;
      /** From when it was sent until it closed. */
      readonly msToClose: number;
    }
  /** Someone founded a league; someone joined one, or was brought back to it. */
  | {
      readonly kind: 'league-founded';
      readonly identity: string;
      readonly leagueId: string;
      readonly dailyDilemmas: readonly ('classic' | 'spicy')[];
    }
  | { readonly kind: 'league-joined'; readonly identity: string; readonly leagueId: string }
  /** A member left the league, or its founder took them out. */
  | {
      readonly kind: 'league-left';
      readonly identity: string;
      readonly leagueId: string;
      readonly by: 'member' | 'founder';
    }
  /** A member answered the day of the league, among that many who play it. */
  | {
      readonly kind: 'league-answered';
      readonly identity: string;
      readonly leagueId: string;
      readonly playing: number;
    }
  /** A member told the league who is missing today. */
  | { readonly kind: 'league-reminded'; readonly identity: string; readonly leagueId: string }
  /** A member shared the link of the game, who is missing, or that the result is ready. */
  | {
      readonly kind: 'sent-game-shared';
      readonly identity: string;
      readonly sentGameId: string;
      readonly what: 'invitation' | 'reminder' | 'result';
    };

/**
 * Where the facts of use go. What happened is already saved: a fact that cannot be kept must not
 * undo it, so recording one never fails the command.
 */
export interface Usage {
  record(fact: UsageFact): Promise<void>;
}
