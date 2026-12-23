import type { Seal } from '../../domain/vos/answer.vo.ts';
import type { CountedDilemma } from './dilemma-play-queries.port.ts';

/** «Buen dilema» given by a player to a dilemma, with the seal in force when they gave it. */
export interface DilemmaLike {
  /** Who gave it: a like belongs to the identity, not to the room, which is deleted. */
  readonly identity: string;
  readonly dilemmaId: string;
  /** The version they liked. */
  readonly version: number;
  readonly seal: Seal;
  readonly at: Date;
}

/** How many likes a dilemma has, by where they were given. */
export interface DilemmaLikeCounts {
  readonly dilemmaId: string;
  readonly game: number;
  readonly catalog: number;
}

/**
 * How the Game context keeps the likes its players give, one per identity and dilemma in all, of
 * the latest version they liked, apart from the room so they outlive it. Dilemmas reads them for
 * the rating.
 */
export interface DilemmaLikes {
  /**
   * Keeps it once: it takes the place of a like the identity gave to an earlier version, or to the
   * same one from the catalog.
   */
  like(like: DilemmaLike): Promise<void>;
  /** Takes back the like the identity gave to that dilemma, wherever it gave it; none, nothing. */
  unlike(identity: string, dilemmaId: string): Promise<void>;
  /** Keeps it as given from the catalog, unless the identity already liked that version or a later one. */
  likeFromCatalog(like: DilemmaLike): Promise<void>;
  /** Takes back the like the identity gave to that dilemma from the catalog; one given in a game stays. */
  unlikeFromCatalog(identity: string, dilemmaId: string): Promise<void>;
  /**
   * Whether the identity liked that version of the dilemma, or a later one; of one of the curated
   * catalog, any version, since its later ones only correct it.
   */
  hasLiked(identity: string, dilemmaId: string, version: number): Promise<boolean>;
  /** Of each of those dilemmas with likes; one without likes is left out. */
  countsOf(dilemmas: readonly CountedDilemma[]): Promise<readonly DilemmaLikeCounts[]>;
  /** Every like of the identity, the oldest first. */
  likesOf(
    identity: string,
  ): Promise<readonly (DilemmaLike & { readonly givenIn: 'game' | 'catalog' })[]>;
  /** Takes back every like of the identity: what the dilemmas weigh no longer counts them. */
  forgetAllOf(identity: string): Promise<void>;
  /**
   * Gives `into` the likes of `from` to the dilemmas it has not liked, or only at an earlier
   * version, and takes back the rest: who liked a dilemma with both still weighs once on it.
   */
  moveAllOf(from: string, into: string): Promise<void>;
}
