import { type HistoryEntryDto, MAXIMUM_PLAYERS_ASKED } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useRoomApi } from '../room/room-api-context.tsx';

/**
 * Of the players of these games, those whose data were deleted after the device kept them: the
 * history shows them as «Jugador». Without the server, none: the nicknames it kept.
 */
export function useForgottenPlayers(entries: readonly HistoryEntryDto[]): ReadonlySet<string> {
  const api = useRoomApi();
  const [forgotten, setForgotten] = useState<ReadonlySet<string>>(new Set());
  const asked = [
    ...new Set(
      entries.flatMap(({ ranking }) =>
        ranking.flatMap(({ playerId, nickname }) => (nickname === null ? [] : playerId)),
      ),
    ),
  ]
    .slice(0, MAXIMUM_PLAYERS_ASKED)
    .join('\n');

  useEffect(() => {
    if (asked === '') return;
    let active = true;
    api.forgottenPlayers(asked.split('\n')).then(
      (players) => active && setForgotten(new Set(players)),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, asked]);

  return forgotten;
}
