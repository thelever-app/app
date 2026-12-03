import type { VisitOrigin } from '../vos/visit-origin.vo.ts';

/**
 * What an analytics event tells, and nothing more: never votes, predictions, reactions
 * nor which dilemmas are played. The ids of rooms and games are random, and only tie the events
 * of one room or one game together.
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
  /** It sent a game to its group, with that many members and that deadline; another, or not. */
  | {
      readonly kind: 'sent-game-sent';
      readonly sentGameId: string;
      readonly members: number;
      readonly deadlineHours: number;
      readonly fromAnother: boolean;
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
  /** It reminded the group who is missing, or told it the result is ready. */
  | {
      readonly kind: 'sent-game-shared';
      readonly sentGameId: string;
      readonly what: 'reminder' | 'result';
    };

export type AnalyticsEventKind = AnalyticsFact['kind'];

/** A fact of use tied to an identity, kept 13 months. */
export interface AnalyticsEvent {
  readonly id: string;
  readonly identity: string;
  readonly occurredAt: Date;
  readonly fact: AnalyticsFact;
}
