import type { SearchCatalogRequestDto } from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';
import { type AccessCode, deviceAccessCode } from '../../src/identity/access-code.ts';
import { httpRoomApi, RoomApiError } from '../../src/room/room-api.ts';

const REALTIME_URL = 'wss://realtime.example';

/** A fetch that answers every call with that status and body, and remembers what it was asked. */
function answering(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = async (url: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return { fetch: fetch as typeof globalThis.fetch, calls };
}

/** The access code of a device that keeps it only in memory. */
function codeInMemory(): AccessCode {
  const items = new Map<string, string>();
  return deviceAccessCode(() => ({
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  }));
}

function apiWith(
  fetch: typeof globalThis.fetch,
  appCheckToken?: string,
  accessCode: AccessCode = codeInMemory(),
) {
  return httpRoomApi({
    realtimeUrl: REALTIME_URL,
    player: {
      getToken: async () => 'id-token',
      getAppCheckToken: async () => appCheckToken,
    },
    accessCode,
    fetch,
    newTraceparent: () => '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
  });
}

describe('httpRoomApi', () => {
  describe('createRoom', () => {
    it('should create the room on the room server, as the player who signed in', async () => {
      // Arrange
      const { fetch, calls } = answering(201, {
        roomId: 'room-1',
        code: 'K7M2Q',
        playerId: 'player-1',
      });

      // Act
      const created = await apiWith(fetch, 'app-check-token').createRoom({
        nickname: 'Ana',
        ambience: 'classic' as const,
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        dilemmaLanguage: 'es',
      });

      // Assert
      expect(created).toEqual({ roomId: 'room-1', code: 'K7M2Q', playerId: 'player-1' });
      const [call] = calls;
      expect(call?.url).toBe('https://realtime.example/rooms');
      expect(call?.init.method).toBe('POST');
      expect(new Headers(call?.init.headers).get('Authorization')).toBe('Bearer id-token');
      expect(new Headers(call?.init.headers).get('X-Firebase-AppCheck')).toBe('app-check-token');
      expect(JSON.parse(String(call?.init.body))).toEqual({
        nickname: 'Ana',
        ambience: 'classic',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        dilemmaLanguage: 'es',
      });
    });

    it('should send no App Check header where the environment asks for none', async () => {
      // Arrange
      const { fetch, calls } = answering(201, { roomId: 'r', code: 'K7M2Q', playerId: 'p' });

      // Act
      await apiWith(fetch).createRoom({
        nickname: 'Ana',
        ambience: 'classic' as const,
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        dilemmaLanguage: 'es',
      });

      // Assert
      expect(new Headers(calls[0]?.init.headers).has('X-Firebase-AppCheck')).toBe(false);
    });

    it('should turn a refusal of the server into an error with its code', async () => {
      // Arrange
      const { fetch } = answering(400, { code: 'nickname-missing' });

      // Act
      const creating = apiWith(fetch).createRoom({
        nickname: ' ',
        ambience: 'classic',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        dilemmaLanguage: 'es',
      });

      // Assert
      await expect(creating).rejects.toEqual(new RoomApiError('nickname-missing'));
    });
  });

  describe('previewRoom', () => {
    it('should ask for the room of the code, as typed', async () => {
      // Arrange
      const preview = {
        roomId: 'room-1',
        ambience: 'classic' as const,
        hostNickname: 'Ana',
        hostAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const,
        variant: 'nominal',
        adultsOnly: false,
        compromisingDilemmas: false,
        players: [
          { nickname: 'Ana', avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' } },
        ],
        suggestedAvatar: { face: 'face-02', hair: 'hair-02', color: 'turquoise' },
      };
      const { fetch, calls } = answering(200, preview);

      // Act
      const found = await apiWith(fetch).previewRoom('k7m2q');

      // Assert
      expect(found).toEqual(preview);
      expect(calls[0]?.url).toBe('https://realtime.example/rooms/by-code/k7m2q');
      expect(calls[0]?.init.method).toBe('GET');
    });

    it('should fail with room-code-not-found when no room has the code', async () => {
      // Arrange
      const { fetch } = answering(404, { code: 'room-code-not-found' });

      // Act & Assert
      await expect(apiWith(fetch).previewRoom('ZZZZZ')).rejects.toMatchObject({
        code: 'room-code-not-found',
      });
    });
  });

  describe('joinRoom', () => {
    it('should join the room with the nickname and the avatar, and tell whether into a game in progress', async () => {
      // Arrange
      const { fetch, calls } = answering(201, { playerId: 'player-2', joinedLate: true });
      const avatar = { face: 'face-02', hair: 'hair-02', color: 'mustard' } as const;

      // Act
      const joined = await apiWith(fetch).joinRoom('room-1', 'Luis', avatar, ['dilemma-1']);

      // Assert
      expect(joined).toEqual({ playerId: 'player-2', joinedLate: true });
      expect(calls[0]?.url).toBe('https://realtime.example/rooms/room-1/players');
      expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
        nickname: 'Luis',
        avatar,
        playedDilemmaIds: ['dilemma-1'],
      });
    });
  });

  describe('searchDilemmas', () => {
    it('should ask for the dilemmas of the category with what the player typed', async () => {
      // Arrange
      const { fetch, calls } = answering(200, { dilemmas: [] });

      // Act
      await apiWith(fetch).searchDilemmas('room-1', { category: 'honesty', q: 'tranvía rojo' });

      // Assert
      expect(calls[0]?.url).toBe(
        'https://realtime.example/rooms/room-1/dilemmas?category=honesty&q=tranv%C3%ADa+rojo',
      );
    });

    it('should ask for the page after the one before, and give where the next one starts', async () => {
      // Arrange
      const { fetch, calls } = answering(200, { dilemmas: [], next: 'TestNext' });

      // Act
      const page = await apiWith(fetch).searchDilemmas('room-1', { after: 'TestAfter' });

      // Assert
      expect(calls[0]?.url).toBe('https://realtime.example/rooms/room-1/dilemmas?after=TestAfter');
      expect(page).toEqual({ dilemmas: [], next: 'TestNext' });
    });
  });

  describe('the access code', () => {
    it('should send no access code until the player writes one', async () => {
      // Arrange
      const { fetch, calls } = answering(200, { dilemmas: [] });

      // Act
      await apiWith(fetch).searchDilemmas('room-1', {});

      // Assert
      expect(new Headers(calls[0]?.init.headers).has('X-Access-Code')).toBe(false);
    });

    it('should send the code the player wrote with every call, encoded for a header', async () => {
      // Arrange
      const { fetch, calls } = answering(200, { dilemmas: [] });
      const api = apiWith(fetch);

      // Act
      api.enterAccessCode(' palanca ñ ');
      await api.searchDilemmas('room-1', {});
      await api.searchDilemmas('room-1', {});

      // Assert
      expect(calls.map(({ init }) => new Headers(init.headers).get('X-Access-Code'))).toEqual([
        'palanca%20%C3%B1',
        'palanca%20%C3%B1',
      ]);
    });

    it('should forget a code the server turns down, so the device asks for it again', async () => {
      // Arrange
      const { fetch } = answering(403, { code: 'invalid-access-code' });
      const accessCode = codeInMemory();
      const api = apiWith(fetch, undefined, accessCode);
      api.enterAccessCode('old-code');

      // Act
      const previewing = api.previewRoom('K7M2Q');

      // Assert
      await expect(previewing).rejects.toEqual(new RoomApiError('invalid-access-code'));
      expect(accessCode.current()).toBeUndefined();
    });

    it('should keep a code the player wrote while a call with the old one was on its way', async () => {
      // Arrange
      let answer: (response: Response) => void = () => undefined;
      const fetch = (() =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        })) as typeof globalThis.fetch;
      const accessCode = codeInMemory();
      const api = apiWith(fetch, undefined, accessCode);
      api.enterAccessCode('old-code');
      const previewing = api.previewRoom('K7M2Q').catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 0));

      // Act
      api.enterAccessCode('new-code');
      answer(Response.json({ code: 'invalid-access-code' }, { status: 403 }));
      await previewing;

      // Assert
      expect(accessCode.current()).toBe('new-code');
    });

    it('should keep the code when the server turns the call down for another reason', async () => {
      // Arrange
      const { fetch } = answering(404, { code: 'room-code-not-found' });
      const accessCode = codeInMemory();
      const api = apiWith(fetch, undefined, accessCode);
      api.enterAccessCode('palanca');

      // Act
      await api.previewRoom('ZZZZZ').catch(() => undefined);

      // Assert
      expect(accessCode.current()).toBe('palanca');
    });
  });

  describe('voteAlone', () => {
    it('should vote the option of the dilemma alone, as the player who signed in', async () => {
      // Arrange: the server answers with no body.
      const calls: { url: string; init: RequestInit }[] = [];
      const fetch = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
        calls.push({ url: String(url), init });
        return new Response(null, { status: 204 });
      }) as typeof globalThis.fetch;

      // Act
      await apiWith(fetch).voteAlone('TestPublicId', 'TestOption');

      // Assert
      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toBe('https://realtime.example/dilemmas/TestPublicId/vote');
      expect(calls[0]!.init.method).toBe('POST');
      expect(calls[0]!.init.body).toBe(JSON.stringify({ optionId: 'TestOption' }));
    });

    it('should fail with already-voted when the server already counted a vote of the player', async () => {
      // Arrange
      const { fetch } = answering(409, { code: 'already-voted' });

      // Act & Assert
      await expect(apiWith(fetch).voteAlone('TestPublicId', 'TestOption')).rejects.toMatchObject({
        code: 'already-voted',
      });
    });
  });

  describe('worldResult', () => {
    it('should ask for the world result with the vote and the prediction the device keeps', async () => {
      // Arrange
      const result = { shown: false, answers: 12, needed: 20 };
      const { fetch, calls } = answering(200, result);

      // Act
      const answer = await apiWith(fetch).worldResult('TestPublicId', 'TestOption', [
        { optionId: 'TestOption', share: 70 },
        { optionId: 'TestOther', share: 30 },
      ]);

      // Assert
      expect(answer).toEqual(result);
      expect(calls[0]!.url).toBe(
        'https://realtime.example/dilemmas/TestPublicId/world-result?option=TestOption&prediction=TestOption%3A70%2CTestOther%3A30',
      );
    });
  });

  describe('catalog', () => {
    it('should ask for the size of the catalog in a language', async () => {
      // Arrange
      const page = { dilemmas: [], total: 312, categories: 7 };
      const { fetch, calls } = answering(200, page);

      // Act
      const answer = await apiWith(fetch).exploreCatalog('es');

      // Assert
      expect(answer).toEqual(page);
      expect(calls[0]!.url).toBe('https://realtime.example/catalog?language=es');
    });

    it('should search the catalog with its filters in the body, never in the address', async () => {
      // Arrange
      const page = { dilemmas: [], total: 0, categories: 0 };
      const { fetch, calls } = answering(200, page);
      const search: SearchCatalogRequestDto = {
        language: 'es',
        order: 'newest',
        q: 'tranvía',
        categories: ['honesty', 'loyalty'],
        content: { age: 'adults-only', compromising: 'any' },
        playedDilemmaIds: ['TestPlayed'],
        after: 'TestCursor',
      };

      // Act
      const answer = await apiWith(fetch).searchCatalog(search);

      // Assert
      expect(answer).toEqual(page);
      expect(calls[0]!.url).toBe('https://realtime.example/catalog/search');
      expect(calls[0]!.init.method).toBe('POST');
      expect(JSON.parse(String(calls[0]!.init.body))).toEqual(search);
    });

    it('should like a dilemma of the catalog, and report it', async () => {
      // Arrange
      const calls: { url: string; init: RequestInit }[] = [];
      const fetch = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
        calls.push({ url: String(url), init });
        return new Response(null, { status: 204 });
      }) as typeof globalThis.fetch;
      const api = apiWith(fetch);

      // Act
      await api.likeFromCatalog('TestDilemmaId', true);
      await api.reportFromCatalog('TestDilemmaId', { reason: 'offensive', language: 'es' });

      // Assert
      expect(calls.map(({ url, init }) => [init.method, url, init.body])).toEqual([
        [
          'PUT',
          'https://realtime.example/catalog/TestDilemmaId/like',
          JSON.stringify({ liked: true }),
        ],
        [
          'POST',
          'https://realtime.example/catalog/TestDilemmaId/reports',
          JSON.stringify({ reason: 'offensive', language: 'es' }),
        ],
      ]);
    });

    it('should vote alone from the catalog and ask for its world result as such', async () => {
      // Arrange
      const calls: string[] = [];
      const fetch = (async (url: RequestInfo | URL) => {
        calls.push(String(url));
        return String(url).includes('world-result')
          ? new Response(JSON.stringify({ shown: false, answers: 1, needed: 20 }), { status: 200 })
          : new Response(null, { status: 204 });
      }) as typeof globalThis.fetch;
      const api = apiWith(fetch);

      // Act
      await api.voteAlone('TestPublicId', 'TestOption', true);
      await api.worldResult('TestPublicId', 'TestOption', [], true);

      // Assert
      expect(calls[0]).toBe('https://realtime.example/dilemmas/TestPublicId/vote?for=catalog');
      expect(calls[1]).toContain('for=catalog');
    });
  });

  it('should fail with no code when the server answers something outside the contract', async () => {
    // Arrange
    const { fetch } = answering(500, 'Internal Server Error');

    // Act & Assert
    await expect(apiWith(fetch).previewRoom('K7M2Q')).rejects.toEqual(new RoomApiError(undefined));
  });
});
