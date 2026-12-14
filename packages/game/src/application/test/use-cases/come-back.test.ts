import { describe, expect, it } from 'vitest';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { NotHostError } from '../../../domain/errors/not-host.error.ts';
import { PlayerExpelledError } from '../../../domain/errors/player-expelled.error.ts';
import { RequestsToComeBackChangedEvent } from '../../../domain/events/requests-to-come-back-changed.event.ts';
import { ConnectPlayerUseCase } from '../../use-cases/connect-player.use-case.ts';
import { ExpelPlayerUseCase } from '../../use-cases/expel-player.use-case.ts';
import { GetRoomStateUseCase } from '../../use-cases/get-room-state.use-case.ts';
import {
  AnswerRequestToComeBackUseCase,
  CancelRequestToComeBackUseCase,
  CheckRequestToComeBackUseCase,
  RequestToComeBackUseCase,
} from '../../use-cases/request-to-come-back.use-case.ts';
import { ADULT_SEALS, lobbyOfThree } from '../support/game-in-decision-phase.ts';

/** Ana hosts Luis and Marta, and has expelled Marta from the lobby. */
async function arrange() {
  const lobby = await lobbyOfThree();
  const { roomRepository, gameRepository, idGenerator, randomness, clock, roomId, anaId } = lobby;
  await new ExpelPlayerUseCase(roomRepository, new InMemoryPlayerNotifier()).execute({
    roomId,
    playerId: anaId,
    expelledPlayerId: lobby.martaId,
  });
  // Only what happens from here on.
  const notifier = new InMemoryPlayerNotifier();
  const ports = { roomRepository, gameRepository, notifier, idGenerator, randomness, clock };
  return {
    ...lobby,
    notifier,
    request: new RequestToComeBackUseCase(roomRepository, notifier, clock),
    check: new CheckRequestToComeBackUseCase(roomRepository, gameRepository, clock),
    cancel: new CancelRequestToComeBackUseCase(roomRepository, notifier),
    answer: new AnswerRequestToComeBackUseCase({ ...ports, sealProvider: ADULT_SEALS }),
    connect: new ConnectPlayerUseCase(roomRepository, gameRepository, notifier, idGenerator, clock),
    getRoomState: new GetRoomStateUseCase(roomRepository, lobby.catalog),
  };
}

describe('the request to come back', () => {
  it('should ask the host, who sees it in the room, and nobody else', async () => {
    // Arrange
    const { request, getRoomState, notifier, roomId, anaId, luisId, martaId } = await arrange();

    // Act
    const status = await request.execute({ roomId, identity: 'TestMartaIdentity' });

    // Assert
    expect(status).toBe('waiting');
    const { requestsToComeBack } = await getRoomState.execute({
      roomId,
      playerId: anaId,
      language: 'es',
    });
    expect(requestsToComeBack).toEqual([
      {
        playerId: martaId,
        nickname: 'Marta',
        avatar: { face: 'face-03', hair: 'hair-03', color: 'cinnamon' },
      },
    ]);
    const forLuis = await getRoomState.execute({ roomId, playerId: luisId, language: 'es' });
    expect(forLuis.requestsToComeBack).toEqual([]);
    expect(notifier.receivedBy(anaId)).toEqual([expect.any(RequestsToComeBackChangedEvent)]);
    expect(notifier.receivedBy(luisId)).toEqual([]);
  });

  it('should tell an expelled player who reconnects that they were expelled', async () => {
    // Arrange
    const { connect, roomId } = await arrange();

    // Act & Assert
    await expect(connect.execute({ roomId, identity: 'TestMartaIdentity' })).rejects.toThrow(
      PlayerExpelledError,
    );
  });

  it('should take the player back in once the host lets them, and say so to who waits', async () => {
    // Arrange
    const { request, answer, check, roomRepository, roomId, anaId, martaId } = await arrange();
    await request.execute({ roomId, identity: 'TestMartaIdentity' });

    // Act
    await answer.execute({ roomId, hostId: anaId, playerId: martaId, letIn: true });

    // Assert
    const room = await roomRepository.findById(roomId);
    expect(room?.playerWith('TestMartaIdentity')?.nickname).toBe('Marta');
    expect(await check.execute({ roomId, identity: 'TestMartaIdentity' })).toEqual({
      status: 'let-in',
      joinedLate: false,
    });
  });

  it('should take the player let back in into the game in progress, as anyone who joins late', async () => {
    // Arrange
    const { request, answer, check, startGame, gameRepository, roomId, anaId, martaId } =
      await arrange();
    await startGame.execute({ roomId, playerId: anaId });
    await request.execute({ roomId, identity: 'TestMartaIdentity' });

    // Act
    await answer.execute({ roomId, hostId: anaId, playerId: martaId, letIn: true });

    // Assert
    const status = await check.execute({ roomId, identity: 'TestMartaIdentity' });
    expect(status).toEqual({ status: 'let-in', joinedLate: true });
    const [gameId] = await gameRepository.idsOfRoom(roomId);
    expect((await gameRepository.findById(gameId!))?.playerIds).toHaveLength(3);
  });

  it('should leave the player out when the host says no, who may not ask again', async () => {
    // Arrange
    const { request, answer, check, roomId, anaId, martaId } = await arrange();
    await request.execute({ roomId, identity: 'TestMartaIdentity' });

    // Act
    await answer.execute({ roomId, hostId: anaId, playerId: martaId, letIn: false });

    // Assert
    expect(await check.execute({ roomId, identity: 'TestMartaIdentity' })).toEqual({
      status: 'refused',
      joinedLate: false,
    });
    await expect(request.execute({ roomId, identity: 'TestMartaIdentity' })).rejects.toThrow(
      PlayerExpelledError,
    );
  });

  it('should let only the host answer', async () => {
    // Arrange
    const { request, answer, roomId, luisId, martaId } = await arrange();
    await request.execute({ roomId, identity: 'TestMartaIdentity' });

    // Act & Assert
    await expect(
      answer.execute({ roomId, hostId: luisId, playerId: martaId, letIn: true }),
    ).rejects.toThrow(NotHostError);
  });

  it('should stop asking the host once the player cancels', async () => {
    // Arrange
    const { request, cancel, check, getRoomState, roomId, anaId } = await arrange();
    await request.execute({ roomId, identity: 'TestMartaIdentity' });

    // Act
    await cancel.execute({ roomId, identity: 'TestMartaIdentity' });

    // Assert
    const { requestsToComeBack } = await getRoomState.execute({
      roomId,
      playerId: anaId,
      language: 'es',
    });
    expect(requestsToComeBack).toEqual([]);
    expect((await check.execute({ roomId, identity: 'TestMartaIdentity' })).status).toBe('none');
  });
});
