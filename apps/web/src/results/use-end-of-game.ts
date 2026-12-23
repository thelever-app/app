import { GAP_MARKER, type HistoryEntryDto } from '@thelever-app/protocol';
import { useEffect, useRef } from 'react';
import { useAccount } from '../account/account-context.tsx';
import { inRoom, type PlayState } from '../game/play-state.ts';
import { playedIn, rememberPlayed } from '../game/played-dilemmas.ts';
import { rememberFinishedGame } from '../install/install-offer-state.ts';
import type { PlayedDilemma } from './send-dilemma-sheet.tsx';

type Player = PlayState['players'][number];

/** What the end of a game shows of it, in a room or in a sent game. */
export interface EndOfGame {
  /** The place of the player in the ranking; none for who joined late or did not play it. */
  readonly mine: NonNullable<PlayState['ranking']>[number] | undefined;
  /** Who knows the player best, all of them on a tie. */
  readonly knowers: readonly Player[];
  /** Whether the player played it: who came once it had ended did not. */
  readonly inGame: boolean;
  /** Whether the player played any of its dilemmas. */
  readonly hasPlayed: boolean;
  /** The dilemmas the player played that can be sent to another group. */
  readonly dilemmasToSend: readonly PlayedDilemma[];
  /** The game as the history keeps it; none in a sent game. */
  readonly entry: HistoryEntryDto | null;
}

/** The device remembers that it finished a game now. */
function finishedJustNow(): void {
  rememberFinishedGame(Date.now());
}

/**
 * The end of a game, for the screen that shows it. Nothing is played any more, and the device keeps
 * the dilemmas the player played, so the next games put first what nobody played, and the game goes
 * to the history of the player.
 */
export function useEndOfGame(game: PlayState): EndOfGame {
  const room = inRoom(game) ? game : undefined;
  // Once per game: a new state of the same game, as someone leaves, keeps the same dilemmas. Who
  // came once it had ended played none of them.
  const gameId = room?.gameId ?? 'sent-game';
  const inGame = room?.inGame ?? true;
  const playedIds = inGame ? playedIn(game) : [];
  const played = playedIds.join();
  useEffect(() => {
    if (played === '') return;
    rememberPlayed(played.split(','));
    // A closed offer to install the app comes back after a finished game.
    finishedJustNow();
  }, [gameId, played]);

  // The game as it ended goes to the history, once: the device keeps it whatever comes after.
  const { keep } = useAccount();
  const entry = room?.history ?? null;
  const kept = useRef<string>(undefined);
  useEffect(() => {
    if (!entry || kept.current === entry.gameId) return;
    kept.current = entry.gameId;
    keep(entry);
  }, [entry, keep]);

  return {
    mine: game.ranking?.find(({ playerId }) => playerId === game.playerId),
    knowers: (game.results?.knownBestBy?.playerIds ?? []).flatMap((playerId) =>
      game.players.filter((player) => player.playerId === playerId),
    ),
    inGame,
    hasPlayed: played !== '',
    // A dilemma about someone of the group is left out: a small group it is sent to would not play
    // it. A private one too: only the catalog is sent to a group.
    dilemmasToSend: game.dilemmas.filter(
      ({ dilemmaId, text, options, private: isPrivate }) =>
        playedIds.includes(dilemmaId) &&
        !isPrivate &&
        ![text, ...options.map((option) => option.text)].some((written) =>
          written.includes(GAP_MARKER),
        ),
    ),
    entry,
  };
}
