import type { LeagueDayTally } from '../entities/league-day.ts';
import {
  award,
  MINIMUM_VOTED_FOR_A_TITLE,
  one,
  type Candidate,
  type GameTitle,
  type TITLES,
} from './game-results.ts';

/**
 * The titles of the week of a league, in the order they are shown: those of a game but Imán de
 * reacciones, as a league has no reactions, and El Mentalista, which the Mentalist of the week is.
 */
export const WEEK_TITLES = [
  'almas-gemelas',
  'verso-suelto',
  'la-voz-del-grupo',
  'enigma',
  'libro-abierto',
] as const satisfies readonly (typeof TITLES)[number][];

export type WeekTitle = (typeof WEEK_TITLES)[number];

/**
 * The titles of a closed week of a league, with what its days counted, as those of a game: only the
 * members in the league who answered at least 3 of its dilemmas, a tie shares a title and a title
 * nobody wins is left out.
 */
export function weeklyTitles({
  memberIds,
  tallies,
}: {
  /** The members in the league, in the order they joined. */
  readonly memberIds: readonly string[];
  /** One per daily dilemma of the week that closed, both of a day if the league plays both. */
  readonly tallies: readonly LeagueDayTally[];
}): GameTitle[] {
  const votesOf = (memberId: string) =>
    tallies.flatMap(({ votes }) => votes.filter((vote) => vote.memberId === memberId));
  const eligible = memberIds.filter(
    (memberId) => votesOf(memberId).length >= MINIMUM_VOTED_FOR_A_TITLE,
  );
  const hits = tallies.flatMap((tally) => tally.hits);

  const bySide = (side: 'minority' | 'majority') =>
    eligible.map((memberId) => {
      const voted = votesOf(memberId);
      const count = voted.filter((vote) => vote[side]).length;
      return one(memberId, count, count, voted.length);
    });
  const guessed = () =>
    eligible.flatMap((memberId) => {
      const about = hits.filter(({ aboutId }) => aboutId === memberId);
      if (about.length === 0) return [];
      const right = about.filter((hit) => hit.right).length;
      return [one(memberId, right / about.length, right, about.length)];
    });
  const soulmates = () =>
    eligible.flatMap((first, index) =>
      eligible.slice(index + 1).flatMap((second): Candidate[] => {
        const between = hits.filter(
          ({ memberId, aboutId }) =>
            (memberId === first && aboutId === second) ||
            (memberId === second && aboutId === first),
        );
        if (between.length === 0) return [];
        return [
          {
            playerIds: [first, second],
            value: between.reduce((total, { points }) => total + points, 0),
            count: between.filter((hit) => hit.right).length,
            of: between.length,
          },
        ];
      }),
    );

  const candidatesOf: Record<WeekTitle, () => readonly Candidate[]> = {
    'almas-gemelas': soulmates,
    'verso-suelto': () => bySide('minority'),
    'la-voz-del-grupo': () => bySide('majority'),
    enigma: guessed,
    'libro-abierto': guessed,
  };
  return WEEK_TITLES.flatMap((title): GameTitle[] => {
    const awarded = award(candidatesOf[title](), title === 'enigma' ? 'fewest' : 'most');
    return awarded ? [{ title, ...awarded }] : [];
  });
}
