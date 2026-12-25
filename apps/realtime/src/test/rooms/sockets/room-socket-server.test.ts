import { SEED_DILEMMAS } from '@thelever-app/dilemmas/seed';
import { DistributionPredictionVO } from '@thelever-app/game';
import { CONTRACT_VERSION, type GameStateDto } from '@thelever-app/protocol';
import { afterEach, describe, expect, it } from 'vitest';
import type { TokenVerifier, VerifiedToken } from '../../../identity/token-verifier.ts';
import { FakeTokenVerifier, tokenOf } from '../../support/fake-token-verifier.ts';
import { gameInDecisionPhase, startRoomServer, TestClient } from '../../support/room-server.ts';

/** The answer that votes the first option of a dilemma of the game. */
function firstVoteOf(dilemma: GameStateDto['dilemmas'][number] | undefined) {
  if (!dilemma) throw new Error('the game has fewer dilemmas than the test needs');
  return { dilemmaId: dilemma.dilemmaId, vote: dilemma.options[0]!.optionId };
}

function connectMessage(identity: string, roomId: string) {
  return {
    type: 'connect',
    contractVersion: CONTRACT_VERSION,
    token: tokenOf(identity),
    roomId,
    language: 'es',
  };
}

/** The fake verifier, but while held it keeps every token waiting until it is let go. */
class HeldTokenVerifier implements TokenVerifier {
  readonly #fake = new FakeTokenVerifier();
  #held: Promise<void> | undefined;
  #letGo: () => void = () => {};
  #startVerifying: () => void = () => {};
  readonly #verifying = new Promise<void>((resolve) => {
    this.#startVerifying = resolve;
  });

  hold(): void {
    this.#held = new Promise((resolve) => {
      this.#letGo = resolve;
    });
  }

  letGo(): void {
    this.#letGo();
    this.#held = undefined;
  }

  /** Resolves once a token is waiting. */
  async verifying(): Promise<void> {
    await this.#verifying;
  }

  async verify(token: string): Promise<VerifiedToken> {
    if (this.#held) {
      this.#startVerifying();
      await this.#held;
    }
    return this.#fake.verify(token);
  }
}

async function until(check: () => boolean): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!check()) {
    if (Date.now() > deadline) throw new Error('the condition never held');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('RoomSocketServer', () => {
  let server: Awaited<ReturnType<typeof startRoomServer>> | undefined;

  afterEach(async () => {
    await server?.stop();
    server = undefined;
  });

  describe('serving', () => {
    it('should keep serving HTTP on the port of the sockets', async () => {
      // Arrange
      server = await startRoomServer();

      // Act
      const response = await fetch(`${server.http}/health`);

      // Assert
      expect(response.status).toBe(200);
    });
  });

  describe('connect', () => {
    it('should answer with the game state of whoever connects', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId, gameId, dilemmas } = await gameInDecisionPhase(server);
      const luis = await TestClient.open(server.url);

      // Act
      luis.send(connectMessage('luis', roomId));

      // Assert
      const state = await luis.next('game-state');
      expect(state.gameId).toBe(gameId);
      expect(state.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(
        dilemmas.map(({ dilemmaId }) => dilemmaId),
      );
      expect(state.dilemmas.map(({ dilemmaId }) => dilemmaId).sort()).toEqual(
        SEED_DILEMMAS.map(({ id }) => id).sort(),
      );
      expect(state.players.find(({ playerId }) => playerId === state.playerId)?.nickname).toBe(
        'Luis',
      );
      expect(state.answers).toEqual([]);
    });

    it('should tell the players already connected', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId } = await gameInDecisionPhase(server);
      const ana = await TestClient.connected(server.url, 'ana', roomId);

      // Act
      const luis = await TestClient.connected(server.url, 'luis', roomId);

      // Assert
      const change = await ana.next('connection-changed');
      expect(change.connected).toBe(true);
      expect(luis.received).toEqual([]);
    });

    it.each([
      [
        'an unsupported contract version',
        { contractVersion: CONTRACT_VERSION + 1 },
        'unsupported-contract-version',
      ],
      // Version 1 did not know App Check: its clients would wait forever for an error they cannot read.
      [
        'a client of the contract before App Check',
        { contractVersion: 1 },
        'unsupported-contract-version',
      ],
      ['an invalid token', { token: 'forged' }, 'invalid-token'],
      ['a room that does not exist', { roomId: 'unknown-room' }, 'room-not-found'],
    ] as const)('should reject %s', async (_case, change, code) => {
      // Arrange
      server = await startRoomServer();
      const { roomId } = await gameInDecisionPhase(server);
      const luis = await TestClient.open(server.url);

      // Act
      luis.send({ ...connectMessage('luis', roomId), ...change });

      // Assert
      expect(await luis.next('error')).toEqual({ type: 'error', command: 'connect', code });
    });

    it('should end the previous session of a socket that connects to another room', async () => {
      // Arrange
      server = await startRoomServer();
      const first = await gameInDecisionPhase(server);
      const second = await gameInDecisionPhase(server);
      const ana = await TestClient.connected(server.url, 'ana', first.roomId);
      const luis = await TestClient.connected(server.url, 'luis', first.roomId);
      await ana.next('connection-changed');

      // Act
      luis.send(connectMessage('luis', second.roomId));

      // Assert
      await luis.next('game-state');
      const change = await ana.next('connection-changed');
      expect(change.connected).toBe(false);
    });

    it('should reject an identity that is not in the room', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId } = await gameInDecisionPhase(server);
      const stranger = await TestClient.open(server.url);

      // Act
      stranger.send(connectMessage('stranger', roomId));

      // Assert
      expect(await stranger.next('error')).toEqual({
        type: 'error',
        command: 'connect',
        code: 'player-not-in-room',
      });
    });
  });

  describe('answer-dilemma', () => {
    it('should send a fresh state to whoever answers and how many answered to everyone', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId, dilemmas } = await gameInDecisionPhase(server);
      const [first] = dilemmas;
      const ana = await TestClient.connected(server.url, 'ana', roomId);
      const luis = await TestClient.connected(server.url, 'luis', roomId);
      await ana.next('connection-changed');

      // Act
      luis.send({ type: 'answer-dilemma', ...firstVoteOf(first), ready: true });

      // Assert
      const state = await luis.next('game-state');
      const evenSplit = DistributionPredictionVO.even(
        state.dilemmas[0]!.options.map(({ optionId }) => optionId),
      ).shares;
      expect(state.answers).toEqual(
        [firstVoteOf(first)].map(({ dilemmaId, vote }) => ({
          dilemmaId,
          vote,
          votePredictions: [],
          distributionPrediction: evenSplit,
          ready: true,
        })),
      );
      const count = await ana.next('answered-count');
      expect(count).toEqual({
        type: 'answered-count',
        gameVersion: state.gameVersion,
        answeredCount: 1,
      });
    });

    it('should apply the answers of one game in the order they arrive', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId, dilemmas } = await gameInDecisionPhase(server);
      // Ana is connected and has not answered, so the round waits for her.
      await TestClient.connected(server.url, 'ana', roomId);
      const luis = await TestClient.connected(server.url, 'luis', roomId);
      const [first] = dilemmas;
      const other = { dilemmaId: first!.dilemmaId, vote: first!.options[1]!.optionId };

      // Act: he changes his mind twice before the dilemma is revealed.
      for (const answer of [firstVoteOf(first), other, firstVoteOf(first)]) {
        luis.send({ type: 'answer-dilemma', ...answer });
      }

      // Assert
      const versions = [];
      for (let i = 0; i < 3; i += 1) versions.push((await luis.next('game-state')).gameVersion);
      expect(versions).toEqual([...versions].sort((a, b) => a - b));
      expect(luis.received.filter(({ type }) => type === 'error')).toEqual([]);
    });

    it('should reject an answer before connecting', async () => {
      // Arrange
      server = await startRoomServer();
      const luis = await TestClient.open(server.url);

      // Act
      luis.send({
        type: 'answer-dilemma',
        dilemmaId: 'seed-trolley',
        vote: 'seed-trolley-option-1',
      });

      // Assert
      expect(await luis.next('error')).toEqual({
        type: 'error',
        command: 'answer-dilemma',
        code: 'not-connected',
      });
    });

    it('should answer a rule of the game that is broken with its code', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId, dilemmas } = await gameInDecisionPhase(server);
      const luis = await TestClient.connected(server.url, 'luis', roomId);

      // Act: the second dilemma during the first round.
      luis.send({ type: 'answer-dilemma', ...firstVoteOf(dilemmas[1]) });

      // Assert
      expect(await luis.next('error')).toEqual({
        type: 'error',
        command: 'answer-dilemma',
        code: 'dilemma-not-in-round',
      });
    });
  });

  describe('disconnection', () => {
    it('should tell the others when a socket closes', async () => {
      // Arrange
      server = await startRoomServer();
      const { roomId } = await gameInDecisionPhase(server);
      const ana = await TestClient.connected(server.url, 'ana', roomId);
      const luis = await TestClient.connected(server.url, 'luis', roomId);
      await ana.next('connection-changed');

      // Act
      luis.socket.close();

      // Assert
      const change = await ana.next('connection-changed');
      expect(change.connected).toBe(false);
    });

    it('should disconnect a player whose socket closes while they connect', async () => {
      // Arrange
      const tokenVerifier = new HeldTokenVerifier();
      server = await startRoomServer({ tokenVerifier });
      const { roomId } = await gameInDecisionPhase(server);
      const ana = await TestClient.connected(server.url, 'ana', roomId);
      const luis = await TestClient.open(server.url);
      tokenVerifier.hold();
      luis.send(connectMessage('luis', roomId));
      await tokenVerifier.verifying();
      luis.socket.close();
      await until(() => server!.openSockets() === 1);

      // Act
      tokenVerifier.letGo();

      // Assert
      expect((await ana.next('connection-changed')).connected).toBe(true);
      expect((await ana.next('connection-changed')).connected).toBe(false);
    });

    it('should end a socket that stops answering the pings, and tell the others', async () => {
      // Arrange: long enough for him to be connected before the server gives him up.
      server = await startRoomServer({ pingIntervalMs: 500 });
      const { roomId } = await gameInDecisionPhase(server);
      const ana = await TestClient.connected(server.url, 'ana', roomId);
      const luis = await TestClient.open(server.url, { autoPong: false });
      luis.send(connectMessage('luis', roomId));
      await luis.next('game-state');
      await ana.next('connection-changed');

      // Act
      await luis.closed();

      // Assert
      const change = await ana.next('connection-changed');
      expect(change.connected).toBe(false);
    });

    it('should keep a socket that answers the pings', async () => {
      // Arrange
      server = await startRoomServer({ pingIntervalMs: 50 });
      const { roomId } = await gameInDecisionPhase(server);
      const ana = await TestClient.connected(server.url, 'ana', roomId);

      // Act
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Assert
      expect(ana.socket.readyState).toBe(ana.socket.OPEN);
    });
  });

  describe('limits', () => {
    function closeOf(client: TestClient): Promise<number> {
      return new Promise((resolve) => client.socket.once('close', (code) => resolve(code)));
    }

    it('should close a socket that sends a message larger than any the app sends', async () => {
      // Arrange
      server = await startRoomServer({ socketLimits: { maxMessageBytes: 1024 } });
      const client = await TestClient.open(server.url);
      const closed = closeOf(client);

      // Act
      client.send('x'.repeat(2048));

      // Assert
      expect(await closed).toBe(1009);
    });

    it('should close a socket that does not connect to a room in time', async () => {
      // Arrange
      server = await startRoomServer({ socketLimits: { connectDeadlineMs: 50 } });
      const client = await TestClient.open(server.url);

      // Act
      const code = await closeOf(client);

      // Assert
      expect(code).toBe(1008);
    });

    it('should keep a socket that connected before the deadline', async () => {
      // Arrange
      server = await startRoomServer({ socketLimits: { connectDeadlineMs: 50 } });
      const { roomId } = await gameInDecisionPhase(server);

      // Act
      const ana = await TestClient.connected(server.url, 'ana', roomId);
      await new Promise((resolve) => setTimeout(resolve, 150));

      // Assert
      expect(ana.socket.readyState).toBe(ana.socket.OPEN);
    });

    it('should close a socket that sends messages faster than anyone plays', async () => {
      // Arrange
      server = await startRoomServer({ socketLimits: { messagesPerSecond: 1, messageBurst: 3 } });
      const client = await TestClient.open(server.url);
      const closed = closeOf(client);

      // Act
      for (let sent = 0; sent < 10; sent += 1) client.send('not json');

      // Assert
      expect(await closed).toBe(1008);
    });
  });

  describe('messages that cannot be read', () => {
    it.each([
      ['text that is not JSON', 'not json', null],
      ['a type no schema knows', { type: 'move-reveal' }, null],
      [
        'a known type with a wrong shape',
        { type: 'answer-dilemma', dilemmaId: '' },
        'answer-dilemma',
      ],
    ] as const)('should answer invalid-message to %s', async (_case, message, command) => {
      // Arrange
      server = await startRoomServer();
      const client = await TestClient.open(server.url);

      // Act
      client.send(message);

      // Assert
      expect(await client.next('error')).toEqual({
        type: 'error',
        command,
        code: 'invalid-message',
      });
    });
  });
});
