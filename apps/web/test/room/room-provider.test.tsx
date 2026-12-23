import type { GameStateDto } from '@thelever-app/protocol';
import { act, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RoomConnection } from '../../src/room/room-connection.ts';
import { useRemainingSeconds } from '../../src/game/remaining-time.ts';
import { RoomProvider, useGame, useLobby, useRoom } from '../../src/room/room-provider.tsx';
import { SimulatedRoomConnection } from '../../src/room/simulated-room-connection.ts';
import { fakeConnection } from '../support/fake-connection.ts';
import { aRoom } from '../support/room.ts';

const GAME_STATE: GameStateDto = {
  type: 'game-state',
  gameId: 'test-game-id',
  gameVersion: 1,
  roomVersion: 3,
  playerId: 'test-player-id-0',
  code: 'K7M2Q',
  ambience: 'classic',
  requestsToComeBack: [],
  round: {
    position: 0,
    phase: 'decision',
    endsAt: '2026-11-09T10:01:00.000Z',
    revealedBy: null,
    revealedEarlyBy: null,
    movedOnBy: null,
  },
  stage: { kind: 'rounds', movedOnBy: null, step: null },
  readyToMoveOn: [],
  results: null,
  history: null,
  gameForTomorrow: null,
  inGame: true,
  ranking: null,
  hostId: 'test-player-id-0',
  serverTime: '2026-11-09T10:00:00.000Z',
  answeredCount: 0,
  reveal: null,
  dilemmas: [
    {
      dilemmaId: 'test-dilemma-id',
      personInTheGap: null,
      private: false,
      category: 'life-and-death',
      text: 'TestText1',
      options: [
        { optionId: 'TestOptionA', text: 'TestOptionTextA' },
        { optionId: 'TestOptionB', text: 'TestOptionTextB' },
      ],
    },
  ],
  playersToPredict: [],
  players: [
    {
      playerId: 'test-player-id-0',
      nickname: 'Ana',
      avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      answered: false,
      connected: true,
      left: false,
    },
    {
      playerId: 'test-player-id-1',
      nickname: 'Luis',
      avatar: { face: 'face-02', hair: 'hair-02', color: 'coral' },
      answered: false,
      connected: true,
      left: false,
    },
    {
      playerId: 'test-player-id-2',
      nickname: 'Natalia',
      avatar: { face: 'face-03', hair: 'hair-03', color: 'lime' },
      answered: false,
      connected: true,
      left: false,
    },
  ],
  answers: [],
  reports: [],
  didNotVote: [],
};

function wrapperFor(connection: RoomConnection) {
  return ({ children }: { readonly children: ReactNode }) => {
    return (
      <RoomProvider connection={connection} fallback={null} rejected={() => null}>
        {children}
      </RoomProvider>
    );
  };
}

/** The provider with a fallback, a screen and what it shows when the room rejects the player. */
function renderProvider(connection: RoomConnection) {
  return render(
    <RoomProvider
      connection={connection}
      fallback={<p>TestConnecting</p>}
      rejected={(code, expelledInside) => (
        <p>
          TestRejected {code}
          {expelledInside && ' inside'}
        </p>
      )}
    >
      <p>TestScreen</p>
    </RoomProvider>,
  );
}

describe('RoomProvider', () => {
  it('should show the fallback until the first game state arrives', () => {
    // Arrange
    const fake = fakeConnection();

    // Act
    renderProvider(fake.connection);

    // Assert
    expect(screen.getByText('TestConnecting')).toBeDefined();
    expect(screen.queryByText('TestScreen')).toBeNull();
  });

  it('should show its children instead of the fallback once the game state arrives', () => {
    // Arrange
    const fake = fakeConnection();
    renderProvider(fake.connection);

    // Act
    act(() => fake.deliver(GAME_STATE));

    // Assert
    expect(screen.getByText('TestScreen')).toBeDefined();
    expect(screen.queryByText('TestConnecting')).toBeNull();
  });

  it('should note the clock of the server as soon as each state arrives', () => {
    // Arrange
    vi.useFakeTimers({ now: new Date('2026-11-09T10:00:00Z') });
    const fake = fakeConnection();
    const state = { ...GAME_STATE, serverTime: '2026-11-09T10:00:20.000Z' };
    const { result } = renderHook(() => useRoom().game, { wrapper: wrapperFor(fake.connection) });

    // Act
    act(() => fake.deliver(state));
    vi.advanceTimersByTime(5000);

    // Assert: 40 s were left by the server when it arrived, 5 s ago.
    const remaining = renderHook(() =>
      useRemainingSeconds(state.round.endsAt, result.current!.serverTime),
    );
    expect(remaining.result.current).toBe(35);
    vi.useRealTimers();
  });

  it('should show why the room rejected the player instead of the fallback, before any game', () => {
    // Arrange
    const fake = fakeConnection('connecting');
    renderProvider(fake.connection);

    // Act
    act(() => {
      fake.deliver({ type: 'error', command: 'connect', code: 'game-not-found' });
      fake.changeStatus('rejected');
    });

    // Assert
    expect(screen.getByText('TestRejected game-not-found')).toBeDefined();
    expect(screen.queryByText('TestConnecting')).toBeNull();
  });

  it('should leave the screen for why the room rejected the player when it happens while playing', () => {
    // Arrange
    const fake = fakeConnection();
    renderProvider(fake.connection);
    act(() => fake.deliver(GAME_STATE));

    // Act
    act(() => {
      fake.deliver({ type: 'error', command: 'connect', code: 'game-not-found' });
      fake.changeStatus('rejected');
    });

    // Assert
    expect(screen.getByText('TestRejected game-not-found')).toBeDefined();
    expect(screen.queryByText('TestScreen')).toBeNull();
  });

  it('should show its children once the lobby arrives', () => {
    // Arrange
    const fake = fakeConnection();
    renderProvider(fake.connection);

    // Act
    act(() => fake.deliver(aRoom()));

    // Assert
    expect(screen.getByText('TestScreen')).toBeDefined();
  });

  it('should show that the host expelled the player when the room gives up on them', () => {
    // Arrange
    const fake = fakeConnection();
    renderProvider(fake.connection);
    act(() => fake.deliver(aRoom()));

    // Act
    act(() => {
      fake.deliver({ type: 'expelled' });
      fake.changeStatus('rejected');
    });

    // Assert
    expect(screen.getByText('TestRejected player-expelled inside')).toBeDefined();
  });

  it('should tell apart who comes back expelled from who is expelled while inside', () => {
    // Arrange
    const fake = fakeConnection();
    renderProvider(fake.connection);

    // Act
    act(() => {
      fake.deliver({ type: 'error', command: 'connect', code: 'player-expelled' });
      fake.changeStatus('rejected');
    });

    // Assert
    expect(screen.getByText('TestRejected player-expelled')).toBeDefined();
  });
});

describe('useGame and useLobby', () => {
  it('should give the game to a screen of the game', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useGame(), { wrapper: wrapperFor(fake.connection) });

    // Act
    act(() => fake.deliver(GAME_STATE));

    // Assert
    expect(result.current.game).toBe(GAME_STATE);
  });

  it('should give the lobby to a screen of the lobby', () => {
    // Arrange
    const fake = fakeConnection();
    const lobby = aRoom();
    const { result } = renderHook(() => useLobby(), { wrapper: wrapperFor(fake.connection) });

    // Act
    act(() => fake.deliver(lobby));

    // Assert
    expect(result.current.lobby).toBe(lobby);
  });

  it('should throw when the screen of the game shows in the lobby', () => {
    // Arrange
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fake = fakeConnection();
    renderHook(() => useGame(), { wrapper: wrapperFor(fake.connection) });

    // Act & Assert
    expect(() => act(() => fake.deliver(aRoom()))).toThrow(
      'useGame must be called while the player has a game',
    );
    vi.restoreAllMocks();
  });
});

describe('useRoom', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should throw an error if called outside a RoomProvider', () => {
    // Act & Assert
    expect(() => renderHook(() => useRoom())).toThrow('useRoom must be called inside RoomProvider');
  });

  it('should show the game state when it arrives', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });

    // Act
    act(() => fake.deliver(GAME_STATE));

    // Assert
    expect(result.current.game).toBe(GAME_STATE);
  });

  it('should apply that another player answered on top of the game', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(GAME_STATE));

    // Act
    act(() =>
      fake.deliver({
        type: 'player-answered',
        gameVersion: 2,
        playerId: 'test-player-id-1',
      }),
    );

    // Assert
    expect(result.current.game?.players.map(({ answered }) => answered)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('should show what the server rejected until the player dismisses it', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(GAME_STATE));

    // Act
    act(() =>
      fake.deliver({ type: 'error', command: 'answer-dilemma', code: 'dilemma-not-in-round' }),
    );
    const shown = result.current.rejection;
    act(() => result.current.dismissRejection());

    // Assert
    expect(shown?.code).toBe('dilemma-not-in-round');
    expect(result.current.rejection).toBeUndefined();
  });

  it('should share how the link to the room is doing, and every change of it', () => {
    // Arrange
    const fake = fakeConnection('connecting');
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(GAME_STATE));
    const first = result.current.status;

    // Act
    act(() => fake.changeStatus('reconnecting'));

    // Assert
    expect(first).toBe('connecting');
    expect(result.current.status).toBe('reconnecting');
  });

  it('should subscribe once, however many times it renders', () => {
    // Arrange
    const fake = fakeConnection();
    const { rerender } = renderHook(() => useRoom(), {
      wrapper: wrapperFor(fake.connection),
    });
    act(() => fake.deliver(GAME_STATE));

    // Act
    rerender();
    rerender();

    // Assert
    expect(fake.connection.subscribe).toHaveBeenCalledTimes(1);
  });

  it('should unsubscribe once when it unmounts', () => {
    // Arrange
    const fake = fakeConnection();
    const { unmount } = renderHook(() => useRoom(), {
      wrapper: wrapperFor(fake.connection),
    });

    // Act
    unmount();

    // Assert
    expect(fake.listeners.size).toBe(0);
  });

  it('should leave a single live subscription in strict mode', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), {
      wrapper: wrapperFor(fake.connection),
      reactStrictMode: true,
    });

    // Act
    act(() => fake.deliver(GAME_STATE));

    // Assert
    expect(fake.connection.subscribe).toHaveBeenCalledTimes(2);
    expect(fake.listeners.size).toBe(1);
    expect(result.current.game).toBe(GAME_STATE);
  });

  it('should send the answer to the room', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(GAME_STATE));

    // Act
    result.current.answerDilemma({ dilemmaId: 'TestDilemma1', vote: 'TestOption' });

    // Assert
    expect(fake.connection.send).toHaveBeenCalledWith({
      type: 'answer-dilemma',
      dilemmaId: 'TestDilemma1',
      vote: 'TestOption',
    });
  });

  it('should send a command of the lobby to the room', () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(aRoom()));

    // Act
    result.current.send({ type: 'expel-player', playerId: 'test-marta-id' });

    // Assert
    expect(fake.connection.send).toHaveBeenCalledWith({
      type: 'expel-player',
      playerId: 'test-marta-id',
    });
  });

  it('should answer a request only with the state that shows it done, not with one of another player', async () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(GAME_STATE));
    let answered = false;

    // Act
    const request = result.current.request(
      { type: 'like-dilemma', position: 0 },
      (game) => game.answeredCount === 2,
    );
    void request.then(() => (answered = true));
    act(() => fake.deliver({ ...GAME_STATE, answeredCount: 1 }));
    await Promise.resolve();
    const answeredByAnother = answered;
    act(() => fake.deliver({ ...GAME_STATE, answeredCount: 2 }));
    await request;

    // Assert
    expect(fake.connection.send).toHaveBeenCalledWith({ type: 'like-dilemma', position: 0 });
    expect(answeredByAnother).toBe(false);
    expect(answered).toBe(true);
  });

  it('should answer a request the server rejects', async () => {
    // Arrange
    const fake = fakeConnection();
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(fake.connection) });
    act(() => fake.deliver(GAME_STATE));

    // Act
    const request = result.current.request({ type: 'like-dilemma', position: 0 }, () => false);
    act(() => fake.deliver({ type: 'error', command: 'like-dilemma', code: 'invalid-message' }));

    // Assert
    await expect(request).resolves.toBeUndefined();
  });

  it('should keep the same answerDilemma across renders', () => {
    // Arrange
    const fake = fakeConnection();
    const { result, rerender } = renderHook(() => useRoom(), {
      wrapper: wrapperFor(fake.connection),
    });
    act(() => fake.deliver(GAME_STATE));
    const first = result.current.answerDilemma;

    // Act
    rerender();

    // Assert
    expect(result.current.answerDilemma).toBe(first);
  });

  it('should follow a simulated room from its lobby to the game', async () => {
    // Arrange
    vi.useFakeTimers();
    const connection = await SimulatedRoomConnection.open({
      nickname: 'Ana',
      language: 'es',
      others: [
        { nickname: 'Luis', joinAfterMs: 10, answerAfterMs: 1000 },
        { nickname: 'Marta', joinAfterMs: 10, answerAfterMs: 1000 },
      ],
      dilemmas: [
        { text: 'TestText1', options: ['TestOptionA', 'TestOptionB'] },
        { text: 'TestText2', options: ['TestOptionC', 'TestOptionD'] },
      ],
    });
    const { result } = renderHook(() => useRoom(), { wrapper: wrapperFor(connection) });
    await act(() => vi.advanceTimersByTimeAsync(10));
    const playersInTheLobby = result.current.lobby?.players.length;

    // Act
    act(() => result.current.send({ type: 'start-game' }));
    await act(() => vi.advanceTimersByTimeAsync(1000));

    // Assert
    expect(playersInTheLobby).toBe(3);
    expect(result.current.game?.players.map(({ answered }) => answered)).toEqual([
      false,
      true,
      true,
    ]);
    connection.close();
  });
});
