import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import {
  type AnswerDilemmaDto,
  type AvatarDto,
  CONTRACT_VERSION,
  type ConnectDto,
  type CreateRoomRequestDto,
  CreateRoomResponseDto,
  FirstAccessResponseDto,
  type GameStateDto,
  type JoinRoomRequestDto,
  type MoveOnDto,
  ServerMessageDto,
  type ServerMessageDto as ServerMessage,
  type StartGameDto,
} from '@thelever-app/protocol';

/**
 * Load test of the room server: many rooms at once, every player answering every round, and the
 * time from a player sending an answer to the news that they answered reaching each of the others,
 * measured in this one process, with one clock. The host moves everyone on from each reveal.
 * `pnpm --filter @thelever-app/tests load`, against the local stack (LOAD_TARGET=local, the
 * default) or dev (LOAD_TARGET=dev, with APP_CHECK_DEBUG_TOKEN and the access code of dev in
 * LOAD_ACCESS_CODE).
 */

interface Target {
  readonly realtime: string;
  /** An anonymous ID token for a new player, and the App Check token every call carries, if any. */
  readonly signUp: () => Promise<string>;
  readonly appCheckToken: () => Promise<string | undefined>;
  /** The access code of a closed environment, which every call to the room server carries. */
  readonly accessCode: string | undefined;
}

/**
 * The rooms of the test, by their number of players, as LOAD_MIX writes them: by default the
 * requirement, a room of 50 while 50 rooms of 8 play at once (450 sockets).
 */
const MIX = (process.env.LOAD_MIX ?? '1x50,50x8').split(',').map((part) => {
  const [rooms, players] = part.split('x').map(Number);
  if (!Number.isInteger(rooms) || !Number.isInteger(players) || players! < 2) {
    throw new Error(`LOAD_MIX: "${part}" is not rooms x players, such as 1x50`);
  }
  return { rooms: rooms!, players: players! };
});
const describeMix = () =>
  MIX.map(({ rooms, players }) => `${rooms} room${rooms === 1 ? '' : 's'} of ${players}`).join(
    ' and ',
  );
/** Rooms an identity may create each minute, and rooms it may join, as the room server allows. */
const CREATES_PER_MINUTE = 5;
const JOINS_PER_MINUTE = 20;
/** The year of birth every player of the test declares: an adult's. */
const BIRTH_YEAR = 1990;
/** How long a player reads, votes and predicts each dilemma, at random within this range, within its minute. */
const THINK_MS = [15000, 45000] as const;
/** How long the group comments on each reveal before the host moves on. */
const REVEAL_MS = 5000;
/** How many rooms are set up at once, so the setup does not measure itself. */
const SETUP_IN_PARALLEL = 10;

function localTarget(): Target {
  const auth = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
  return {
    realtime: process.env.LOAD_REALTIME ?? 'http://localhost:3000',
    signUp: () => signUp(`${auth}/accounts:signUp?key=demo-api-key`, {}),
    appCheckToken: async () => undefined,
    accessCode: undefined,
  };
}

function devTarget(): Target {
  const config = JSON.parse(
    readFileSync(new URL('../../apps/web/config/dev.json', import.meta.url), 'utf8'),
  ) as { realtimeUrl: string; firebase: { apiKey: string; appId: string; projectId: string } };
  const debugToken = process.env.APP_CHECK_DEBUG_TOKEN;
  if (!debugToken) throw new Error('APP_CHECK_DEBUG_TOKEN is not set (see .env)');
  const accessCode = process.env.LOAD_ACCESS_CODE;
  if (!accessCode) throw new Error('LOAD_ACCESS_CODE is not set: the access code of dev');
  // The browser key only takes calls from the web's own addresses.
  const referer = { Referer: `https://${config.firebase.projectId}.web.app/` };
  const { apiKey, appId, projectId } = config.firebase;
  let appCheck: Promise<string> | undefined;
  return {
    realtime: config.realtimeUrl.replace('wss://', 'https://'),
    signUp: async () =>
      signUp(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
        ...referer,
        'X-Firebase-AppCheck': await (appCheck ??= exchangeDebugToken()),
      }),
    appCheckToken: () => (appCheck ??= exchangeDebugToken()),
    accessCode,
  };

  async function exchangeDebugToken(): Promise<string> {
    const response = await fetch(
      `https://firebaseappcheck.googleapis.com/v1/projects/${projectId}/apps/${appId}:exchangeDebugToken?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...referer },
        body: JSON.stringify({ debugToken }),
      },
    );
    if (!response.ok) {
      throw new Error(`exchangeDebugToken ${response.status} ${await response.text()}`);
    }
    return ((await response.json()) as { token: string }).token;
  }
}

async function signUp(url: string, headers: Record<string, string>): Promise<string> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ returnSecureToken: true }),
  });
  if (!response.ok) throw new Error(`signUp ${response.status} ${await response.text()}`);
  return ((await response.json()) as { idToken: string }).idToken;
}

const traceparent = () =>
  `00-${randomBytes(16).toString('hex')}-${randomBytes(8).toString('hex')}-01`;

/** A player of the test: their socket, their id once connected, and what they have sent. */
interface LoadPlayer {
  readonly token: string;
  /** How many players their room has, by which the latencies are told apart. */
  readonly roomSize: number;
  socket?: WebSocket;
  playerId?: string;
  /** The last state of the game the player got. */
  state?: GameStateDto;
  /** Resolves once the player has the state of the game, when the host starts it. */
  started?: Promise<void>;
  /** Called with every new state of the game, to wait for a round or its reveal. */
  onState?: (() => void) | undefined;
}

/** What the run measured. */
/** The latencies of each answer heard by each other player, by the number of players of the room. */
const latencies = new Map<number, number[]>();
const rejections = new Map<string, number>();
let socketFailures = 0;
/** Frames that do not follow the contract: they are counted, never thrown from a listener. */
let unreadableMessages = 0;
/** By the number of players of the room. */
const answersSent = new Map<number, number>();
/** When each player sent each answer, by `playerId:position` of the round. */
const sentAt = new Map<string, number>();

/** A call to the room server as the player of the token: a POST with its body, or else a GET. */
async function call<T>(
  target: Target,
  path: string,
  token: string,
  body: unknown,
  parse: (value: unknown) => T,
): Promise<T> {
  const appCheck = await target.appCheckToken();
  const response = await fetch(`${target.realtime}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      traceparent: traceparent(),
      ...(appCheck ? { 'X-Firebase-AppCheck': appCheck } : {}),
      ...(target.accessCode ? { 'X-Access-Code': target.accessCode } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`${path} ${response.status} ${await response.text()}`);
  return parse(await response.json());
}

/** When each identity made, or will make, its calls of each kind, in order. */
const scheduled = new Map<string, number[]>();

/**
 * Waits for the turn of this call, so that no minute holds more than that many calls of the kind
 * by the same identity: the room server would answer the next one too-many-requests.
 */
async function withinLimit(kind: string, token: string, perMinute: number): Promise<void> {
  const key = `${kind}:${token}`;
  const calls = scheduled.get(key) ?? [];
  scheduled.set(key, calls);
  // A second to spare, for the calls that take longer to arrive.
  const earlier = calls.at(-perMinute);
  const at = Math.max(Date.now(), earlier === undefined ? 0 : earlier + 61_000);
  calls.push(at);
  await new Promise((resolve) => setTimeout(resolve, at - Date.now()));
}

/** Goes through the first access as an adult who accepts the terms of use and the game consent. */
async function completeFirstAccess(target: Target, token: string): Promise<void> {
  const parse = (value: unknown) => FirstAccessResponseDto.parse(value);
  const { current } = await call(target, '/first-access', token, undefined, parse);
  await call(target, '/first-access/age', token, { birthYear: BIRTH_YEAR }, parse);
  for (const document of ['terms-of-use', 'game-consent'] as const) {
    await call(
      target,
      '/first-access/documents',
      token,
      { document, version: current[document] },
      parse,
    );
  }
}

/** Every player of the load test wears the same avatar: their nicknames already tell them apart. */
const LOAD_AVATAR: AvatarDto = { face: 'face-01', hair: 'hair-01', color: 'mustard' };

/** Sets up one room with every player in it, in the lobby; returns the room. */
async function setUpRoom(target: Target, players: readonly LoadPlayer[]): Promise<string> {
  const [host, ...others] = players;
  await withinLimit('create', host!.token, CREATES_PER_MINUTE);
  const { roomId } = await call(
    target,
    '/rooms',
    host!.token,
    {
      nickname: 'Host',
      ambience: 'classic',
      avatar: LOAD_AVATAR,
      dilemmaLanguage: 'es',
    } satisfies CreateRoomRequestDto,
    (value) => CreateRoomResponseDto.parse(value),
  );
  await Promise.all(
    others.map(async (player, index) => {
      await withinLimit('join', player.token, JOINS_PER_MINUTE);
      await call(
        target,
        `/rooms/${roomId}/players`,
        player.token,
        { nickname: `P${index}`, avatar: LOAD_AVATAR } satisfies JoinRoomRequestDto,
        () => {},
      );
    }),
  );
  return roomId;
}

/** The host starts the game, which the room server puts together from the classic ambience. */
function startGame([host]: readonly LoadPlayer[]): void {
  host!.socket!.send(
    JSON.stringify({ type: 'start-game', traceparent: traceparent() } satisfies StartGameDto),
  );
}

/**
 * Connects one player to the room and resolves once they see the lobby; `started` resolves with
 * the state of the game. Every answer of another is timed.
 */
async function connect(target: Target, player: LoadPlayer, roomId: string): Promise<void> {
  const socket = new WebSocket(target.realtime.replace(/^http/, 'ws'));
  player.socket = socket;
  const appCheckToken = await target.appCheckToken();
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener('error', () => {
      socketFailures += 1;
      reject(new Error('socket failed'));
    });
    socket.addEventListener('open', () => {
      socket.send(
        JSON.stringify({
          type: 'connect',
          contractVersion: CONTRACT_VERSION,
          token: player.token,
          ...(appCheckToken ? { appCheckToken } : {}),
          roomId,
          language: 'es',
          traceparent: traceparent(),
        } satisfies ConnectDto),
      );
    });
    let gameStarted: () => void = () => {};
    player.started = new Promise((started) => {
      gameStarted = started;
    });
    socket.addEventListener('message', ({ data }) => {
      const message = readMessage(data);
      if (!message) return;
      if (message.type === 'room-state') {
        player.playerId = message.playerId;
        resolve();
      } else if (message.type === 'game-state') {
        player.state = message;
        gameStarted();
        player.onState?.();
      } else if (message.type === 'player-answered') {
        const at = sentAt.get(`${message.playerId}:${player.state?.round.position}`);
        if (at === undefined) return;
        const heard = latencies.get(player.roomSize) ?? [];
        heard.push(performance.now() - at);
        latencies.set(player.roomSize, heard);
      } else if (message.type === 'error') {
        rejections.set(message.code, (rejections.get(message.code) ?? 0) + 1);
        if (message.command === 'connect') reject(new Error(`connect rejected: ${message.code}`));
      }
    });
  });
}

function readMessage(data: unknown): ServerMessage | undefined {
  try {
    return ServerMessageDto.parse(JSON.parse(String(data)));
  } catch {
    unreadableMessages += 1;
    return undefined;
  }
}

/** Resolves once the last state of the game the player got is such. */
function until(player: LoadPlayer, reached: (state: GameStateDto) => boolean): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (!player.state || !reached(player.state)) return;
      player.onState = undefined;
      resolve();
    };
    player.onState = check;
    check();
  });
}

/**
 * Answers every round in full, thinking a while before each one: the vote and, in this nominal
 * room, every prediction; the person in the gap only predicts. The host moves everyone on from
 * each reveal, but the last.
 */
async function play(player: LoadPlayer, isHost: boolean): Promise<void> {
  const { dilemmas } = player.state!;
  for (const [position, dilemma] of dilemmas.entries()) {
    await until(player, ({ round }) => round.position === position);
    const [min, max] = THINK_MS;
    await new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
    const option = dilemma.options[0]!.optionId;
    sentAt.set(`${player.playerId}:${position}`, performance.now());
    answersSent.set(player.roomSize, (answersSent.get(player.roomSize) ?? 0) + 1);
    player.socket!.send(
      JSON.stringify({
        type: 'answer-dilemma',
        dilemmaId: dilemma.dilemmaId,
        vote: dilemma.personInTheGap === player.playerId ? null : option,
        votePredictions: player.state!.playersToPredict.map((playerId) => ({
          playerId,
          vote: option,
        })),
        traceparent: traceparent(),
      } satisfies AnswerDilemmaDto),
    );
    await until(player, ({ round }) => round.position === position && round.phase === 'reveal');
    if (!isHost || position === dilemmas.length - 1) continue;
    await new Promise((resolve) => setTimeout(resolve, REVEAL_MS));
    player.socket!.send(
      JSON.stringify({
        type: 'move-on',
        fromPosition: position,
        traceparent: traceparent(),
      } satisfies MoveOnDto),
    );
  }
}

function percentile(sorted: readonly number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

const target = process.env.LOAD_TARGET === 'dev' ? devTarget() : localTarget();
const started = performance.now();

// The same guests fill every room, as an identity is only once in each room, and each host creates
// as many rooms as a minute allows. The largest rooms are set up first.
const newPlayer = async () => {
  const token = await target.signUp();
  await completeFirstAccess(target, token);
  return token;
};
const sizes = MIX.flatMap(({ rooms, players }) => Array.from({ length: rooms }, () => players));
const hosts = await Promise.all(
  Array.from({ length: Math.ceil(sizes.length / CREATES_PER_MINUTE) }, newPlayer),
);
const guests = await Promise.all(Array.from({ length: Math.max(...sizes) - 1 }, newPlayer));
const rooms = sizes.map((size, room) =>
  [hosts[Math.floor(room / CREATES_PER_MINUTE)]!, ...guests.slice(0, size - 1)].map(
    (token): LoadPlayer => ({ token, roomSize: size }),
  ),
);
const sockets = sizes.reduce((sum, size) => sum + size, 0);
const roomIds: string[] = [];
for (let index = 0; index < rooms.length; index += SETUP_IN_PARALLEL) {
  roomIds.push(
    ...(await Promise.all(
      rooms.slice(index, index + SETUP_IN_PARALLEL).map((players) => setUpRoom(target, players)),
    )),
  );
}
console.log(`set up ${describeMix()} in ${Math.round(performance.now() - started)} ms`);

// As many rooms at a time as are set up: hundreds of sockets in the same instant leave no time for
// the room server to start another instance, which nobody arriving at a game does.
for (let index = 0; index < rooms.length; index += SETUP_IN_PARALLEL) {
  await Promise.all(
    rooms
      .slice(index, index + SETUP_IN_PARALLEL)
      .flatMap((players, room) =>
        players.map((player) => connect(target, player, roomIds[index + room]!)),
      ),
  );
}
console.log(`connected ${sockets} sockets`);
for (const players of rooms) startGame(players);
await Promise.all(rooms.flat().map((player) => player.started));
console.log(`started ${rooms.length} games`);

const playing = performance.now();
await Promise.all(
  rooms.flatMap((players) => players.map((player, index) => play(player, index === 0))),
);
// Room for the last answers to be heard.
await new Promise((resolve) => setTimeout(resolve, 3000));
for (const player of rooms.flat()) player.socket?.close();

/** What the rooms of each size measured, the requirement in each. */
const bySize = Object.fromEntries(
  MIX.map(({ players }) => {
    const sorted = [...(latencies.get(players) ?? [])].sort((a, b) => a - b);
    const sent = answersSent.get(players) ?? 0;
    return [
      `rooms of ${players}`,
      {
        answersSent: sent,
        deliveries: { expected: sent * (players - 1), received: sorted.length },
        latencyMs: {
          p50: Math.round(percentile(sorted, 50)),
          p95: Math.round(percentile(sorted, 95)),
          p99: Math.round(percentile(sorted, 99)),
          max: Math.round(sorted.at(-1) ?? NaN),
        },
      },
    ];
  }),
);
console.log(
  JSON.stringify(
    {
      target: process.env.LOAD_TARGET ?? 'local',
      mix: describeMix(),
      sockets,
      socketFailures,
      unreadableMessages,
      ...bySize,
      rejections: Object.fromEntries(rejections),
      playingSeconds: Math.round((performance.now() - playing) / 1000),
    },
    null,
    2,
  ),
);
