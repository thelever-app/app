import { describe, expect, it } from 'vitest';
import {
  entriesToUpload,
  forgetHistory,
  historyEntries,
  keepEntries,
  markUploaded,
} from '../../src/history/device-history.ts';
import { aHistoryEntry, memoryStorage } from '../support/history.ts';

const BROKEN = {
  getItem: (): string | null => {
    throw new Error('blocked');
  },
  setItem: (): void => {
    throw new Error('blocked');
  },
  removeItem: (): void => {
    throw new Error('blocked');
  },
};

describe('the history of the device', () => {
  it('should keep each game once, the latest first', () => {
    // Arrange
    const storage = memoryStorage();
    const older = aHistoryEntry({ gameId: 'older', playedAt: '2026-12-01T20:00:00.000Z' });
    const newer = aHistoryEntry({ gameId: 'newer', playedAt: '2026-12-08T20:00:00.000Z' });

    // Act
    keepEntries([older], { uploaded: false }, () => storage);
    keepEntries([newer, older], { uploaded: false }, () => storage);

    // Assert
    expect(historyEntries(() => storage)).toEqual([newer, older]);
  });

  it('should upload only what the account does not have yet', () => {
    // Arrange
    const storage = memoryStorage();
    const kept = aHistoryEntry({ gameId: 'kept' });
    const fromTheAccount = aHistoryEntry({ gameId: 'from-the-account' });
    keepEntries([kept], { uploaded: false }, () => storage);
    keepEntries([fromTheAccount], { uploaded: true }, () => storage);

    // Act
    const before = entriesToUpload(() => storage);
    markUploaded(['kept'], () => storage);
    const after = entriesToUpload(() => storage);

    // Assert
    expect(before).toEqual([kept]);
    expect(after).toEqual([]);
  });

  it('should not upload again a game the account already has, kept again from the device', () => {
    // Arrange
    const storage = memoryStorage();
    const entry = aHistoryEntry();
    keepEntries([entry], { uploaded: true }, () => storage);

    // Act
    keepEntries([entry], { uploaded: false }, () => storage);

    // Assert
    expect(entriesToUpload(() => storage)).toEqual([]);
  });

  it('should forget the whole history', () => {
    // Arrange
    const storage = memoryStorage();
    keepEntries([aHistoryEntry()], { uploaded: false }, () => storage);

    // Act
    forgetHistory(() => storage);

    // Assert
    expect(historyEntries(() => storage)).toEqual([]);
  });

  it('should skip what is not an entry, as an older app may have kept', () => {
    // Arrange
    const storage = memoryStorage();
    storage.setItem(
      'thelever.history',
      JSON.stringify([
        { entry: { gameId: 'broken' }, uploaded: false },
        { entry: aHistoryEntry(), uploaded: false },
      ]),
    );

    // Act & Assert
    expect(historyEntries(() => storage)).toEqual([aHistoryEntry()]);
  });

  it('should keep nothing and have nothing in a browser that keeps nothing', () => {
    // Act
    keepEntries([aHistoryEntry()], { uploaded: false }, () => BROKEN);

    // Assert
    expect(historyEntries(() => BROKEN)).toEqual([]);
  });
  it('should keep the games kept before avatars had a hair and vivid colours, giving each the hair of its face and the vivid colour of its own', () => {
    // Arrange
    const storage = memoryStorage();
    const entry = aHistoryEntry();
    const keptBefore = {
      ...entry,
      ranking: entry.ranking.map(({ avatar: { face, color }, ...row }) => ({
        ...row,
        avatar: { face, color: KEPT_COLOR[color] },
      })),
    };
    storage.setItem('thelever.history', JSON.stringify([{ entry: keptBefore, uploaded: true }]));

    // Act
    const entries = historyEntries(() => storage);

    // Assert
    expect(entries).toEqual([entry]);
  });
});

/** The colour each vivid one took the place of. */
const KEPT_COLOR: Record<string, string> = {
  mustard: 'khaki',
  turquoise: 'teal',
  cinnamon: 'brown',
  lilac: 'slate',
  sky: 'cyan',
  coral: 'rust',
  lime: 'olive',
  pink: 'stone',
};
