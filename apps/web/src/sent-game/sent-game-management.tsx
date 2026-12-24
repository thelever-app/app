import type { SentGameDto } from '@thelever-app/protocol';
import { useState } from 'react';
import { useRoomApi } from '../room/room-api-context.tsx';
import { RoomApiError } from '../room/room-api.ts';
import {
  CloseNowDialog,
  DeleteGameDialog,
  isLastMissing,
  ManageSheet,
  StopWaitingDialog,
} from './manage-sheet.tsx';

/** What the sender is about to confirm from «Gestionar la partida». */
type Confirming =
  | { readonly kind: 'stop-waiting'; readonly member: SentGameDto['members'][number] }
  | { readonly kind: 'delete' }
  | { readonly kind: 'close-now' };

interface SentGameManagementProps {
  readonly game: SentGameDto;
  /** Asks for the game again, as each change leaves it: how it is now, if it could be asked for. */
  readonly onRefresh: () => Promise<SentGameDto | undefined>;
  /** The game closed with what the sender did: its result is out. */
  readonly onClosed: () => void;
  readonly onDeleted: () => void;
  /** The server did not take it. */
  readonly onFailed: () => void;
  readonly onClose: () => void;
}

/**
 * «Gestionar la partida» and what the sender does from it, the same wherever it opens. Stopping
 * waiting for someone, and waiting for them again, happen at once and leave the sheet open; what
 * ends the game for everyone is confirmed first, also when the server says it would, as the others
 * may have finished since the sheet opened.
 */
export function SentGameManagement({
  game,
  onRefresh,
  onClosed,
  onDeleted,
  onFailed,
  onClose,
}: SentGameManagementProps) {
  const api = useRoomApi();
  const [confirming, setConfirming] = useState<Confirming>();
  const [busy, setBusy] = useState(false);
  const { sentGameId } = game;

  /** Closes the sheet, as what went wrong is told on the screen behind it. */
  const fail = () => {
    onClose();
    onFailed();
  };
  const change = async (
    asked: () => Promise<void>,
    onRefused: (failure: unknown) => void = fail,
  ) => {
    setBusy(true);
    await asked().catch(onRefused);
    const after = await onRefresh();
    setBusy(false);
    if (after?.closed) {
      onClose();
      onClosed();
    }
  };
  const stopWaiting = (member: SentGameDto['members'][number]) =>
    change(
      () => api.stopWaiting(sentGameId, member.memberId, false),
      (failure) => {
        if (failure instanceof RoomApiError && failure.code === 'closes-the-game') {
          setConfirming({ kind: 'stop-waiting', member });
        } else fail();
      },
    );
  const confirmed = (asked: () => Promise<void>) => {
    onClose();
    void change(asked);
  };

  switch (confirming?.kind) {
    case 'stop-waiting': {
      const { member } = confirming;
      return (
        <StopWaitingDialog
          member={member}
          onConfirm={() => confirmed(() => api.stopWaiting(sentGameId, member.memberId, true))}
          onClose={onClose}
        />
      );
    }
    case 'close-now':
      return (
        <CloseNowDialog
          game={game}
          onConfirm={() => confirmed(() => api.closeNow(sentGameId))}
          onClose={onClose}
        />
      );
    case 'delete':
      return (
        <DeleteGameDialog
          onConfirm={() => {
            onClose();
            void api.deleteSentGame(sentGameId).then(onDeleted, () => {
              onFailed();
              return onRefresh();
            });
          }}
          onClose={onClose}
        />
      );
    case undefined:
      return (
        <ManageSheet
          game={game}
          busy={busy}
          onStopWaiting={(member) => {
            if (isLastMissing(game, member)) setConfirming({ kind: 'stop-waiting', member });
            else void stopWaiting(member);
          }}
          onWaitAgain={(member) => void change(() => api.waitAgain(sentGameId, member.memberId))}
          onDelete={() => setConfirming({ kind: 'delete' })}
          onCloseNow={() => setConfirming({ kind: 'close-now' })}
          onClose={onClose}
        />
      );
  }
}
