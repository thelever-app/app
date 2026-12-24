/**
 * The texts the first access asks for: the terms of use, which are accepted, and the game
 * consent, which is given. Both are versioned, and the version each identity accepted is kept.
 */
export const LEGAL_DOCUMENTS = ['terms-of-use', 'game-consent'] as const;

export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number];

/** A version of a legal document that has been published. */
export interface LegalDocumentVersion {
  readonly document: LegalDocument;
  readonly version: number;
  /**
   * Whether it changes the document so much that who accepted an earlier version must accept it
   * again before playing: substantial terms or a consent that needs to be given again.
   */
  readonly asksAgain: boolean;
}

/** Every version of the legal documents ever published, in any order. */
export type PublishedVersions = readonly LegalDocumentVersion[];

/**
 * What has been published. The second game consent tells that a vote alone adds to the world
 * result and that only the mark of having voted is kept: a new purpose, so it is given again. The
 * third tells of the leagues and of the vote of the day, kept until a day after its day ends and
 * seen by the leagues: longer than 24 hours and seen by others, so it is given again too. The
 * fourth tells that the history of an account keeps its own votes and, in a nominal room, the
 * split of the group, beyond 24 hours: given again too. The fifth tells of the world ranking of
 * the daily dilemma, whose points of the predictions are kept 8 weeks and seen by everyone under
 * the nickname chosen: given again too. The second terms add the account, which changes nothing
 * for whoever plays without one, so who accepted the first need not accept them. The third terms
 * add the dilemmas the players write, with their rules, the automatic filter and the permission
 * to keep, translate and show them: new obligations, so they are accepted again. The fourth terms
 * let players publish those dilemmas in the catalog, with the licence they give, which cannot be taken
 * back once a version is published as open data, and let the curation team stop someone from creating
 * more: accepted again too. The fifth terms no longer make private again a published dilemma that
 * few players like: it asks nothing new, so who accepted the fourth need not accept them.
 */
export const PUBLISHED_VERSIONS: PublishedVersions = [
  { document: 'terms-of-use', version: 1, asksAgain: true },
  { document: 'terms-of-use', version: 2, asksAgain: false },
  { document: 'terms-of-use', version: 3, asksAgain: true },
  { document: 'terms-of-use', version: 4, asksAgain: true },
  { document: 'terms-of-use', version: 5, asksAgain: false },
  { document: 'game-consent', version: 1, asksAgain: true },
  { document: 'game-consent', version: 2, asksAgain: true },
  { document: 'game-consent', version: 3, asksAgain: true },
  { document: 'game-consent', version: 4, asksAgain: true },
  { document: 'game-consent', version: 5, asksAgain: true },
];

/** The version that is accepted now. */
export function currentVersionOf(document: LegalDocument, published: PublishedVersions): number {
  return Math.max(0, ...versionsOf(document, published).map(({ version }) => version));
}

/** The earliest version that is still enough: the last one that asks to be accepted again. */
export function versionRequiredOf(document: LegalDocument, published: PublishedVersions): number {
  const asking = versionsOf(document, published).filter(({ asksAgain }) => asksAgain);
  return Math.max(0, ...asking.map(({ version }) => version));
}

function versionsOf(document: LegalDocument, published: PublishedVersions): LegalDocumentVersion[] {
  return published.filter((version) => version.document === document);
}
