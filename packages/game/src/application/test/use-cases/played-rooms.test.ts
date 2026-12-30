import { describe, expect, it, vi } from 'vitest';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemoryPlayedGames } from '../../../adapters/in-memory/in-memory-played-games.ts';
import { SEAL_BEFORE_FIRST_ACCESS } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { Game } from '../../../domain/entities/game.ts';
import { DeleteClosedRoomsUseCase } from '../../use-cases/delete-closed-rooms.use-case.ts';
import { gameInDecisionPhase } from '../support/game-in-decision-phase.ts';

const SEAL = { ...SEAL_BEFORE_FIRST_ACCESS, underEighteen: false };
const DAY_MS = 24 * 60 * 60 * 1000;

/** The three play the first dilemma of a nominal game: Ana and Luis vote, and Marta does not. */
async function playedFirstDilemma() {
  const arranged = await gameInDecisionPhase(undefined, 'nominal');
  const { anaId, luisId, martaId, clock, gameRepository, roomRepository, gameId } = arranged;
  const likes = new InMemoryDilemmaLikes();
  const playedGames = new InMemoryPlayedGames();
  const game = (await gameRepository.findById(gameId))!;
  const [first] = game.dilemmas;
  const [one, two] = first!.optionIds;
  clock.advance(5000);
  for (const [playerId, vote, others] of [
    [anaId, one!, [luisId, martaId]],
    [luisId, two!, [anaId, martaId]],
  ] as const) {
    const votePredictions = others.map((other) => ({ playerId: other, vote: one! }));
    game.answer(playerId, first!.dilemmaId, { vote, votePredictions }, SEAL, clock.now());
  }
  clock.advance(120_000);
  game.reveal('time', clock.now());
  game.react(anaId, 0, { kind: 'vote', playerId: luisId }, '😮', SEAL);
  await gameRepository.save(game);
  return {
    ...arranged,
    likes,
    playedGames,
    first: first!,
    one: one!,
    two: two!,
    like: (identity: string) =>
      likes.like({
        identity,
        dilemmaId: first!.dilemmaId,
        version: first!.version,
        seal: SEAL,
        at: clock.now(),
      }),
    deleteClosedRooms: new DeleteClosedRoomsUseCase({
      roomRepository,
      gameRepository,
      likes,
      playedRooms: playedGames.ofRooms,
      clock,
    }),
  };
}

describe('What a room played, just before its game data are deleted', () => {
  it('should hand over the dilemmas it revealed, with what each player did and who they are', async () => {
    // Arrange
    const arranged = await playedFirstDilemma();
    const { anaId, luisId, martaId, first, one, two } = arranged;
    arranged.clock.advance(DAY_MS);

    // Act
    await arranged.deleteClosedRooms.execute();

    // Assert
    expect(arranged.playedGames.rooms).toHaveLength(1);
    const [game, ...rematches] = arranged.playedGames.rooms[0]!;
    expect(rematches).toEqual([]);
    expect(game).toMatchObject({
      variant: 'nominal',
      ambience: 'classic',
      dilemmaLanguage: 'es',
      players: [
        { playerId: anaId, identity: 'TestAnaIdentity', underEighteen: false },
        { playerId: luisId, identity: 'TestLuisIdentity', underEighteen: false },
        { playerId: martaId, identity: 'TestMartaIdentity', underEighteen: false },
      ],
    });
    expect(game?.dilemmas).toHaveLength(1);
    const [dilemma] = game!.dilemmas;
    expect(dilemma).toMatchObject({
      dilemmaId: first.dilemmaId,
      version: first.version,
      optionIds: first.optionIds,
      position: 0,
      origin: 'random',
      private: false,
      revealedBy: 'time',
      likes: [],
    });
    expect(
      dilemma!.answers.map(({ playerId, vote, didNotVote, responseTimeMs }) => ({
        playerId,
        vote,
        didNotVote,
        responseTimeMs,
      })),
    ).toEqual([
      { playerId: anaId, vote: one, didNotVote: null, responseTimeMs: 5000 },
      { playerId: luisId, vote: two, didNotVote: null, responseTimeMs: 5000 },
      { playerId: martaId, vote: null, didNotVote: 'not-answered', responseTimeMs: null },
    ]);
    expect(dilemma!.answers[1]).toMatchObject({
      votePredictions: [
        { playerId: anaId, vote: one },
        { playerId: martaId, vote: one },
      ],
      seal: SEAL,
    });
    expect(dilemma!.reactions).toEqual([
      { playerId: anaId, aboutId: luisId, emoji: '😮', seal: SEAL },
    ]);
  });

  it('should hand over only the likes its players gave to what they played while they did', async () => {
    // Arrange
    const arranged = await playedFirstDilemma();
    await arranged.like('TestAnaIdentity');
    await arranged.like('TestStrangerIdentity');
    arranged.clock.advance(12 * 60 * 60 * 1000);
    await arranged.like('TestLuisIdentity');
    arranged.clock.advance(DAY_MS);

    // Act
    await arranged.deleteClosedRooms.execute();

    // Assert
    expect(arranged.playedGames.rooms[0]![0]!.dilemmas[0]!.likes).toEqual([
      { playerId: arranged.anaId, seal: SEAL },
    ]);
  });

  it('should hand over the games of the room together, with who left before the rematch', async () => {
    // Arrange
    const arranged = await playedFirstDilemma();
    const { roomRepository, gameRepository, clock, roomId, gameId, anaId, luisId, martaId } =
      arranged;
    const game = (await gameRepository.findById(gameId))!;
    const room = (await roomRepository.findById(roomId))!;
    for (const playerId of [anaId, luisId]) room.connect(playerId, `Test${playerId}`, clock.now());
    room.leave(martaId, game.playerIds, clock.now());
    game.stop(anaId, clock.now());
    room.startRematch(anaId, {
      dilemmaIds: game.dilemmas.map(({ dilemmaId }) => dilemmaId),
      playerIds: game.playerIds,
    });
    for (const playerId of [anaId, luisId]) {
      room.disconnect(playerId, `Test${playerId}`, clock.now());
    }
    await gameRepository.save(game);
    await roomRepository.save(room);
    clock.advance(DAY_MS);

    // Act
    await arranged.deleteClosedRooms.execute();

    // Assert
    const [played] = arranged.playedGames.rooms;
    expect(played?.[0]?.players.map(({ identity }) => identity)).toEqual([
      'TestAnaIdentity',
      'TestLuisIdentity',
      'TestMartaIdentity',
    ]);
  });

  it('should hand over the games of the room in the order they were played', async () => {
    // Arrange: the rematch as the first of the ids, which do not tell the order.
    const arranged = await playedFirstDilemma();
    const { gameRepository, clock, gameId } = arranged;
    const first = (await gameRepository.findById(gameId))!.toSnapshot();
    const startedAt = new Date(first.startedAt!.getTime() + 60_000);
    await gameRepository.save(Game.restore({ ...first, id: 'TestRematchId', startedAt }));
    const idsOfRoom = vi
      .spyOn(gameRepository, 'idsOfRoom')
      .mockResolvedValue(['TestRematchId', gameId]);
    clock.advance(DAY_MS);

    // Act
    await arranged.deleteClosedRooms.execute();

    // Assert
    expect(idsOfRoom).toHaveBeenCalled();
    expect(arranged.playedGames.rooms[0]!.map((game) => game.startedAt)).toEqual([
      first.startedAt,
      startedAt,
    ]);
  });

  it('should hand over nobody behind a player who deleted their data', async () => {
    // Arrange
    const arranged = await playedFirstDilemma();
    const game = (await arranged.gameRepository.findById(arranged.gameId))!;
    const room = (await arranged.roomRepository.findById(arranged.roomId))!;
    game.forget(arranged.luisId);
    room.forget('TestLuisIdentity');
    await arranged.gameRepository.save(game);
    await arranged.roomRepository.save(room);
    arranged.clock.advance(DAY_MS);

    // Act
    await arranged.deleteClosedRooms.execute();

    // Assert
    const played = arranged.playedGames.rooms[0]![0]!;
    expect(played.players[1]).toEqual({
      playerId: arranged.luisId,
      identity: null,
      underEighteen: false,
    });
    expect(played.dilemmas[0]!.answers.map(({ playerId }) => playerId)).toEqual([
      arranged.anaId,
      arranged.martaId,
    ]);
    expect(played.dilemmas[0]!.reactions).toEqual([]);
  });

  it('should hand over nothing of a room that revealed no dilemma', async () => {
    // Arrange
    const arranged = await gameInDecisionPhase();
    const playedGames = new InMemoryPlayedGames();
    arranged.clock.advance(DAY_MS);

    // Act
    const { roomIds } = await new DeleteClosedRoomsUseCase({
      roomRepository: arranged.roomRepository,
      gameRepository: arranged.gameRepository,
      likes: new InMemoryDilemmaLikes(),
      playedRooms: playedGames.ofRooms,
      clock: arranged.clock,
    }).execute();

    // Assert
    expect(roomIds).toEqual([arranged.roomId]);
    expect(playedGames.rooms).toEqual([]);
  });
});
