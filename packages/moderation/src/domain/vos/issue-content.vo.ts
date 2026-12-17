/**
 * What an issue is about: a dilemma, the nickname a player goes by, what a notice points to when it
 * names no dilemma, such as a room and a nickname, as its sender wrote it, or a version of a
 * private dilemma the automatic filter found doubtful.
 */
export type IssueContent =
  | { readonly kind: 'dilemma'; readonly dilemmaId: string }
  /** The owner is null once their data are deleted. */
  | { readonly kind: 'nickname'; readonly nickname: string; readonly owner: string | null }
  | { readonly kind: 'reference'; readonly reference: string }
  | { readonly kind: 'dilemma-review'; readonly dilemmaId: string; readonly version: number };
