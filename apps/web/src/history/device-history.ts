import { HistoryEntryDto } from '@thelever-app/protocol';

/** Where the device keeps the games of its history, and whether its account has each. */
const KEY = 'thelever.history';

/** The storage of the device, read when it is needed: a browser that blocks it throws on reading it. */
type DeviceStorage = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const deviceStorage: DeviceStorage = () => localStorage;

interface Kept {
  readonly entry: HistoryEntryDto;
  /** Whether the account of the device has it: uploaded, or read from it. */
  readonly uploaded: boolean;
}

function keptIn(storage: DeviceStorage): Kept[] {
  try {
    const kept: unknown = JSON.parse(storage().getItem(KEY) ?? '[]');
    if (!Array.isArray(kept)) return [];
    return kept.flatMap((item: unknown) => {
      const { entry, uploaded } = (item ?? {}) as { entry?: unknown; uploaded?: unknown };
      const parsed = HistoryEntryDto.safeParse(entry);
      return parsed.success ? [{ entry: parsed.data, uploaded: uploaded === true }] : [];
    });
  } catch {
    return [];
  }
}

function keep(kept: readonly Kept[], storage: DeviceStorage): void {
  const latestFirst = [...kept].sort((a, b) => b.entry.playedAt.localeCompare(a.entry.playedAt));
  try {
    storage().setItem(KEY, JSON.stringify(latestFirst));
  } catch {
    // Private mode, blocked or full storage: the history of this device stays as it was.
  }
}

/** The games of the history of this device, the latest first. */
export function historyEntries(storage: DeviceStorage = deviceStorage): HistoryEntryDto[] {
  return keptIn(storage).map(({ entry }) => entry);
}

/**
 * Keeps the games, each once: a game the device has keeps what it had, and stays uploaded if its
 * account had it.
 */
export function keepEntries(
  entries: readonly HistoryEntryDto[],
  { uploaded }: { readonly uploaded: boolean },
  storage: DeviceStorage = deviceStorage,
): void {
  const kept = new Map(keptIn(storage).map((item) => [item.entry.gameId, item]));
  for (const entry of entries) {
    const before = kept.get(entry.gameId);
    kept.set(entry.gameId, {
      entry: before?.entry ?? entry,
      uploaded: uploaded || !!before?.uploaded,
    });
  }
  keep([...kept.values()], storage);
}

/** The games the account of the device does not have yet. */
export function entriesToUpload(storage: DeviceStorage = deviceStorage): HistoryEntryDto[] {
  return keptIn(storage).flatMap(({ entry, uploaded }) => (uploaded ? [] : [entry]));
}

/** The account has these games now. */
export function markUploaded(
  gameIds: readonly string[],
  storage: DeviceStorage = deviceStorage,
): void {
  const uploaded = new Set(gameIds);
  keep(
    keptIn(storage).map((item) =>
      uploaded.has(item.entry.gameId) ? { ...item, uploaded: true } : item,
    ),
    storage,
  );
}

/** The device forgets its history: it signed out of the account the history is of. */
export function forgetHistory(storage: DeviceStorage = deviceStorage): void {
  try {
    storage().removeItem(KEY);
  } catch {
    // A device that keeps nothing has nothing to forget.
  }
}
