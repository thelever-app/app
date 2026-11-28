import {
  award,
  MINIMUM_VOTED_FOR_A_TITLE,
  one,
  type Candidate,
  type GameResults,
  type GameTitle,
  type ResultsPlayer,
} from './game-results.ts';
import { rankByPoints } from './rank-by-points.ts';

/** What the results of an anonymous room need of each dilemma played: nothing anyone voted. */
export interface AnonymousResultsDilemma {
  readonly dilemmaId: string;
  readonly personInTheGap: string | null;
  /** Who voted it, without what. */
  readonly voterIds: ReadonlySet<string>;
  /** The points of each distribution prediction that scored. */
  readonly points: ReadonlyMap<string, number>;
  /** How long each one who answered it took, the person in the gap too. */
  readonly responseTimesMs: ReadonlyMap<string, number>;
}

/**
 * The results of a game of an anonymous room: Ojo de halcón, for the best distribution prediction
 * of a single dilemma; El Rayo, for who answered fastest on average; and El Mentalista, who leads
 * the ranking of who reads the group best. None of them comes from what anyone voted. Ojo de halcón
 * and El Rayo follow the rules of the titles of a nominal room; El Mentalista, those of the ranking.
 */
export function anonymousGameResults({
  players,
  dilemmas,
}: {
  /** The players who are still in the game, in its order. */
  readonly players: readonly ResultsPlayer[];
  readonly dilemmas: readonly AnonymousResultsDilemma[];
}): GameResults {
  const eligible = players
    .map(({ playerId }) => playerId)
    .filter(
      (playerId) =>
        dilemmas.filter(
          ({ voterIds, personInTheGap }) => voterIds.has(playerId) || personInTheGap === playerId,
        ).length >= MINIMUM_VOTED_FOR_A_TITLE,
    );

  const hawkEyes = eligible.flatMap((playerId): Candidate[] => {
    const scored = dilemmas.flatMap(({ dilemmaId, points }) => {
      const scoredPoints = points.get(playerId);
      return scoredPoints === undefined ? [] : [{ dilemmaId, points: scoredPoints }];
    });
    const best = scored.reduce<(typeof scored)[number] | undefined>(
      (top, candidate) => (top === undefined || candidate.points > top.points ? candidate : top),
      undefined,
    );
    return best
      ? [{ ...one(playerId, best.points, best.points, null), dilemmaId: best.dilemmaId }]
      : [];
  });
  const lightnings = eligible.flatMap((playerId): Candidate[] => {
    const times = dilemmas.flatMap(({ responseTimesMs }) => {
      const time = responseTimesMs.get(playerId);
      return time === undefined ? [] : [time];
    });
    if (times.length === 0) return [];
    const average = times.reduce((total, time) => total + time, 0) / times.length;
    return [one(playerId, average, Math.round(average), null)];
  });

  const ranking = rankByPoints(players.map(({ playerId, points }) => ({ playerId, points })));
  const mentalists = ranking.filter(({ mentalist }) => mentalist);
  const titles: GameTitle[] = [
    ...withWinner('ojo-de-halcon', award(hawkEyes, 'most')),
    ...withWinner('el-rayo', award(lightnings, 'fewest')),
    ...(mentalists.length > 0
      ? [
          {
            title: 'el-mentalista' as const,
            winners: mentalists.map(({ playerId, points }) => ({
              playerIds: [playerId],
              count: points,
              of: null,
            })),
            runnersUp: [],
          },
        ]
      : []),
  ];
  return { titles, ranking, knownBestBy: new Map() };
}

function withWinner(
  title: GameTitle['title'],
  awarded: Pick<GameTitle, 'winners' | 'runnersUp'> | null,
): GameTitle[] {
  return awarded ? [{ title, ...awarded }] : [];
}
