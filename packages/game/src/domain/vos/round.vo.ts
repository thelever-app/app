import type { Category } from './category.vo.ts';
import type { CandidateDilemma } from './classification.vo.ts';

/**
 * A dilemma of the catalog, as the lobby needs it: to check that it suits the room, to warn when it
 * needs more players and to space the dilemmas the game draws around it.
 */
export interface LobbyDilemma extends CandidateDilemma {
  /** Whether an honest answer can show a player up before someone in the role the dilemma names. */
  readonly compromising: boolean;
  /** Whether it is the private dilemma of a player, which only they put in a round. */
  readonly private: boolean;
}

/**
 * Where the dilemma of a round comes from (glossary, «Origen del dilema»): drawn by the system
 * (random), one of the catalog or of the player's own that a player puts (specific), or one a
 * player creates for it (new).
 */
export type DilemmaOrigin = 'random' | 'specific' | 'new';

export const DILEMMA_ORIGINS = ['random', 'specific', 'new'] as const;

/**
 * The minimum age a random round asks of its dilemma: any, 16 or 18. Only an adults-only room asks
 * for one, since in any other room every dilemma is from 16.
 */
export const CONTENT_AGES = ['any', 'from-16', 'adults-only'] as const;

export type ContentAge = (typeof CONTENT_AGES)[number];

/** Whether a random round asks for a compromising dilemma: only where they are on. */
export const CONTENT_COMPROMISING = ['any', 'no', 'yes'] as const;

export type ContentCompromising = (typeof CONTENT_COMPROMISING)[number];

/**
 * What the dilemma of a random round must be besides its categories (glossary, «Contenido de la
 * ronda»), in the two ways the room tells dilemmas apart.
 */
export interface RoundContent {
  readonly age: ContentAge;
  readonly compromising: ContentCompromising;
}

/** Any content: any age and compromising or not. */
export const ANY_CONTENT: RoundContent = { age: 'any', compromising: 'any' };

export function isAnyContent({ age, compromising }: RoundContent): boolean {
  return age === 'any' && compromising === 'any';
}

/** Whether a dilemma of that minimum age, compromising or not, is of the content. */
export function isOfContent(
  dilemma: { readonly minimumAge: number; readonly compromising: boolean },
  { age, compromising }: RoundContent,
): boolean {
  return (
    (age === 'any' || dilemma.minimumAge === (age === 'adults-only' ? 18 : 16)) &&
    (compromising === 'any' || dilemma.compromising === (compromising === 'yes'))
  );
}

/** A dilemma of the catalog the system draws; null categories draw from every one. */
export interface RandomRoundSnapshot {
  readonly id: number;
  readonly origin: 'random';
  readonly categories: readonly Category[] | null;
  readonly content: RoundContent;
}

/**
 * A round of the settings of the room, with an id of its own in the room, so a player putting its
 * dilemma keeps it when others add or remove other rounds. The dilemma a player puts in a specific
 * or a new round the room keeps apart, because who put it is secret.
 */
export type RoundSnapshot =
  | RandomRoundSnapshot
  | { readonly id: number; readonly origin: 'specific' }
  | { readonly id: number; readonly origin: 'new' };

/** A round of a sent game: its sender puts the dilemma of each specific round as they send it. */
export type SentRoundSnapshot =
  | RandomRoundSnapshot
  | { readonly id: number; readonly origin: 'specific'; readonly dilemma: LobbyDilemma };

/** A round of any way to play. */
export type AnyRoundSnapshot = RoundSnapshot | SentRoundSnapshot;

/**
 * A random round from every category, of any content unless given another: what a round left out
 * goes back to.
 */
export function randomRound(id: number, content: RoundContent = ANY_CONTENT): RandomRoundSnapshot {
  return { id, origin: 'random', categories: null, content };
}
