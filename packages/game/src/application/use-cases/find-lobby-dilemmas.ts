import type { LobbyDilemma, Room } from '../../domain/entities/room.ts';
import { DilemmaNotFoundError } from '../errors/dilemma-not-found.error.ts';
import type { DilemmaCatalog, DilemmaSearch } from '../ports/dilemma-catalog.port.ts';

/**
 * The dilemmas of the general catalog in the language of the dilemmas of the room with those ids,
 * in that order, with what the room checks; with the identity of a player, their private dilemmas
 * that can be played too, and when asked those still in exploration. A dilemma that is not there
 * is not found. Whether each one suits the room is for the room to say, so it finds those for
 * adults and the compromising ones.
 */
export async function findLobbyDilemmas(
  dilemmaCatalog: DilemmaCatalog,
  dilemmaLanguage: string,
  dilemmaIds: readonly string[],
  creator?: string,
  { alsoInExploration }: { readonly alsoInExploration: boolean } = { alsoInExploration: false },
): Promise<LobbyDilemma[]> {
  const inCatalog = await findRoundDilemmas(dilemmaCatalog, dilemmaLanguage, dilemmaIds, {
    alsoInExploration,
  });
  const missing = dilemmaIds.filter(
    (dilemmaId) => !inCatalog.some((dilemma) => dilemma.dilemmaId === dilemmaId),
  );
  const found =
    creator === undefined || missing.length === 0
      ? inCatalog
      : [
          ...inCatalog,
          ...(await searchRoundDilemmas(dilemmaCatalog, dilemmaLanguage, missing, {
            status: 'private',
            creator,
          })),
        ];
  return dilemmaIds.map((dilemmaId) => {
    const dilemma = found.find((candidate) => candidate.dilemmaId === dilemmaId);
    if (!dilemma) throw new DilemmaNotFoundError(dilemmaId);
    return dilemma;
  });
}

/**
 * The same, for the dilemmas of the rounds when the settings change: only those the catalog has in
 * that language, since the room leaves the others out. Those still in exploration count too when
 * asked, as a game may have played one and its result sends it to another group.
 */
export async function findRoundDilemmas(
  dilemmaCatalog: DilemmaCatalog,
  dilemmaLanguage: string,
  dilemmaIds: readonly string[],
  { alsoInExploration }: { readonly alsoInExploration: boolean } = { alsoInExploration: false },
): Promise<LobbyDilemma[]> {
  const inCatalog = await searchRoundDilemmas(dilemmaCatalog, dilemmaLanguage, dilemmaIds, {
    status: 'in-catalog',
  });
  if (!alsoInExploration) return inCatalog;
  const missing = dilemmaIds.filter(
    (dilemmaId) => !inCatalog.some((dilemma) => dilemma.dilemmaId === dilemmaId),
  );
  const inExploration = await searchRoundDilemmas(dilemmaCatalog, dilemmaLanguage, missing, {
    status: 'in-exploration',
  });
  return [...inCatalog, ...inExploration];
}

/**
 * The dilemmas a player puts in the rounds of a game they send: public ones, in the catalog or in
 * exploration, as a game may have played one, and their own private ones that can be played. One
 * that is not there is left out.
 */
export async function findSentRoundDilemmas(
  dilemmaCatalog: DilemmaCatalog,
  dilemmaLanguage: string,
  dilemmaIds: readonly string[],
  sender: string,
): Promise<LobbyDilemma[]> {
  const found = await findRoundDilemmas(dilemmaCatalog, dilemmaLanguage, dilemmaIds, {
    alsoInExploration: true,
  });
  const missing = dilemmaIds.filter(
    (dilemmaId) => !found.some((dilemma) => dilemma.dilemmaId === dilemmaId),
  );
  if (missing.length === 0) return found;
  return [
    ...found,
    ...(await searchRoundDilemmas(dilemmaCatalog, dilemmaLanguage, missing, {
      status: 'private',
      creator: sender,
    })),
  ];
}

/**
 * The dilemmas the players put in the rounds of the room as the catalog has them now: the public
 * ones, in the catalog or in exploration, as a sent game puts one; and the private ones of each
 * player who put one and is still in the room, whose identity finds them. One the catalog no
 * longer gives is left out, and so is the private dilemma of a player who left, which nobody can
 * look for any more.
 */
export async function findChosenDilemmasNow(
  dilemmaCatalog: DilemmaCatalog,
  room: Room,
): Promise<LobbyDilemma[]> {
  const { dilemmaLanguage } = room.settings;
  const chosen = room.chosenDilemmas;
  const found = await findRoundDilemmas(
    dilemmaCatalog,
    dilemmaLanguage,
    chosen.filter((dilemma) => !dilemma.private).map(({ dilemmaId }) => dilemmaId),
    { alsoInExploration: true },
  );
  const byCreator = new Map<string, string[]>();
  for (const { dilemmaId, playerId } of chosen.filter((dilemma) => dilemma.private)) {
    const creator = room.players.find(({ id }) => id === playerId)?.identity;
    if (creator === undefined) continue;
    byCreator.set(creator, [...(byCreator.get(creator) ?? []), dilemmaId]);
  }
  for (const [creator, dilemmaIds] of byCreator) {
    found.push(
      ...(await searchRoundDilemmas(dilemmaCatalog, dilemmaLanguage, dilemmaIds, {
        status: 'private',
        creator,
      })),
    );
  }
  return found;
}

async function searchRoundDilemmas(
  dilemmaCatalog: DilemmaCatalog,
  dilemmaLanguage: string,
  dilemmaIds: readonly string[],
  from:
    | { readonly status: 'in-catalog' | 'in-exploration' }
    | { readonly status: 'private'; readonly creator: string },
): Promise<LobbyDilemma[]> {
  if (dilemmaIds.length === 0) return [];
  const common = {
    dilemmaIds,
    maximumMinimumAge: 18 as const,
    language: dilemmaLanguage,
    includeCompromising: true,
  };
  const criteria: DilemmaSearch =
    from.status === 'private'
      ? { ...common, status: 'private', creator: from.creator }
      : { ...common, status: from.status };
  // One page with all of them: no more than were asked for.
  const { dilemmas: found } = await dilemmaCatalog.search(criteria, { size: dilemmaIds.length });
  return found.map(({ dilemmaId, type, scale, minimumAge, hasGap, compromising }) => ({
    dilemmaId,
    type,
    scale,
    minimumAge,
    hasGap,
    compromising,
    private: from.status === 'private',
  }));
}
