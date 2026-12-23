import type { Language } from '../../domain/vos/language.vo.ts';

/** What Moderation needs of the dilemmas of the catalog, which another context keeps. */
export interface ModeratedDilemmas {
  /**
   * The dilemma a notice points to by its link or its number in the catalog; null if it points to
   * none, such as a room and a nickname.
   */
  dilemmaOf(reference: string): Promise<string | null>;
  /**
   * The dilemmas that hiding, restoring and withdrawing it reach: itself, its original and every
   * translation of it.
   */
  familyOf(dilemmaId: string): Promise<readonly string[]>;
  /** Its text, for the issue and for whoever reported it; null if there is no such dilemma. */
  textOf(dilemmaId: string): Promise<string | null>;
  /** Out of new games, with its translations, until the team decides. */
  hide(dilemmaId: string): Promise<void>;
  /** Back to what it was before the reports hid it. */
  restore(dilemmaId: string): Promise<void>;
  /**
   * Out of new games for good, with its translations: loading the catalog does not bring it back.
   * The creator of a dilemma of a player reads the reasons.
   */
  withdraw(dilemmaId: string, reasons: RejectionReasons): Promise<void>;
  /**
   * The team approves that version of a dilemma of a player that waits for a person: it is played,
   * or published, from then on. False if the version is no longer waiting, because its creator
   * discarded it, edited it again, cancelled its publication or deleted the dilemma.
   */
  approve(dilemmaId: string, version: number): Promise<boolean>;
  /**
   * The team rejects that version: a first version stays rejected with the reasons, which its
   * creator reads; changes are discarded; one to publish stays private. False if the version is no
   * longer waiting.
   */
  reject(dilemmaId: string, version: number, reasons: RejectionReasons): Promise<boolean>;
  /**
   * The team blocks who created the dilemma: they create, change and publish none, and read the
   * reasons, but play as before. Gives who they are; null if there is nobody to block, since it is
   * of the curation team or its creator deleted it or their data.
   */
  blockCreatorOf(dilemmaId: string, reasons: RejectionReasons): Promise<string | null>;
  /** The team lets them create again. */
  unblockCreator(identity: string): Promise<void>;
}

/** Why the team rejected or withdrew a dilemma of a player, or blocked them, as they read it. */
export interface RejectionReasons {
  /** What the team saw, in every language of the app. */
  readonly facts: Readonly<Record<Language, string>>;
  /** The section of the terms of use. */
  readonly rule: string;
  readonly decidedAt: Date;
}
