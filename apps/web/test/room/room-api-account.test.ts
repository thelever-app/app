import { describe, expect, it } from 'vitest';
import { deviceAccessCode } from '../../src/identity/access-code.ts';
import { httpRoomApi } from '../../src/room/room-api.ts';
import { aHistoryEntry } from '../support/history.ts';

function apiAnswering(status: number, body?: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  }) as typeof globalThis.fetch;
  const items = new Map<string, string>();
  const api = httpRoomApi({
    realtimeUrl: 'wss://realtime.example',
    player: { getToken: async () => 'id-token', getAppCheckToken: async () => undefined },
    accessCode: deviceAccessCode(() => ({
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => void items.set(key, value),
      removeItem: (key) => void items.delete(key),
    })),
    fetch,
    newTraceparent: () => '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
  });
  return { api, calls };
}

const bodyOf = (init: RequestInit) => JSON.parse(String(init.body)) as unknown;

describe('httpRoomApi, the account', () => {
  it('should pass the device to the account with the token the device had', async () => {
    // Arrange
    const { api, calls } = apiAnswering(204);

    // Act
    await api.mergeDevice('device-token');

    // Assert
    expect(calls[0]?.url).toBe('https://realtime.example/account/merge');
    expect(bodyOf(calls[0]!.init)).toEqual({ deviceToken: 'device-token' });
  });

  it('should tell the server the device signed out, with the token of the account', async () => {
    // Arrange
    const { api, calls } = apiAnswering(204);

    // Act
    await api.signOutOf('account-token');

    // Assert
    expect(calls[0]?.url).toBe('https://realtime.example/account/sign-out');
    expect(bodyOf(calls[0]!.init)).toEqual({ accountToken: 'account-token' });
  });

  it('should upload the history and read the one of the account', async () => {
    // Arrange
    const entry = aHistoryEntry();
    const uploading = apiAnswering(204);
    const reading = apiAnswering(200, { entries: [entry] });

    // Act
    await uploading.api.uploadHistory([entry]);
    const read = await reading.api.accountHistory();

    // Assert
    expect(uploading.calls[0]?.url).toBe('https://realtime.example/history');
    expect(bodyOf(uploading.calls[0]!.init)).toEqual({ entries: [entry] });
    expect(read).toEqual([entry]);
  });

  it('should ask which players of the history were forgotten', async () => {
    // Arrange
    const { api, calls } = apiAnswering(200, { forgotten: ['test-player-luis'] });

    // Act
    const forgotten = await api.forgottenPlayers(['test-player-ana', 'test-player-luis']);

    // Assert
    expect(calls[0]?.url).toBe('https://realtime.example/history/forgotten-players');
    expect(forgotten).toEqual(['test-player-luis']);
  });
});
