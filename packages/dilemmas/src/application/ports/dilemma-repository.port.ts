import type { Dilemma, TranslationOf } from '../../domain/entities/dilemma.ts';

export interface DilemmaRepository {
  /**
   * Adds the current version if it is new and keeps the status, the visibility, the name and
   * the arguments of the current version; the content of a version already saved never changes.
   * Keeps the changes in review of a dilemma of a player as a version after the current one, and
   * deletes any other version after it: changes discarded or rejected.
   * One read at its current version is only saved if nobody changed or deleted it since:
   * DilemmaChangedMeanwhileError if someone did, so asking the automatic filter between the two
   * never undoes what happened meanwhile.
   */
  save(dilemma: Dilemma): Promise<void>;
  /** The dilemma at its current version. */
  findById(id: string): Promise<Dilemma | undefined>;
  /** The dilemma with that public id, at its current version. */
  findByPublicId(publicId: string): Promise<Dilemma | undefined>;
  /** The dilemma as it was at that version, to read what was played; never to revise it. */
  findVersion(id: string, version: number): Promise<Dilemma | undefined>;
  /**
   * The translation of that version of an original into that language, at the last version that
   * translates it: one put right translates the same version again.
   */
  findTranslation(original: TranslationOf, language: string): Promise<Dilemma | undefined>;
  /** Every translation of an original, at its current version. */
  findTranslationsOf(originalId: string): Promise<Dilemma[]>;
  /** The originals that player created, at their current version, the newest first. */
  findCreatedBy(identity: string): Promise<Dilemma[]>;
  /** The ids of the originals of players in exploration now, the oldest first. */
  findIdsInExploration(): Promise<string[]>;
  /** Deletes the dilemma with every version of it. */
  delete(id: string): Promise<void>;
  /**
   * The dilemmas of the curated catalog with a public page, originals and translations, at their
   * current version, which is in the general catalog: public, named, suitable from 16, not
   * compromising and with reviewed arguments; a translation, also of the current version of its
   * original, public and in the catalog. The rest of the catalog never leaves the database for the web.
   */
  findWithPublicPage(): Promise<Dilemma[]>;
  /**
   * The public originals of the curated catalog whose current version was withdrawn from it and
   * could have had a page: suitable from 16, not compromising, named and with reviewed arguments. The rest never
   * were on the web, and the web does not say they existed.
   */
  findWithdrawnFromCatalog(): Promise<Dilemma[]>;
}
