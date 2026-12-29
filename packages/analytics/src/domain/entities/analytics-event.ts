import type { VisitOrigin } from '../vos/visit-origin.vo.ts';

/**
 * What an analytics event tells, and nothing more: never votes, predictions, reactions
 * nor which dilemmas are played. The ids of rooms, games and leagues are random, and only tie the
 * events of one room, one game or one league together.
 */
export type AnalyticsFact =
  /** The first time the identity opened the app, and from where. */
  | { readonly kind: 'first-visit'; readonly origin: VisitOrigin }
  /** It created a room. */
  | { readonly kind: 'room-created'; readonly roomId: string }
  /** It joined the room of someone else. */
  | { readonly kind: 'room-joined'; readonly roomId: string }
  /** A game it plays started, with that many players. */
  | {
      readonly kind: 'game-started';
      readonly roomId: string;
      readonly gameId: string;
      readonly players: number;
    }
  /** A game it played reached its end, with that many players. */
  | {
      readonly kind: 'game-ended';
      readonly roomId: string;
      readonly gameId: string;
      readonly players: number;
    }
  /**
   * It sent a game to its group, with that many members and that deadline; another, or not; with
   * the dilemma of a result (the daily dilemma, a room or a sent game), or not; from the end of the
   * game of a room, to go on tomorrow, or not. Events from before they were recorded have no
   * `fromDilemma` or no `fromRoom`.
   */
  | {
      readonly kind: 'sent-game-sent';
      readonly sentGameId: string;
      readonly members: number;
      readonly deadlineHours: number;
      readonly fromAnother: boolean;
      readonly fromDilemma?: 'daily' | 'room' | 'sent-game' | 'catalog' | 'my-dilemmas' | null;
      readonly fromRoom?: boolean;
    }
  /** It claimed a nickname of a sent game; it finished its dilemmas. */
  | { readonly kind: 'sent-game-claimed' | 'sent-game-finished'; readonly sentGameId: string }
  /** A sent game it is a member of closed: because everyone finished, or its deadline ended. */
  | {
      readonly kind: 'sent-game-closed';
      readonly sentGameId: string;
      readonly by: 'everyone' | 'deadline' | 'sender';
      readonly members: number;
      readonly msToClose: number;
    }
  /** It founded a league that plays those daily dilemmas; it joined one, or was brought back to it. */
  | {
      readonly kind: 'league-founded';
      readonly leagueId: string;
      readonly dailyDilemmas: readonly string[];
    }
  | { readonly kind: 'league-joined'; readonly leagueId: string }
  /** It left a league, or its founder took it out. */
  | { readonly kind: 'league-left'; readonly leagueId: string; readonly by: 'member' | 'founder' }
  /** It answered the day of a league, among that many who play it. */
  | { readonly kind: 'league-answered'; readonly leagueId: string; readonly playing: number }
  /** It told its league who is missing today. */
  | { readonly kind: 'league-reminded'; readonly leagueId: string }
  /** It shared with the group the link of the game, who is missing, or that the result is ready. */
  | {
      readonly kind: 'sent-game-shared';
      readonly sentGameId: string;
      readonly what: 'invitation' | 'reminder' | 'result';
    }
  /**
   * It was asked for its feedback at the end of a game, live or sent, or at the result of the daily
   * dilemma voted alone; what it answered is Feedback's, never counted here.
   */
  | { readonly kind: 'feedback-offered'; readonly moment: 'game-end' | 'daily-result' }
  /** It was offered to install TheLever at the end of a game in a room; it installed it from there. */
  | { readonly kind: 'install-offered' | 'install-accepted'; readonly moment: 'game-end' }
  /** It voted a daily dilemma alone, of that ambience; the vote given in a league is `league-answered`. */
  | { readonly kind: 'daily-voted-alone'; readonly ambience: 'classic' | 'spicy' }
  /** It opened the catalog; it voted one of its dilemmas alone. */
  | { readonly kind: 'catalog-opened' | 'catalog-voted-alone' }
  /**
   * It voted a dilemma alone from the link of the dilemma or from its page of the public web. The
   * link of a dilemma for adults or a compromising one leads to the catalog, so that vote counts as
   * one of the catalog.
   */
  | { readonly kind: 'dilemma-voted-alone' }
  /**
   * It chose to share TheLever with another group at the end of a game in a room, and how that ended
   * on its device: sent with the share sheet or closed, copied or refused by the browser. Never who
   * it was sent to.
   */
  | {
      readonly kind: 'thelever-shared';
      readonly moment: 'game-end';
      readonly outcome: 'shared' | 'copied' | 'dismissed' | 'refused';
    };

export type AnalyticsEventKind = AnalyticsFact['kind'];

/** A fact of use tied to an identity, kept 13 months. */
export interface AnalyticsEvent {
  readonly id: string;
  readonly identity: string;
  readonly occurredAt: Date;
  readonly fact: AnalyticsFact;
}
