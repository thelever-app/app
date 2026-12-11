import { MAXIMUM_HISTORY_UPLOAD } from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import { entriesToUpload, historyEntries, keepEntries } from '../../src/history/device-history.ts';
import { historySync } from '../../src/history/history-sync.ts';
import { playedDilemmas } from '../../src/game/played-dilemmas.ts';
import { aHistoryEntry, memoryStorage } from '../support/history.ts';

function setUp() {
  const storage = memoryStorage();
  const api = {
    uploadHistory: vi.fn(async () => {}),
    accountHistory: vi.fn(async () => [] as ReturnType<typeof aHistoryEntry>[]),
  };
  return { storage, api, sync: historySync(api, () => storage) };
}

describe('historySync', () => {
  it('should keep the game that ended on the device and, with an account, upload what it lacks', async () => {
    // Arrange
    const { storage, api, sync } = setUp();
    const withoutAccount = aHistoryEntry({ gameId: 'without' });
    const withAccount = aHistoryEntry({ gameId: 'with' });

    // Act
    await sync.keep(withoutAccount, { signedIn: false });
    await sync.keep(withAccount, { signedIn: true });

    // Assert
    expect(
      historyEntries(() => storage)
        .map(({ gameId }) => gameId)
        .sort(),
    ).toEqual(['with', 'without']);
    expect(api.uploadHistory).toHaveBeenCalledOnce();
    expect(api.uploadHistory).toHaveBeenCalledWith(
      expect.arrayContaining([withAccount, withoutAccount]),
    );
    expect(entriesToUpload(() => storage)).toEqual([]);
  });

  it('should keep the game when the upload fails, to upload it the next time', async () => {
    // Arrange
    const { storage, api, sync } = setUp();
    api.uploadHistory.mockRejectedValueOnce(new Error('offline'));
    const entry = aHistoryEntry();

    // Act
    await sync.keep(entry, { signedIn: true });

    // Assert
    expect(entriesToUpload(() => storage)).toEqual([entry]);
  });

  it('should upload what the account lacks in parts, and keep the history of the account', async () => {
    // Arrange
    const { storage, api, sync } = setUp();
    const onTheDevice = Array.from({ length: MAXIMUM_HISTORY_UPLOAD + 1 }, (_, index) =>
      aHistoryEntry({ gameId: `device-${index}` }),
    );
    keepEntries(onTheDevice, { uploaded: false }, () => storage);
    const ofTheAccount = aHistoryEntry({
      gameId: 'account',
      dilemmas: [{ ...aHistoryEntry().dilemmas[0]!, dilemmaId: 'test-dilemma-of-the-account' }],
    });
    api.accountHistory.mockResolvedValueOnce([ofTheAccount]);

    // Act
    await sync.withAccount();

    // Assert
    expect(api.uploadHistory).toHaveBeenCalledTimes(2);
    expect(entriesToUpload(() => storage)).toEqual([]);
    expect(historyEntries(() => storage)).toHaveLength(MAXIMUM_HISTORY_UPLOAD + 2);
    expect(playedDilemmas(() => storage)).toContain('test-dilemma-of-the-account');
  });
});
