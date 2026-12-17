import { CONTRACT_VERSION } from '@thelever-app/protocol';
import { afterEach, describe, expect, it } from 'vitest';
import { tokenOf } from '../../support/fake-token-verifier.ts';
import {
  JOIN_AVATAR,
  lobbyOfThree,
  post,
  ROOM_CHOICES,
  startRoomServer,
  TestClient,
} from '../../support/room-server.ts';

/** What the room shows of the choices it was created with. */

let server: Awaited<ReturnType<typeof startRoomServer>> | undefined;

afterEach(async () => {
  await server?.stop();
  server = undefined;
});

/** The room as `identity` sees it, from another socket of theirs, which then closes. */
async function stateSeenBy(url: string, identity: string, roomId: string) {
  const client = await TestClient.open(url);
  client.send({
    type: 'connect',
    contractVersion: CONTRACT_VERSION,
    token: tokenOf(identity),
    roomId,
    language: 'es',
  });
  const state = await client.next('room-state');
  client.socket.close();
  return state;
}

/** Ana, Luis and Marta in the lobby, each one connected from a socket of their own. */
async function connectedLobby() {
  server = await startRoomServer();
  const { roomId, code } = await lobbyOfThree(server.http);
  const ana = await TestClient.connected(server.url, 'ana', roomId, 'room-state');
  const luis = await TestClient.connected(server.url, 'luis', roomId, 'room-state');
  const marta = await TestClient.connected(server.url, 'marta', roomId, 'room-state');
  // Each one learnt of the others connecting; only what comes next matters to the tests.
  for (const client of [ana, luis, marta]) client.received.length = 0;
  return { server, roomId, code, ana, luis, marta };
}

describe('the lobby over the room sockets', () => {
  it('should answer whoever connects to a room with no game with the state of the room', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId, code } = await lobbyOfThree(server.http);

    // Act
    const state = await stateSeenBy(server.url, 'luis', roomId);

    // Assert
    expect(state).toMatchObject({ roomId, code, currentGameId: null });
    expect(state.players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(state.players.find(({ playerId }) => playerId === state.playerId)?.nickname).toBe(
      'Luis',
    );
    expect(state.hostId).toBe(state.players[0]?.playerId);
  });

  it('should give back their place in the lobby to a player who opens the room again, as a reload does', async () => {
    // Arrange
    const { server: started, roomId, ana, luis } = await connectedLobby();
    const before = await stateSeenBy(started.url, 'luis', roomId);
    luis.socket.close();
    await ana.next('connection-changed');

    // Act
    const again = await TestClient.open(started.url);
    again.send({
      type: 'connect',
      contractVersion: CONTRACT_VERSION,
      token: tokenOf('luis'),
      roomId,
      language: 'es',
    });
    const state = await again.next('room-state');
    const backOnline = await ana.next('connection-changed');

    // Assert
    expect(state).toMatchObject({ playerId: before.playerId, currentGameId: null });
    expect(state.players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(backOnline).toMatchObject({ playerId: before.playerId, connected: true });
  });

  it('should show everyone in the lobby who joins, as soon as they join', async () => {
    // Arrange
    const { server: started, roomId, ana } = await connectedLobby();

    // Act
    await post(`${started.http}/rooms/${roomId}/players`, 'pablo', {
      nickname: 'Pablo',
      avatar: JOIN_AVATAR,
    });

    // Assert
    const state = await ana.next('room-state');
    expect(state.players.map(({ nickname }) => nickname)).toEqual([
      'Ana',
      'Luis',
      'Marta',
      'Pablo',
    ]);
  });

  it('should show everyone the settings the host changes', async () => {
    // Arrange
    const { ana, luis } = await connectedLobby();

    // Act
    ana.send({ type: 'change-settings', changes: { variant: 'anonymous' } });

    // Assert
    for (const client of [ana, luis]) {
      const { settings } = await client.next('room-state');
      expect(settings).toMatchObject({ variant: 'anonymous' });
    }
  });

  it('should show everyone the rounds any player changes', async () => {
    // Arrange
    const { ana, luis } = await connectedLobby();

    // Act
    luis.send({
      type: 'change-rounds',
      rounds: [
        {
          origin: 'random',
          categories: ['honesty'],
          content: { age: 'any', compromising: 'any' },
        },
      ],
    });

    // Assert
    for (const client of [ana, luis]) {
      const { rounds } = await client.next('room-state');
      expect(rounds).toEqual([
        {
          roundId: 9,
          origin: 'random',
          categories: ['honesty'],
          withoutNewDilemmas: false,
          content: { age: 'any', compromising: 'any' },
        },
      ]);
    }
  });

  it('should give only the host what each ambience sets, and make the room of the one the host chooses', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId } = await lobbyOfThree(server.http);
    const forLuis = await stateSeenBy(server.url, 'luis', roomId);
    const ana = await TestClient.open(server.url);
    ana.send({
      type: 'connect',
      contractVersion: CONTRACT_VERSION,
      token: tokenOf('ana'),
      roomId,
      language: 'es',
    });
    const forAna = await ana.next('room-state');

    // Act
    ana.send({ type: 'change-settings', changes: { ambience: 'spicy-no-filter' } });

    // Assert
    expect(forLuis.ambiences).toBeNull();
    const { ambience, settings, rounds } = await ana.next('room-state');
    const { rounds: set, ...configuration } = forAna.ambiences!['spicy-no-filter'];
    expect(ambience).toBe('spicy-no-filter');
    expect(settings).toMatchObject({
      ...configuration,
      variant: 'anonymous',
      compromisingDilemmas: true,
    });
    expect(rounds).toEqual(
      set.map((round) => ({ ...round, roundId: expect.any(Number), withoutNewDilemmas: false })),
    );
  });

  it('should take who leaves the lobby out of the room for everyone', async () => {
    // Arrange
    const { ana, luis } = await connectedLobby();

    // Act
    luis.send({ type: 'leave-room' });

    // Assert
    const { players } = await ana.next('room-state');
    expect(players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Marta']);
  });

  it('should answer not-host to a player who is not the host and tries to configure', async () => {
    // Arrange
    const { luis } = await connectedLobby();

    // Act
    luis.send({ type: 'change-settings', changes: { variant: 'anonymous' } });

    // Assert
    expect(await luis.next('error')).toEqual({
      type: 'error',
      command: 'change-settings',
      code: 'not-host',
    });
  });

  it('should show everyone the nickname and the avatar a player takes, even an avatar someone else has', async () => {
    // Arrange
    const { server: started, roomId, ana, luis } = await connectedLobby();
    const before = await stateSeenBy(started.url, 'ana', roomId);
    const anas = before.players.find(({ nickname }) => nickname === 'Ana')!.avatar;

    // Act
    luis.send({ type: 'change-profile', nickname: 'Lucho', ...anas });
    const seen = await ana.next('room-state');

    // Assert
    expect(seen.players.find(({ nickname }) => nickname === 'Lucho')?.avatar).toEqual(anas);
  });

  it('should let a player choose the dilemma of a round that only they see, and only them or the host take it out', async () => {
    // Arrange
    const { ana, luis, marta } = await connectedLobby();
    luis.send({
      type: 'change-rounds',
      rounds: [
        { origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
        { origin: 'specific' },
        { origin: 'new' },
      ],
    });
    const { rounds } = await luis.next('room-state');
    const [, specific, fresh] = rounds.map(({ roundId }) => roundId);
    await ana.next('room-state');

    // Act
    luis.send({ type: 'choose-round-dilemma', roundId: specific!, dilemmaId: 'seed-trolley' });
    await luis.next('room-state');
    luis.send({ type: 'choose-round-dilemma', roundId: fresh!, dilemmaId: 'seed-wallet' });
    const seenByLuis = await luis.next('room-state');
    await ana.next('room-state');
    const seenByAna = await ana.next('room-state');
    marta.send({ type: 'clear-round-dilemma', roundId: specific! });
    const refused = await marta.next('error');
    luis.send({ type: 'clear-round-dilemma', roundId: specific! });
    const takenOut = await ana.next('room-state');
    await luis.next('room-state');
    ana.send({ type: 'clear-round-dilemma', roundId: fresh! });
    const emptied = await luis.next('room-state');

    // Assert
    expect(seenByAna.rounds.slice(1)).toEqual([
      { roundId: specific, origin: 'specific', putBy: 'another', dilemma: null, hasGap: false },
      { roundId: fresh, origin: 'new', putBy: 'another', dilemma: null, hasGap: false },
    ]);
    expect(JSON.stringify(seenByAna.rounds)).not.toContain('seed-');
    expect(JSON.stringify(seenByAna.rounds)).not.toContain(seenByLuis.playerId);
    expect(seenByLuis.rounds[1]).toEqual({
      roundId: specific,
      origin: 'specific',
      putBy: 'you',
      dilemma: { dilemmaId: 'seed-trolley', text: expect.any(String), hasGap: false },
      hasGap: false,
    });
    expect(seenByLuis.rounds[2]).toMatchObject({
      putBy: 'you',
      dilemma: { dilemmaId: 'seed-wallet' },
    });
    expect(refused).toEqual({ type: 'error', command: 'clear-round-dilemma', code: 'not-chooser' });
    expect(takenOut.rounds[1]).toMatchObject({ putBy: null, dilemma: null });
    expect(emptied.rounds[2]).toMatchObject({ putBy: null, dilemma: null });
  });

  it('should refuse a dilemma for a random round, for a round that already has one, or for one that does not exist', async () => {
    // Arrange
    const { luis } = await connectedLobby();
    luis.send({
      type: 'change-rounds',
      rounds: [
        { origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
        { origin: 'specific' },
      ],
    });
    const { rounds } = await luis.next('room-state');
    const [random, specific] = rounds.map(({ roundId }) => roundId);
    luis.send({ type: 'choose-round-dilemma', roundId: specific!, dilemmaId: 'seed-trolley' });
    await luis.next('room-state');

    // Act
    luis.send({ type: 'choose-round-dilemma', roundId: random!, dilemmaId: 'seed-wallet' });
    const randomRound = await luis.next('error');
    luis.send({ type: 'choose-round-dilemma', roundId: specific!, dilemmaId: 'seed-wallet' });
    const taken = await luis.next('error');
    luis.send({ type: 'choose-round-dilemma', roundId: 7, dilemmaId: 'seed-wallet' });
    const missing = await luis.next('error');

    // Assert
    expect(randomRound).toEqual({
      type: 'error',
      command: 'choose-round-dilemma',
      code: 'random-round',
    });
    expect(taken).toEqual({ type: 'error', command: 'choose-round-dilemma', code: 'round-taken' });
    expect(missing).toEqual({
      type: 'error',
      command: 'choose-round-dilemma',
      code: 'round-not-found',
    });
  });

  it('should tell an expelled player and close their socket, and show the others who is left', async () => {
    // Arrange
    const { server: started, roomId, ana, marta } = await connectedLobby();
    const before = await stateSeenBy(started.url, 'ana', roomId);
    const martaId = before.players.find(({ nickname }) => nickname === 'Marta')!.playerId;

    // Act
    ana.send({ type: 'expel-player', playerId: martaId });

    // Assert
    expect(await marta.next('expelled')).toEqual({ type: 'expelled' });
    await marta.closed();
    const left = await ana.next('room-state');
    expect(left.players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis']);
  });

  it('should let the host answer whoever was expelled and asks to come back, and let them in', async () => {
    // Arrange
    const { server: started, roomId, ana, marta } = await connectedLobby();
    const before = await stateSeenBy(started.url, 'ana', roomId);
    const martaId = before.players.find(({ nickname }) => nickname === 'Marta')!.playerId;
    ana.send({ type: 'expel-player', playerId: martaId });
    await marta.closed();
    await ana.next('room-state');
    const comeBack = `${started.http}/rooms/${roomId}/requests-to-come-back`;
    const asMarta = { Authorization: `Bearer ${tokenOf('marta')}` };

    // Act
    const asked = await fetch(comeBack, { method: 'POST', headers: asMarta });
    const seen = await ana.next('room-state');
    ana.send({ type: 'answer-request-to-come-back', playerId: martaId, letIn: true });
    await ana.next('room-state');
    const checked = await fetch(comeBack, { headers: asMarta });

    // Assert
    expect(asked.status).toBe(202);
    expect(seen.requestsToComeBack).toEqual([
      {
        playerId: martaId,
        nickname: 'Marta',
        avatar: before.players.find(({ playerId }) => playerId === martaId)!.avatar,
      },
    ]);
    expect(await checked.json()).toEqual({ status: 'let-in', joinedLate: false });
    const after = await stateSeenBy(started.url, 'marta', roomId);
    expect(after.players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
  });

  it('should tell an expelled player who connects again that they were expelled', async () => {
    // Arrange
    const { server: started, roomId, ana, marta } = await connectedLobby();
    const before = await stateSeenBy(started.url, 'ana', roomId);
    const martaId = before.players.find(({ nickname }) => nickname === 'Marta')!.playerId;
    ana.send({ type: 'expel-player', playerId: martaId });
    await marta.closed();

    // Act
    const again = await TestClient.open(started.url);
    again.send({
      type: 'connect',
      contractVersion: CONTRACT_VERSION,
      token: tokenOf('marta'),
      roomId,
      language: 'es',
    });

    // Assert
    expect(await again.next('error')).toMatchObject({ code: 'player-expelled' });
  });

  it('should start the game for everyone, put together by the server', async () => {
    // Arrange
    const { ana, luis, marta } = await connectedLobby();

    // Act
    ana.send({ type: 'start-game' });

    // Assert
    const states = await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));
    expect(new Set(states.map(({ gameId }) => gameId)).size).toBe(1);
    expect(states[0]!.dilemmas.length).toBeGreaterThan(0);
    // The same dilemmas in the same order for everyone; the options, each in their own order.
    const idsOf = ({ dilemmas }: (typeof states)[number]) =>
      dilemmas.map(({ dilemmaId }) => dilemmaId);
    expect(states.map(idsOf)).toEqual(states.map(() => idsOf(states[0]!)));
  });

  it('should answer not-enough-players to a host alone', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId } = await post(`${server.http}/rooms`, 'ana', {
      nickname: 'Ana',
      ...ROOM_CHOICES,
    });
    const ana = await TestClient.connected(server.url, 'ana', roomId!, 'room-state');

    // Act
    ana.send({ type: 'start-game' });

    // Assert
    expect(await ana.next('error')).toEqual({
      type: 'error',
      command: 'start-game',
      code: 'not-enough-players',
    });
  });

  it('should answer dilemmas-missing to a start in categories with no dilemma for the room', async () => {
    // Arrange: the seed has no dilemma of justice.
    const { ana } = await connectedLobby();
    ana.send({
      type: 'change-rounds',
      rounds: [
        {
          origin: 'random',
          categories: ['justice'],
          content: { age: 'any', compromising: 'any' },
        },
      ],
    });
    await ana.next('room-state');

    // Act
    ana.send({ type: 'start-game' });

    // Assert
    expect(await ana.next('error')).toEqual({
      type: 'error',
      command: 'start-game',
      code: 'dilemmas-missing',
    });
  });

  it('should answer not-connected to a command of the lobby before connecting', async () => {
    // Arrange
    server = await startRoomServer();
    const client = await TestClient.open(server.url);

    // Act
    client.send({ type: 'start-game' });

    // Assert
    expect((await client.next('error')).code).toBe('not-connected');
  });
});
