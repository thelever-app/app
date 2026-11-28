import type { GameStateDto, TitleDto } from '@thelever-app/protocol';
import type { IconName } from '../components/icon.tsx';

export type Results = NonNullable<GameStateDto['results']>;
export type GameTitle = Results['titles'][number];
export type TitleHolder = GameTitle['winners'][number];

/** The symbol of each title, on its screen and as its badge in the ranking. */
export const TITLE_ICONS: Readonly<Record<TitleDto, IconName>> = {
  'almas-gemelas': 'favorite',
  'verso-suelto': 'callSplit',
  'la-voz-del-grupo': 'campaign',
  'iman-de-reacciones': 'addReaction',
  enigma: 'help',
  'libro-abierto': 'menuBook',
  'el-mentalista': 'psychology',
  'ojo-de-halcon': 'visibility',
  'el-rayo': 'bolt',
};

/** A dilemma of a screen of the group, with how many chose each option. */
export type GroupDilemma = NonNullable<Results['mostDivisiveDilemma']>;

/** A screen of the group of an anonymous room: the dilemma that divided it the most, or united it. */
export interface GroupScreen {
  readonly which: 'divided' | 'united';
  readonly dilemma: GroupDilemma;
}

/** The titles with a screen of their own, in their order: in an anonymous room, the ranking marks El Mentalista. */
export function shownTitles(game: Pick<GameStateDto, 'results'>, anonymous: boolean): GameTitle[] {
  return (game.results?.titles ?? []).filter(
    ({ title }) => !anonymous || title !== 'el-mentalista',
  );
}

/** The screens of the group of an anonymous room that have a dilemma to show, in their order. */
export function groupScreens(game: Pick<GameStateDto, 'results'>): GroupScreen[] {
  const divided = game.results?.mostDivisiveDilemma;
  const united = game.results?.mostUnanimousDilemma;
  return [
    ...(divided ? [{ which: 'divided' as const, dilemma: divided }] : []),
    ...(united ? [{ which: 'united' as const, dilemma: united }] : []),
  ];
}

/**
 * How many screens the results have: in a nominal room, each title won, who knows you best and the
 * ranking; in an anonymous one, each title with a screen, the screens of the group and the ranking.
 */
export function resultsScreens(game: Pick<GameStateDto, 'results'>, anonymous: boolean): number {
  return anonymous
    ? shownTitles(game, true).length + groupScreens(game).length + 1
    : (game.results?.titles.length ?? 0) + 2;
}

/** The titles each player won, in the order they are shown. */
export function titlesOf(results: Results | null, playerId: string): GameTitle[] {
  return (results?.titles ?? []).filter(({ winners }) =>
    winners.some(({ playerIds }) => playerIds.includes(playerId)),
  );
}

/** Who shares Almas gemelas with the player, if they won it. */
export function soulmatesOf(results: Results | null, playerId: string): string[] {
  const title = results?.titles.find(({ title: name }) => name === 'almas-gemelas');
  return (title?.winners ?? []).flatMap(({ playerIds }) =>
    playerIds.includes(playerId) ? playerIds.filter((other) => other !== playerId) : [],
  );
}
