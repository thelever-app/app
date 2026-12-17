import type { PlayedDilemma } from '../../domain/entities/game.ts';
import type { ChosenDilemma } from '../../domain/entities/room.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import {
  drawKey,
  categoriesToDraw,
  composeGame,
  fixedDilemmaIds,
  type Candidates,
  type ExplorationSlots,
} from '../../domain/services/compose-game.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { CandidateDilemma } from '../../domain/vos/classification.vo.ts';
import type { PlaySettingsVO } from '../../domain/vos/room-settings.vo.ts';
import { ANY_CONTENT, type RoundContent } from '../../domain/vos/round.vo.ts';
import type { DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';

/** What a game is put together from, whichever way it is played. */
export interface DilemmasToCompose {
  readonly settings: PlaySettingsVO;
  readonly chosenDilemmas: readonly ChosenDilemma[];
  /** Whether the game has the players a dilemma with the gap needs. */
  readonly playsTheGap: boolean;
  /** The dilemmas never to play again: those a room played in its games before. */
  readonly playedDilemmaIds: readonly string[];
  /** How many of the players have each dilemma among those they played, by its id. */
  readonly playedBy: ReadonlyMap<string, number>;
}

export interface ComposingPorts {
  readonly dilemmaCatalog: DilemmaCatalog;
  readonly randomness: Randomness;
  readonly explorationSlots: ExplorationSlots;
  /**
   * How many candidates a round draws its dilemma from, at most: enough to space it and for
   * rounds of categories in common, never the whole catalog. A setting, not a rule of the game.
   */
  readonly candidatesPerRound: number;
}

/**
 * Puts the dilemmas of a game together from its rounds, spaced and with what fewest players have
 * played first, with what the game needs of each to play it. Only how to space them and whether
 * they have the gap, of a few drawn at random for each set of categories a round draws from: the
 * game reads nothing else, and never the whole catalog.
 */
export async function composeDilemmas(
  { settings, chosenDilemmas, playsTheGap, playedDilemmaIds, playedBy }: DilemmasToCompose,
  { dilemmaCatalog, randomness, explorationSlots, candidatesPerRound }: ComposingPorts,
): Promise<PlayedDilemma[]> {
  // Nor the dilemmas played in the games of the room before, so a rematch never repeats one.
  const excludedIds = [
    ...fixedDilemmaIds(settings.rounds, chosenDilemmas, playsTheGap),
    ...playedDilemmaIds,
  ];
  const playedByEach = [...playedBy].map(([dilemmaId, players]) => ({ dilemmaId, players }));
  const candidatesOf = async (
    categories: readonly Category[] | null,
    content: RoundContent,
    rounds: number,
    status: 'in-catalog' | 'in-exploration',
  ): Promise<CandidateDilemma[]> => [
    ...(await dilemmaCatalog.findCandidates({
      // Null plays every category: the search then looks at all of them.
      ...(categories && { categories }),
      maximumMinimumAge: settings.maximumMinimumAge,
      status,
      language: settings.dilemmaLanguage,
      includeCompromising: settings.compromisingDilemmas,
      count: rounds * candidatesPerRound,
      includeGap: playsTheGap,
      excludedIds,
      content,
      playedBy: playedByEach,
    })),
  ];
  const candidatesFor = async (rounds: typeof settings.rounds) =>
    new Map<string, Candidates>(
      await Promise.all(
        categoriesToDraw(rounds, chosenDilemmas, playsTheGap).map(
          async ({ categories, content, rounds }): Promise<[string, Candidates]> => [
            drawKey(categories, content),
            {
              inCatalog: await candidatesOf(categories, content, rounds, 'in-catalog'),
              inExploration: settings.newDilemmas
                ? await candidatesOf(categories, content, rounds, 'in-exploration')
                : [],
            },
          ],
        ),
      ),
    );
  // In a rematch, the random rounds beyond the dilemmas their categories have left that the room
  // has not played play from every category, as its lobby warned the host.
  const firstDraw = await candidatesFor(settings.rounds);
  const left = (categories: readonly Category[]) => {
    const drawn = firstDraw.get(drawKey(categories, ANY_CONTENT));
    return new Set(
      [...(drawn?.inCatalog ?? []), ...(drawn?.inExploration ?? [])].map(
        ({ dilemmaId }) => dilemmaId,
      ),
    ).size;
  };
  const played = new Map<string, number>();
  let fellBack = false;
  const rounds = settings.rounds.map((round) => {
    if (round.origin !== 'random' || round.categories === null) return round;
    if (playedDilemmaIds.length === 0) return round;
    const key = drawKey(round.categories, ANY_CONTENT);
    const before = played.get(key) ?? 0;
    played.set(key, before + 1);
    if (before < left(round.categories)) return round;
    fellBack = true;
    return { ...round, categories: null };
  });
  const candidates = fellBack ? await candidatesFor(rounds) : firstDraw;
  const composed = composeGame(
    {
      rounds,
      chosenDilemmas,
      newDilemmas: settings.newDilemmas,
      candidates,
      explorationSlots,
      playsTheGap,
      playedBy,
    },
    randomness,
  );

  // The game keeps the options of each dilemma, which its rules need; the text stays in Dilemmas.
  const structures = await dilemmaCatalog.findOptionIds(composed.map(({ dilemmaId }) => dilemmaId));
  return structures.map((structure, index) => ({
    ...structure,
    origin: composed[index]!.origin,
    chosenBy: composed[index]!.chosenBy,
    private: composed[index]!.private,
  }));
}
