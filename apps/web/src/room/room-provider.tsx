import type {
  ClientMessageDto,
  ErrorCodeDto,
  ErrorDto,
  GameStateDto,
  RoomStateDto,
  AnswerDilemmaDto,
} from '@thelever-app/protocol';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { noteServerTime } from '../game/remaining-time.ts';
import type { RoomConnection, RoomConnectionStatus } from './room-connection.ts';
import { INITIAL_ROOM_STATE, roomReducer } from './room-reducer.ts';

/** What a player sends once in the room: anything but saying who connects. */
export type RoomCommandDto = Exclude<ClientMessageDto, { readonly type: 'connect' }>;

/** The answer to a dilemma as the screen holds it, complete or not yet. */
export type AnswerDraft = Omit<AnswerDilemmaDto, 'type' | 'traceparent'>;

interface Room {
  /** The room while the player is in its lobby. */
  readonly lobby: RoomStateDto | undefined;
  /** The game once the player has one; then there is no lobby. */
  readonly game: GameStateDto | undefined;
  /** How the link to the room is doing, as the browser sees it. */
  readonly status: RoomConnectionStatus;
  /** The last message the server rejected, until the next state or until the player dismisses it. */
  readonly rejection: ErrorDto | undefined;
  readonly send: (command: RoomCommandDto) => void;
  /**
   * Sends the command and resolves once a state of the game shows it `done`, the server rejects it
   * or the player is out of the game: what an optimistic screen waits for before showing what the
   * server says. A state that another player brought about first does not answer it.
   */
  readonly request: (
    command: RoomCommandDto,
    done: (game: GameStateDto) => boolean,
  ) => Promise<void>;
  /** The answer to a dilemma as it stands: the vote and, in a nominal room, the predictions made. */
  readonly answerDilemma: (answer: AnswerDraft) => void;
  readonly dismissRejection: () => void;
}

/** A command sent, waiting for the state that shows it done. */
interface Waiting {
  readonly done: (game: GameStateDto) => boolean;
  readonly resolve: () => void;
}

interface RoomProviderProps {
  readonly connection: RoomConnection;
  /** What the screen shows until the room sends its first state. */
  readonly fallback: ReactNode;
  /**
   * What the screen shows, whatever it held, once the room will not take the player back; and
   * whether the host expelled them while they were inside, rather than before they came back.
   */
  readonly rejected: (code: ErrorCodeDto | undefined, expelledInside: boolean) => ReactNode;
  readonly children: ReactNode;
}

const RoomContext = createContext<Room | undefined>(undefined);

/** Follows the room the player is in and shares its state with every screen below. */
export function RoomProvider({ connection, fallback, rejected, children }: RoomProviderProps) {
  const [{ lobby, game, expelled, rejection }, dispatch] = useReducer(
    roomReducer,
    INITIAL_ROOM_STATE,
  );

  // Who waits for the answer of the server to a command they sent, and the state that answers it.
  const waiting = useRef<Waiting[]>([]);
  useEffect(
    () =>
      connection.subscribe((message) => {
        if (message.type === 'game-state') noteServerTime(message.serverTime);
        dispatch(message);
        const answers =
          message.type === 'game-state'
            ? ({ done }: Waiting) => done(message)
            : ['room-state', 'error', 'expelled'].includes(message.type)
              ? () => true
              : undefined;
        if (!answers) return;
        const answered = waiting.current.filter(answers);
        waiting.current = waiting.current.filter((waiter) => !answered.includes(waiter));
        for (const { resolve } of answered) resolve();
      }),
    [connection],
  );

  // The status lives in the connection, not in React: React reads it as it renders, so it is never stale.
  const subscribeStatus = useCallback(
    (onChange: () => void) => connection.subscribeStatus(onChange),
    [connection],
  );
  const getStatus = useCallback(() => connection.getStatus(), [connection]);
  const status = useSyncExternalStore(subscribeStatus, getStatus);

  const send = useCallback(
    (command: RoomCommandDto) => {
      connection.send(command);
    },
    [connection],
  );

  const request = useCallback(
    (command: RoomCommandDto, done: (game: GameStateDto) => boolean) =>
      new Promise<void>((resolve) => {
        waiting.current.push({ done, resolve });
        connection.send(command);
      }),
    [connection],
  );

  const answerDilemma = useCallback(
    (answer: AnswerDraft) => {
      send({ type: 'answer-dilemma', ...answer });
    },
    [send],
  );

  const dismissRejection = useCallback(() => {
    dispatch({ type: 'rejection-dismissed' });
  }, []);

  const room = useMemo(
    () => ({
      lobby,
      game,
      status,
      rejection,
      send,
      request,
      answerDilemma,
      dismissRejection,
    }),
    [lobby, game, status, rejection, send, request, answerDilemma, dismissRejection],
  );

  // The connection hands over why before it gives up, so the reason is already here.
  if (status === 'rejected') {
    return expelled ? rejected('player-expelled', true) : rejected(rejection?.code, false);
  }
  if (!lobby && !game) return fallback;
  return <RoomContext value={room}>{children}</RoomContext>;
}

export function useRoom(): Room {
  const room = useContext(RoomContext);
  if (room === undefined) {
    throw new Error('useRoom must be called inside RoomProvider');
  }
  return room;
}

/** The room, where the screen is in one; a screen shared with a sent game has none. */
export function useOptionalRoom(): Room | undefined {
  return useContext(RoomContext);
}

/** The room of a screen that only shows while the player has a game. */
export function useGame(): Room & { readonly game: GameStateDto } {
  const room = useRoom();
  const { game } = room;
  if (game === undefined) {
    throw new Error('useGame must be called while the player has a game');
  }
  return { ...room, game };
}

/** The room of a screen that only shows while the player is in the lobby. */
export function useLobby(): Room & { readonly lobby: RoomStateDto } {
  const room = useRoom();
  const { lobby } = room;
  if (lobby === undefined) {
    throw new Error('useLobby must be called while the player is in the lobby');
  }
  return { ...room, lobby };
}
