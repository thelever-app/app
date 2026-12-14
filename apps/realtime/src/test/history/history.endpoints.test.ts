import { MAXIMUM_HISTORY_UPLOAD } from '@thelever-app/protocol';
import { afterEach, describe, expect, it } from 'vitest';
import { accountTokenOf, tokenOf } from '../support/fake-token-verifier.ts';
import { startRoomServer } from '../support/room-server.ts';

const servers: Awaited<ReturnType<typeof startRoomServer>>[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) await server.stop();
});

async function server() {
  const started = await startRoomServer();
  servers.push(started);
  return started;
}

async function call(http: string, path: string, token: string, body?: object) {
  return fetch(`${http}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body && { body: JSON.stringify(body) }),
  });
}

/** An entry of the history as a device keeps it. */
function entry(gameId: string, playedAt: string) {
  return {
    gameId,
    playedAt,
    variant: 'nominal',
    playerCount: 3,
    playerId: `${gameId}-ana`,
    position: 1,
    ranking: [
      {
        playerId: `${gameId}-ana`,
        nickname: 'Ana',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
        position: 1,
      },
    ],
    dilemmas: [
      {
        dilemmaId: 'dilemma-1',
        version: 1,
        text: '¿Desvías el tranvía?',
        options: [
          { optionId: 'yes', text: 'Sí' },
          { optionId: 'no', text: 'No' },
        ],
        vote: 'yes',
        split: [
          { optionId: 'yes', count: 2 },
          { optionId: 'no', count: 1 },
        ],
      },
    ],
  };
}

describe('the routes of the history', () => {
  it('should keep in the account what the device uploads, once each game, the latest first', async () => {
    // Arrange
    const { http } = await server();
    const older = entry('game-1', '2026-12-01T20:00:00.000Z');
    const newer = entry('game-2', '2026-12-08T20:00:00.000Z');

    // Act
    const uploaded = await call(http, '/history', accountTokenOf('ana'), {
      entries: [older, newer],
    });
    await call(http, '/history', accountTokenOf('ana'), { entries: [older] });
    const response = await call(http, '/history', accountTokenOf('ana'));

    // Assert
    expect(uploaded.status).toBe(204);
    expect(await response.json()).toEqual({ entries: [newer, older] });
  });

  it('should keep a history only for an account', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const uploading = await call(http, '/history', tokenOf('ana'), {
      entries: [entry('game-1', '2026-12-01T20:00:00.000Z')],
    });
    const reading = await call(http, '/history', tokenOf('ana'));

    // Assert
    expect(uploading.status).toBe(403);
    expect(await uploading.json()).toEqual({ code: 'account-required' });
    expect(reading.status).toBe(403);
  });

  it('should refuse more entries than one upload carries, or an entry that is not one', async () => {
    // Arrange
    const { http } = await server();
    const tooMany = Array.from({ length: MAXIMUM_HISTORY_UPLOAD + 1 }, (_, index) =>
      entry(`game-${index}`, '2026-12-01T20:00:00.000Z'),
    );

    // Act
    const many = await call(http, '/history', accountTokenOf('ana'), { entries: tooMany });
    const wrong = await call(http, '/history', accountTokenOf('ana'), {
      entries: [{ ...entry('game-1', 'yesterday') }],
    });

    // Assert
    expect(many.status).toBe(400);
    expect(wrong.status).toBe(400);
  });

  it('should take the most entries one upload carries, however long their texts', async () => {
    // Arrange
    const { http } = await server();
    const long = entry('game', '2026-12-01T20:00:00.000Z');
    const dilemma = { ...long.dilemmas[0]!, text: 'a'.repeat(2000) };
    const entries = Array.from({ length: MAXIMUM_HISTORY_UPLOAD }, (_, index) => ({
      ...long,
      gameId: `game-${index}`,
      dilemmas: Array.from({ length: 12 }, (_, position) => ({
        ...dilemma,
        dilemmaId: `dilemma-${position}`,
      })),
    }));

    // Act
    const response = await call(http, '/history', accountTokenOf('ana'), { entries });

    // Assert
    expect(response.status).toBe(204);
  });

  it('should tell any device which players of its history were forgotten', async () => {
    // Arrange
    const { http } = await server();

    // Act
    const response = await call(http, '/history/forgotten-players', tokenOf('ana'), {
      playerIds: ['player-1', 'player-2'],
    });

    // Assert
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ forgotten: [] });
  });
});
