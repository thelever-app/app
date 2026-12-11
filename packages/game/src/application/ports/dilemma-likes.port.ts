import type { Seal } from '../../domain/vos/answer.vo.ts';

/** What a like given in the reveal of a game weighs; one given from the catalog weighs less. */
export const GAME_LIKE_WEIGHT = 1;

/** «Buen dilema» given by a player to a dilemma, with the seal in force when they gave it. */
export interface DilemmaLike {
  /** Who gave it: a like belongs to the identity, not to the room, which is deleted. */
  readonly identity: string;
  readonly dilemmaId: string;
  readonly seal: Seal;
  readonly at: Date;
}

/**
 * How the Game context keeps the likes its players give, one per identity and dilemma in all,
 * apart from the room so they outlive it. Dilemmas reads them for the rating.
 */
export interface DilemmaLikes {
  /** Keeps it once; a like the identity gave to that dilemma from the catalog weighs as one of a game. */
  like(like: DilemmaLike): Promise<void>;
  /** Takes back the like the identity gave to that dilemma, wherever it gave it; none, nothing. */
  unlike(identity: string, dilemmaId: string): Promise<void>;
  hasLiked(identity: string, dilemmaId: string): Promise<boolean>;
  /** Every like of the identity, the oldest first. */
  likesOf(
    identity: string,
  ): Promise<readonly (DilemmaLike & { readonly givenIn: 'game' | 'catalog' })[]>;
  /** Takes back every like of the identity: what the dilemmas weigh no longer counts them. */
  forgetAllOf(identity: string): Promise<void>;
  /**
   * Gives `into` the likes of `from` to the dilemmas it has not liked, and takes back the rest: who
   * liked a dilemma with both still weighs once on it, with the like of `into`.
   */
  moveAllOf(from: string, into: string): Promise<void>;
}
