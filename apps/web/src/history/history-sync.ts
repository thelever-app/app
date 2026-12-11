import { type HistoryEntryDto, MAXIMUM_HISTORY_UPLOAD } from '@thelever-app/protocol';
import { rememberPlayed } from '../game/played-dilemmas.ts';
import type { RoomApi } from '../room/room-api.ts';
import { entriesToUpload, keepEntries, markUploaded } from './device-history.ts';

type DeviceStorage = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** How the history of the device and that of its account keep each other. */
export interface HistorySync {
  /** A game ended: the device keeps it and, with an account, the account too. */
  keep(entry: HistoryEntryDto, account: { readonly signedIn: boolean }): Promise<void>;
  /**
   * With an account: it keeps what the device has and the account lacks, and the device keeps the
   * history of the account, whose dilemmas count as played.
   */
  withAccount(): Promise<void>;
}

export function historySync(
  api: Pick<RoomApi, 'uploadHistory' | 'accountHistory'>,
  storage: DeviceStorage = () => localStorage,
): HistorySync {
  async function upload(): Promise<void> {
    const pending = entriesToUpload(storage);
    for (let start = 0; start < pending.length; start += MAXIMUM_HISTORY_UPLOAD) {
      const part = pending.slice(start, start + MAXIMUM_HISTORY_UPLOAD);
      await api.uploadHistory(part);
      markUploaded(
        part.map(({ gameId }) => gameId),
        storage,
      );
    }
  }

  return {
    keep: async (entry, { signedIn }) => {
      keepEntries([entry], { uploaded: false }, storage);
      // What does not reach the account now goes up the next time the app opens.
      if (signedIn) await upload().catch(() => undefined);
    },
    withAccount: async () => {
      await upload();
      const ofTheAccount = await api.accountHistory();
      keepEntries(ofTheAccount, { uploaded: true }, storage);
      rememberPlayed(
        [...ofTheAccount]
          .reverse()
          .flatMap(({ dilemmas }) => dilemmas.map(({ dilemmaId }) => dilemmaId)),
        storage,
      );
    },
  };
}
