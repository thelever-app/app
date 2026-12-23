import type { Dilemma } from '../domain/entities/dilemma.ts';
import type { RatingCounts } from '../domain/vos/rating.vo.ts';
import { numberOf } from './catalog-number.ts';
import type { CountedDilemma, PlayedDilemmas, PlayerLike } from './ports/played-dilemmas.port.ts';

/**
 * What of a dilemma counts for its rating: every version of one of the curated catalog, whose later
 * versions only correct it; and only the current version of one of a player, since publishing it and
 * editing it start again with no likes.
 */
export function countedOf({
  id,
  version,
}: {
  readonly id: string;
  readonly version: number;
}): CountedDilemma {
  return numberOf(id) === undefined ? { dilemmaId: id, version } : { dilemmaId: id };
}

/** Where a player liked a dilemma, of the likes that count for its rating; null if they did not. */
export function likedIn(
  likes: readonly PlayerLike[],
  dilemma: { readonly id: string; readonly version: number },
): 'game' | 'catalog' | null {
  const { dilemmaId, version } = countedOf(dilemma);
  return (
    likes.find(
      (like) => like.dilemmaId === dilemmaId && (version === undefined || like.version === version),
    )?.givenIn ?? null
  );
}

/** The likes and the players of a dilemma and its translations, added up. */
export async function publicCountsOf(
  played: PlayedDilemmas,
  family: readonly Dilemma[],
): Promise<RatingCounts> {
  const counts = await played.likesAndAnswersOf(family.map(countedOf));
  return counts.reduce(
    (sum, { gameLikes, catalogLikes, answers }) => ({
      gameLikes: sum.gameLikes + gameLikes,
      catalogLikes: sum.catalogLikes + catalogLikes,
      players: sum.players + answers,
    }),
    { gameLikes: 0, catalogLikes: 0, players: 0 },
  );
}

/** How far the exploration of a dilemma has gone, as its creator sees it. */
export interface ExplorationProgress {
  /** The players who have played it, in every language; never more than it needs. */
  readonly players: number;
  /** How many have to play it before it is evaluated. */
  readonly needed: number;
}

/** How far the exploration of a dilemma has gone; null if it is not in exploration. */
export function explorationOf(
  { status }: Pick<Dilemma, 'status'>,
  { players }: RatingCounts,
  needed: number,
): ExplorationProgress | null {
  return status === 'in-exploration' ? { players: Math.min(players, needed), needed } : null;
}
