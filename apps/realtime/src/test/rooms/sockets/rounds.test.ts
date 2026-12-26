import { SEED_DILEMMAS } from '@thelever-app/dilemmas/seed';
import { afterEach, describe, expect, it } from 'vitest';
import { CONTRACT_VERSION } from '@thelever-app/protocol';
import {
  gameInDecisionPhase,
  JOIN_AVATAR,
  lobbyOfThree,
  post,
  putInRounds,
  startRoomServer,
  TestClient,
} from '../../support/room-server.ts';
import { tokenOf } from '../../support/fake-token-verifier.ts';

/** Ana hosts Luis and Marta in a nominal game of the seed dilemmas, and all three are connected. */
async function nominalGame(server: Awaited<ReturnType<typeof startRoomServer>>) {
  const { roomId } = await lobbyOfThree(server.http);
  const ana = await TestClient.connected(server.url, 'ana', roomId, 'room-state');
  await putInRounds(
    ana,
    SEED_DILEMMAS.map(({ id }) => id),
  );
  const luis = await TestClient.connected(server.url, 'luis', roomId, 'room-state');
  const marta = await TestClient.connected(server.url, 'marta', roomId, 'room-state');
  ana.send({ type: 'start-game' });
  const states = await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));
  return { roomId, ana, luis, marta, states };
}

/** The next game state of the client that shows what the test waits for, skipping those before. */
async function stateWhere(
  client: TestClient,
  shows: (state: Awaited<ReturnType<TestClient['next']>> & { type: 'game-state' }) => boolean,
) {
  for (;;) {
    const state = await client.next('game-state');
    if (shows(state)) return state;
  }
}

/** Ana hosts Luis and Marta in an anonymous game of one seed dilemma, and all three are connected. */
async function anonymousGame(server: Awaited<ReturnType<typeof startRoomServer>>) {
  const { roomId } = await lobbyOfThree(server.http);
  const ana = await TestClient.connected(server.url, 'ana', roomId, 'room-state');
  ana.send({ type: 'change-settings', changes: { variant: 'anonymous' } });
  await ana.next('room-state');
  await putInRounds(ana, [SEED_DILEMMAS[0]!.id]);
  const luis = await TestClient.connected(server.url, 'luis', roomId, 'room-state');
  const marta = await TestClient.connected(server.url, 'marta', roomId, 'room-state');
  ana.send({ type: 'start-game' });
  const states = await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));
  return { roomId, ana, luis, marta, states };
}

describe('the rounds over the room sockets', () => {
  let server: Awaited<ReturnType<typeof startRoomServer>> | undefined;

  afterEach(async () => {
    await server?.stop();
    server = undefined;
  });

  it('should send each player the first round, its time, the time of the server and who they predict', async () => {
    // Arrange
    server = await startRoomServer();

    // Act
    const { states } = await nominalGame(server);

    // Assert
    for (const state of states) {
      expect(state.round).toMatchObject({ position: 0, phase: 'decision', revealedBy: null });
      const left = Date.parse(state.round.endsAt) - Date.parse(state.serverTime);
      expect(left).toBeGreaterThan(115_000);
      expect(left).toBeLessThanOrEqual(120_000);
      expect(state.reveal).toBeNull();
      expect(state.playersToPredict).toHaveLength(2);
      expect(state.playersToPredict).not.toContain(state.playerId);
    }
  });

  it('should take whoever joins once the game started into its round, and show them to the others', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId, ana, states } = await nominalGame(server);

    // Act
    const joined = await post(`${server.http}/rooms/${roomId}/players`, 'pedro', {
      nickname: 'Pedro',
      avatar: JOIN_AVATAR,
    });
    const pedro = await TestClient.open(server.url);
    pedro.send({
      type: 'connect',
      contractVersion: CONTRACT_VERSION,
      token: tokenOf('pedro'),
      roomId,
      language: 'es',
    });
    const own = await pedro.next('game-state');

    // Assert
    expect(joined.joinedLate).toBe(true);
    expect(own.round).toMatchObject({ position: 0, phase: 'decision' });
    expect(own.playersToPredict).toEqual([]);
    expect(own.code).toHaveLength(5);
    const toAna = await ana.next('game-state');
    expect(toAna.players.map(({ nickname }) => nickname)).toContain('Pedro');
    expect(toAna.playersToPredict).toEqual(states[0]!.playersToPredict);
  });

  it('should tell the others who answered only once every prediction is made', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, states } = await nominalGame(server);
    const [first] = states[1]!.dilemmas;
    const vote = first!.options[0]!.optionId;

    // Act
    const [someone, ...rest] = states[1]!.playersToPredict;
    luis.send({
      type: 'answer-dilemma',
      dilemmaId: first!.dilemmaId,
      vote,
      votePredictions: [{ playerId: someone!, vote }],
    });
    const draft = await luis.next('game-state');
    luis.send({
      type: 'answer-dilemma',
      dilemmaId: first!.dilemmaId,
      vote,
      votePredictions: [someone!, ...rest].map((playerId) => ({ playerId, vote })),
    });
    await luis.next('game-state');

    // Assert
    expect(draft.answers).toEqual([
      {
        dilemmaId: first!.dilemmaId,
        vote,
        votePredictions: [{ playerId: someone, vote }],
        distributionPrediction: null,
        ready: false,
      },
    ]);
    expect(await ana.next('player-answered')).toMatchObject({ playerId: states[1]!.playerId });
  });

  it('should let any player reveal the dilemma early, and tell everyone what it shows and who did', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, states } = await nominalGame(server);

    // Act
    luis.send({ type: 'reveal-early' });

    // Assert
    const seen = await ana.next('game-state');
    expect(seen.round).toMatchObject({
      phase: 'reveal',
      revealedBy: 'early',
      revealedEarlyBy: states[1]!.playerId,
    });
    expect(seen.reveal).toMatchObject({ position: 0, didNotVoteCount: 3 });
    expect((await luis.next('game-state')).round.phase).toBe('reveal');
  });

  it('should take everyone to the lobby of a new game when the host restarts the game', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId, ana, luis } = await nominalGame(server);

    // Act
    ana.send({ type: 'restart-game' });

    // Assert: the lobby is what the state of the room shows.
    expect((await luis.next('room-state')).roomId).toBe(roomId);
  });

  it('should turn down a restart by anyone but the host', async () => {
    // Arrange
    server = await startRoomServer();
    const { luis } = await nominalGame(server);

    // Act
    luis.send({ type: 'restart-game' });

    // Assert
    expect(await luis.next('error')).toEqual({
      type: 'error',
      command: 'restart-game',
      code: 'not-host',
    });
  });

  it('should tell everyone who is ready, and take everyone to the next round once all are', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, marta, states } = await nominalGame(server);
    ana.send({ type: 'reveal-early' });
    await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));

    // Act
    marta.send({ type: 'ready-to-move-on', fromPosition: 0 });
    const waiting = await luis.next('game-state');
    ana.send({ type: 'ready-to-move-on', fromPosition: 0 });
    luis.send({ type: 'ready-to-move-on', fromPosition: 0 });
    const moved = await stateWhere(luis, (state) => state.round.position === 1);

    // Assert
    expect(waiting.readyToMoveOn).toEqual([states[2]!.playerId]);
    expect(moved.round).toMatchObject({ position: 1, phase: 'decision', movedOnBy: null });
    expect(moved.readyToMoveOn).toEqual([]);
    expect(moved.reveal).toBeNull();
  });

  it('should count an anonymous answer once Ready comes, and score its distribution prediction in private', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, marta, states } = await anonymousGame(server);
    const { dilemmaId, options } = states[0]!.dilemmas[0]!;
    const [first, second] = options.map(({ optionId }) => optionId) as [string, string];
    const shares = (share: number) => [
      { optionId: first, share },
      { optionId: second, share: 100 - share },
      ...options.slice(2).map(({ optionId }) => ({ optionId, share: 0 })),
    ];

    // Act
    luis.send({ type: 'answer-dilemma', dilemmaId, vote: first });
    const voted = await luis.next('game-state');
    for (const [client, share] of [
      [ana, 100],
      [luis, 55],
      [marta, 100],
    ] as const) {
      client.send({
        type: 'answer-dilemma',
        dilemmaId,
        vote: first,
        distributionPrediction: shares(share),
        ready: true,
      });
    }

    // Assert
    expect(voted.answeredCount).toBe(0);
    expect(voted.answers[0]?.ready).toBe(false);
    expect(voted.answers[0]?.distributionPrediction).toHaveLength(options.length);
    const revealed = await stateWhere(luis, (state) => state.round.phase === 'reveal');
    expect(revealed.reveal?.yourPoints).toBe(55);
    expect(revealed.reveal?.yourDistributionPrediction?.[0]).toEqual({
      optionId: first,
      share: 55,
    });
  });

  it('should let any player take everyone from the last round of an anonymous game to the ranking, and then to its end', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, marta, states } = await anonymousGame(server);
    luis.send({ type: 'reveal-early' });
    await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));

    // Act
    luis.send({ type: 'move-on', fromPosition: 0 });
    const results = await ana.next('game-state');
    luis.send({ type: 'move-on', fromPosition: 1 });
    const ended = await stateWhere(marta, (state) => state.stage.kind === 'ended');

    // Assert
    expect(results.stage).toEqual({ kind: 'results', movedOnBy: states[1]!.playerId, step: 0 });
    expect(results.ranking?.map(({ playerId }) => playerId).sort()).toEqual(
      states.map(({ playerId }) => playerId).sort(),
    );
    expect(ended.stage).toEqual({ kind: 'ended', movedOnBy: states[1]!.playerId, step: null });
  });

  it('should send the group one game for tomorrow, whoever asks for it, and show it to everyone', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId, ana, luis, marta } = await anonymousGame(server);
    const goOnTomorrow = (identity: string) =>
      post(`${server!.http}/rooms/${roomId}/game-for-tomorrow`, identity, {
        deadlineText: 'mañana a las 23:40',
      });
    luis.send({ type: 'reveal-early' });
    await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));
    luis.send({ type: 'move-on', fromPosition: 0 });
    luis.send({ type: 'move-on', fromPosition: 1 });
    const ended = await stateWhere(ana, (state) => state.stage.kind === 'ended');

    // Act
    const [first, second] = await Promise.all([goOnTomorrow('luis'), goOnTomorrow('marta')]);

    // Assert
    expect(ended.gameForTomorrow).toMatchObject({ missingMembers: 0, sent: null });
    expect(first?.sentGameId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(second).toEqual(first);
    const told = await stateWhere(ana, (state) => state.gameForTomorrow?.sent != null);
    expect(told.gameForTomorrow?.sent).toEqual({ ...first, sentByYou: false, inGame: true });
  });

  it('should send each player, once the rounds are over, the game as their history keeps it', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, marta } = await anonymousGame(server);
    ana.send({ type: 'reveal-early' });
    await Promise.all([ana, luis, marta].map((client) => client.next('game-state')));

    // Act
    ana.send({ type: 'move-on', fromPosition: 0 });
    const results = await luis.next('game-state');

    // Assert
    expect(results.history).toMatchObject({
      gameId: results.gameId,
      variant: 'anonymous',
      playerCount: 3,
      playedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
    expect(results.history?.ranking).toHaveLength(3);
  });

  it('should pass the role of a host who leaves, and close their socket', async () => {
    // Arrange
    server = await startRoomServer();
    const { ana, luis, states } = await nominalGame(server);

    // Act
    ana.send({ type: 'leave-room' });

    // Assert
    await ana.closed();
    const after = await luis.next('game-state');
    expect(after.hostId).toBe(states[1]!.playerId);
    expect(after.players.find(({ playerId }) => playerId === states[0]!.playerId)?.left).toBe(true);
  });

  it('should close every socket of a player who leaves, also another tab', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId, luis } = await nominalGame(server);
    const otherTab = await TestClient.connected(server.url, 'luis', roomId, 'game-state');

    // Act
    luis.send({ type: 'leave-room' });

    // Assert
    await luis.closed();
    await otherTab.closed();
  });

  it('should let a player skip a dilemma they reported as offensive', async () => {
    // Arrange
    server = await startRoomServer();
    const { roomId, dilemmas } = await gameInDecisionPhase(server);
    const luis = await TestClient.connected(server.url, 'luis', roomId);

    // Act
    luis.send({
      type: 'report-dilemma',
      dilemmaId: dilemmas[0]!.dilemmaId,
      reason: 'offensive',
      language: 'es',
    });
    const reported = await luis.next('game-state');
    luis.send({ type: 'skip-dilemma', dilemmaId: dilemmas[0]!.dilemmaId });

    // Assert
    expect(reported.reports).toEqual([{ dilemmaId: dilemmas[0]!.dilemmaId, offensive: true }]);
    const state = await luis.next('game-state');
    expect(state.didNotVote).toEqual([{ dilemmaId: dilemmas[0]!.dilemmaId, reason: 'reported' }]);
  });
});
