import type { AddressInfo } from 'node:net';
import { ConsoleLogger, type Logger } from '@thelever-app/db';
import {
  CONTRACT_VERSION,
  ServerMessageDto,
  type ClientMessageDto,
  type ServerMessageDto as ServerMessage,
} from '@thelever-app/protocol';
import WebSocket from 'ws';
import { SEED_DILEMMAS } from '@thelever-app/dilemmas/seed';
import { LanguageTagTranslator } from '@thelever-app/dilemmas/in-memory';
import { ScriptedDilemmaFilter } from '@thelever-app/moderation/in-memory';
import { composeRealtimeServer, type Storage } from '../../composition/index.ts';
import type { AppPage } from '../../sent-games/app-page.ts';
import { type CountryLookup, NoCountryLookup } from '../../first-access/country-lookup.ts';
import { type AccessGate, OpenAccess } from '../../identity/access-gate.ts';
import { type AppCheckVerifier, UncheckedAppCheck } from '../../identity/app-check-verifier.ts';
import type { TokenVerifier } from '../../identity/token-verifier.ts';
import type { SocketLimits } from '../../rooms/sockets/room-socket-server.ts';
import type { PersonalDataStore, SignInLinkEmails } from '@thelever-app/identity';
import { FakeIdentityProvider } from './fake-identity-provider.ts';
import { FakeSignInLinks, SentSignInLinkEmails } from './fake-sign-in-links.ts';
import { FakeTokenVerifier, tokenOf } from './fake-token-verifier.ts';
import { onLoopback } from './loopback.ts';

/** The origin of the web in the tests, which may read the answers of the HTTP routes. */
export const WEB_ORIGIN = 'http://localhost:5173';

/** What a test room is created with when the test does not say. */
export const ROOM_CHOICES = {
  ambience: 'classic',
  avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
  dilemmaLanguage: 'es',
};

/** The avatar every test player chooses before joining, which nobody else with their nickname has. */
export const JOIN_AVATAR = { face: 'face-02', hair: 'hair-02', color: 'turquoise' };

/**
 * The players of the tests, who have finished the first access as adults before anything else:
 * a room is only created or joined after it. Any other identity has not even opened the app.
 */
export const PLAYERS = ['ana', 'luis', 'marta', 'pedro', 'pablo', 'another-ana'] as const;

/** A year of birth that makes anyone an adult. */
const ADULT_BIRTH_YEAR = 1990;

/** Each identity opens the app, declares an adult age and accepts the current documents. */
export async function finishFirstAccess(
  http: string,
  identities: readonly string[] = PLAYERS,
  headers: Readonly<Record<string, string>> = {},
): Promise<void> {
  for (const identity of identities) {
    const call = async (path: string, body?: object) => {
      const response = await fetch(`${http}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: {
          ...headers,
          Authorization: bearer(identity),
          'Content-Type': 'application/json',
        },
        ...(body && { body: JSON.stringify(body) }),
      });
      if (!response.ok) throw new Error(`${path} answered ${response.status}`);
      return (await response.json()) as {
        step: string;
        pending: string[];
        current: Record<string, number>;
      };
    };
    // Only what is left: another instance on the same database may have done it already.
    const opened = await call('/first-access');
    const { pending, current } =
      opened.step === 'age'
        ? await call('/first-access/age', { birthYear: ADULT_BIRTH_YEAR })
        : opened;
    for (const document of pending) {
      await call('/first-access/documents', { document, version: current[document] });
    }
  }
}

/**
 * The HTTP server of the room server, as the composition root builds it but with the fake token
 * verifier, where the players of the tests have finished the first access; it listens on 127.0.0.1
 * until the test finishes.
 */
export async function composedHttpServer({
  appPage,
  noticesPublicKey,
}: { readonly appPage?: AppPage; readonly noticesPublicKey?: string } = {}) {
  const { http } = await composeRealtimeServer({
    ...(appPage && { appPage }),
    ...(noticesPublicKey && { noticesPublicKey }),
    tokenVerifier: new FakeTokenVerifier(),
    identityProvider: new FakeIdentityProvider(),
    signInLinks: new FakeSignInLinks(),
    signInLinkEmails: new SentSignInLinkEmails(),
    appCheckVerifier: new UncheckedAppCheck(),
    accessGate: new OpenAccess(),
    pingIntervalMs: 30_000,
    storage: { kind: 'memory' },
    logger: new ConsoleLogger(),
    webOrigins: [WEB_ORIGIN],
    countryLookup: new NoCountryLookup(),
    dilemmaFilter: new ScriptedDilemmaFilter(),
    translator: new LanguageTagTranslator(),
  });
  const server = await onLoopback(http);
  const { port } = server.address() as AddressInfo;
  await finishFirstAccess(`http://127.0.0.1:${port}`);
  return server;
}

/** The token header of an identity, as the fake verifier understands it. */
export function bearer(identity: string): string {
  return `Bearer ${tokenOf(identity)}`;
}

/**
 * The room server, as the composition root builds it but with the fake token verifier, on a free port;
 * in memory unless it is given another storage.
 */
export async function startRoomServer({
  pingIntervalMs = 30_000,
  tokenVerifier = new FakeTokenVerifier() as TokenVerifier,
  identityProvider = new FakeIdentityProvider() as PersonalDataStore,
  signInLinkEmails = new SentSignInLinkEmails() as SignInLinkEmails,
  appCheckVerifier = new UncheckedAppCheck() as AppCheckVerifier,
  accessGate = new OpenAccess() as AccessGate,
  storage = { kind: 'memory' } as Storage,
  logger = new ConsoleLogger() as Logger,
  /** What the players send so a closed server lets them through their first access. */
  firstAccessHeaders = {} as Readonly<Record<string, string>>,
  countryLookup = new NoCountryLookup() as CountryLookup,
  /** Tighter limits of the sockets, so a test reaches them without waiting. */
  socketLimits = {} as Partial<SocketLimits>,
  /** What the automatic filter says of the dilemmas the players write: approved for everyone. */
  dilemmaFilter = new ScriptedDilemmaFilter(),
} = {}) {
  const composed = await composeRealtimeServer({
    tokenVerifier,
    identityProvider,
    signInLinks: new FakeSignInLinks(),
    signInLinkEmails,
    appCheckVerifier,
    accessGate,
    pingIntervalMs,
    storage,
    logger,
    webOrigins: [WEB_ORIGIN],
    countryLookup,
    socketLimits,
    dilemmaFilter,
    translator: new LanguageTagTranslator(),
  });
  const { http: server, sockets } = composed;
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  await finishFirstAccess(`http://127.0.0.1:${port}`, PLAYERS, firstAccessHeaders);

  return {
    url: `ws://127.0.0.1:${port}`,
    http: `http://127.0.0.1:${port}`,
    /** How many sockets the server still has open: a socket leaves as soon as the server handles its close. */
    openSockets: () => sockets.clients.size,
    async stop() {
      for (const client of sockets.clients) client.terminate();
      await new Promise((resolve) => sockets.close(resolve));
      await new Promise((resolve) => server.close(resolve));
    },
    /** Leaves as on SIGTERM. */
    shutdown: () => composed.shutdown(),
    /** Stops at once, as a process that dies would. */
    close: () => composed.close(),
  };
}

export async function post(
  url: string,
  identity: string,
  body: object,
): Promise<Record<string, string>> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenOf(identity)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return (await response.json()) as Record<string, string>;
}

/** Ana hosts a room with Luis and Marta, all of them in the lobby and nobody connected. */
export async function lobbyOfThree(http: string) {
  const { roomId, code } = await post(`${http}/rooms`, 'ana', { nickname: 'Ana', ...ROOM_CHOICES });
  await post(`${http}/rooms/${roomId}/players`, 'luis', { nickname: 'Luis', avatar: JOIN_AVATAR });
  await post(`${http}/rooms/${roomId}/players`, 'marta', {
    nickname: 'Marta',
    avatar: JOIN_AVATAR,
  });
  return { roomId: roomId!, code: code! };
}

/**
 * The same lobby, and Ana has picked the seed dilemmas and started the game from her socket, which
 * then closed: the game is in the decision phase and nobody is connected. It returns the dilemmas
 * in the order the game plays them, which the server shuffles.
 */
export async function gameInDecisionPhase(server: {
  readonly url: string;
  readonly http: string;
  readonly openSockets: () => number;
}) {
  const { roomId } = await lobbyOfThree(server.http);
  const ana = await TestClient.connected(server.url, 'ana', roomId, 'room-state');
  // Anonymous, so an answer is only the vote.
  ana.send({ type: 'change-settings', changes: { variant: 'anonymous' } });
  await ana.next('room-state');
  await putInRounds(
    ana,
    SEED_DILEMMAS.map(({ id }) => id),
  );
  ana.send({ type: 'start-game' });
  const { gameId, dilemmas } = await ana.next('game-state');
  const before = server.openSockets();
  ana.socket.close();
  await ana.closed();
  while (server.openSockets() >= before) await new Promise((resolve) => setTimeout(resolve, 5));
  return { roomId, gameId, dilemmas };
}

/**
 * The rounds of the room become one specific round per dilemma, and the client puts each dilemma
 * in its round, waiting for the room state after each change.
 */
export async function putInRounds(
  client: TestClient,
  dilemmaIds: readonly string[],
): Promise<void> {
  client.send({
    type: 'change-rounds',
    rounds: dilemmaIds.map(() => ({ origin: 'specific' as const })),
  });
  const { rounds } = await client.next('room-state');
  for (const [index, { roundId }] of rounds.entries()) {
    client.send({ type: 'choose-round-dilemma', roundId, dilemmaId: dilemmaIds[index]! });
    await client.next('room-state');
  }
}

/** A client of the room server that keeps every message it receives, already validated. */
export class TestClient {
  readonly received: ServerMessage[] = [];
  readonly socket: WebSocket;
  readonly #waiters: (() => void)[] = [];

  private constructor(socket: WebSocket) {
    this.socket = socket;
    socket.on('message', (data) => {
      this.received.push(ServerMessageDto.parse(JSON.parse(String(data))));
      for (const wake of this.#waiters.splice(0)) wake();
    });
  }

  static async open(url: string, options: WebSocket.ClientOptions = {}): Promise<TestClient> {
    const socket = new WebSocket(url, options);
    await new Promise((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('error', reject);
    });
    return new TestClient(socket);
  }

  /**
   * Opens a client and connects it to the room as `identity`, then waits for the state it gets
   * first: that of the game in progress, unless told otherwise.
   */
  static async connected(
    url: string,
    identity: string,
    roomId: string,
    first: 'game-state' | 'room-state' = 'game-state',
  ): Promise<TestClient> {
    const client = await TestClient.open(url);
    client.send({
      type: 'connect',
      contractVersion: CONTRACT_VERSION,
      token: tokenOf(identity),
      roomId,
      language: 'es',
    });
    await client.next(first);
    return client;
  }

  send(message: ClientMessageDto | object | string): void {
    this.socket.send(typeof message === 'string' ? message : JSON.stringify(message));
  }

  /** Waits for the next message of that type that has not been waited for yet. */
  async next<T extends ServerMessage['type']>(
    type: T,
    timeoutMs = 2000,
  ): Promise<Extract<ServerMessage, { type: T }>> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const index = this.received.findIndex((message) => message.type === type);
      if (index !== -1) {
        return this.received.splice(index, 1)[0] as Extract<ServerMessage, { type: T }>;
      }
      if (Date.now() > deadline) throw new Error(`no ${type} message arrived`);
      await new Promise<void>((resolve) => {
        this.#waiters.push(resolve);
        setTimeout(resolve, 20);
      });
    }
  }

  async closed(): Promise<void> {
    if (this.socket.readyState === WebSocket.CLOSED) return;
    await new Promise((resolve) => this.socket.once('close', resolve));
  }
}
