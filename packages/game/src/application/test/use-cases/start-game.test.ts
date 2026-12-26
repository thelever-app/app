import { InMemoryUsage } from '../../../adapters/in-memory/in-memory-usage.ts';
import { Room } from '../../../domain/entities/room.ts';
import { describe, expect, it, vi } from 'vitest';
import { ChangeRoomSettingsUseCase } from '../../use-cases/change-room-settings.use-case.ts';
import { ChangeRoundsUseCase } from '../../use-cases/change-rounds.use-case.ts';
import { ChooseRoundDilemmaUseCase } from '../../use-cases/choose-round-dilemma.use-case.ts';
import { StartGameUseCase } from '../../use-cases/start-game.use-case.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { DilemmasMissingError } from '../../../domain/errors/dilemmas-missing.error.ts';
import { GameInProgressError } from '../../../domain/errors/game-in-progress.error.ts';
import { NotEnoughPlayersError } from '../../../domain/errors/not-enough-players.error.ts';
import { NotHostError } from '../../../domain/errors/not-host.error.ts';
import type { RoomSettingsChanges, RoundChange } from '../../../domain/entities/room.ts';
import type { Category } from '../../../domain/vos/category.vo.ts';
import { LobbyChangedEvent } from '../../../domain/events/lobby-changed.event.ts';
import { lobbyOfThree } from '../support/game-in-decision-phase.ts';
import {
  CANDIDATES_PER_ROUND,
  dilemma,
  EXPLORATION_SLOTS,
  lobbyCatalog,
} from '../support/test-catalog.ts';

async function arrange() {
  const notifier = new InMemoryPlayerNotifier();
  const lobby = await lobbyOfThree(new InMemoryPlayerNotifier(), lobbyCatalog());
  const startGame = new StartGameUseCase(
    {
      roomRepository: lobby.roomRepository,
      gameRepository: lobby.gameRepository,
      dilemmaCatalog: lobby.catalog,
      notifier,
      idGenerator: lobby.idGenerator,
      randomness: lobby.randomness,
      clock: lobby.clock,
    },
    EXPLORATION_SLOTS,
    CANDIDATES_PER_ROUND,
    new InMemoryUsage(),
  );
  const changeSettings = new ChangeRoomSettingsUseCase(lobby.roomRepository, notifier);
  const changeRounds = new ChangeRoundsUseCase(lobby.roomRepository, notifier);
  const chooseRoundDilemma = new ChooseRoundDilemmaUseCase(
    lobby.roomRepository,
    lobby.catalog,
    notifier,
  );
  /**
   * Ana changes the settings given, then sets the rounds and puts in each specific round the
   * dilemma it names.
   */
  const setUp = async (rounds: readonly RoundSetting[], changes: RoomSettingsChanges = {}) => {
    const { roomId, anaId } = lobby;
    await changeSettings.execute({ roomId, playerId: anaId, changes });
    await changeRounds.execute({
      roomId,
      playerId: anaId,
      rounds: rounds.map((round) => ('dilemmaId' in round ? { origin: 'specific' } : round)),
    });
    const { settings } = (await lobby.roomRepository.findById(roomId))!;
    for (const [index, round] of rounds.entries()) {
      if (!('dilemmaId' in round)) continue;
      await chooseRoundDilemma.execute({
        roomId,
        playerId: anaId,
        roundId: settings.rounds[index]!.id,
        dilemmaId: round.dilemmaId,
      });
    }
  };
  return { ...lobby, notifier, startGame, changeSettings, chooseRoundDilemma, setUp };
}

/** A round as a test sets it: a specific one names the dilemma Ana puts in it. */
type RoundSetting = RoundChange | { readonly origin: 'specific'; readonly dilemmaId: string };

/** That many random rounds from those categories; every one, for null. */
function randomRounds(count: number, categories: readonly Category[] | null = null): RoundChange[] {
  return Array.from({ length: count }, () => ({ origin: 'random', categories }));
}

describe('StartGameUseCase', () => {
  describe('execute', () => {
    it('should save a game in the decision phase with everyone in the room', async () => {
      // Arrange
      const { startGame, gameRepository, roomRepository, roomId, anaId, luisId, martaId } =
        await arrange();

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const game = await gameRepository.findById(gameId);
      expect(game?.roomId).toBe(roomId);
      expect(game?.isInDecisionPhase).toBe(true);
      expect(game?.playerIds).toEqual([anaId, luisId, martaId]);
      expect((await roomRepository.findById(roomId))?.currentGameId).toBe(gameId);
    });

    it('should put the game together from the rounds of the room', async () => {
      // Arrange: life-and-death has eight dilemmas for everyone in the catalog and three new ones.
      const { startGame, setUp, gameRepository, roomId, anaId } = await arrange();
      await setUp(randomRounds(8, ['life-and-death']));

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const game = await gameRepository.findById(gameId);
      const ids = game?.dilemmas.map(({ dilemmaId }) => dilemmaId) ?? [];
      expect(ids).toHaveLength(8);
      expect(ids.filter((id) => id.startsWith('TestNew'))).toHaveLength(2);
      expect(ids).not.toContain('TestCatalog1');
      expect(ids.some((id) => id.startsWith('TestHonesty'))).toBe(false);
      expect(game?.dilemmas.every(({ origin }) => origin === 'random')).toBe(true);
    });

    it('should take the dilemma of a random round from any of its categories, and leave out a round with nothing left', async () => {
      // Arrange: honesty has two dilemmas in the catalog, and justice none.
      const { startGame, setUp, gameRepository, roomId, anaId } = await arrange();
      await setUp(randomRounds(3, ['honesty', 'justice']), { newDilemmas: false });

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const game = await gameRepository.findById(gameId);
      expect(game?.dilemmas.map(({ dilemmaId }) => dilemmaId).sort()).toEqual([
        'TestHonesty1',
        'TestHonesty2',
      ]);
    });

    it('should play the dilemma a player put in its round, with who put it', async () => {
      // Arrange
      const lobby = await arrange();
      const { startGame, setUp, chooseRoundDilemma, gameRepository, roomId, anaId, luisId } = lobby;
      await setUp([...randomRounds(1), { origin: 'new' }, { origin: 'new' }]);
      const [, chosen] = (await lobby.roomRepository.findById(roomId))!.settings.rounds;
      await chooseRoundDilemma.execute({
        roomId,
        playerId: luisId,
        roundId: chosen!.id,
        dilemmaId: 'TestCatalog5',
      });

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const dilemmas = (await gameRepository.findById(gameId))?.dilemmas ?? [];
      expect(dilemmas).toHaveLength(3);
      expect(dilemmas[1]).toMatchObject({
        dilemmaId: 'TestCatalog5',
        origin: 'new',
        chosenBy: luisId,
        private: false,
      });
      expect(dilemmas[2]).toMatchObject({ origin: 'random', chosenBy: null });
    });

    it('should play the private dilemma a player put in its round, as private', async () => {
      // Arrange
      const lobby = await arrange();
      const { startGame, setUp, chooseRoundDilemma, gameRepository, roomId, anaId, luisId } = lobby;
      await setUp([...randomRounds(1), { origin: 'specific' }]);
      const [, chosen] = (await lobby.roomRepository.findById(roomId))!.settings.rounds;
      await chooseRoundDilemma.execute({
        roomId,
        playerId: luisId,
        roundId: chosen!.id,
        dilemmaId: 'TestLuisPrivate1',
      });

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const dilemmas = (await gameRepository.findById(gameId))?.dilemmas ?? [];
      expect(dilemmas[1]).toMatchObject({
        dilemmaId: 'TestLuisPrivate1',
        origin: 'specific',
        chosenBy: luisId,
        private: true,
      });
      expect(dilemmas[0]).toMatchObject({ origin: 'random', private: false });
    });

    describe('with the dilemmas the players put as the catalog has them now', () => {
      /** Luis put his private dilemma in round 2, after a random round 1. */
      async function withTheDilemmaOfLuis() {
        const lobby = await arrange();
        const { setUp, chooseRoundDilemma, roomId, luisId } = lobby;
        await setUp([...randomRounds(1), { origin: 'specific' }]);
        const [, chosen] = (await lobby.roomRepository.findById(roomId))!.settings.rounds;
        await chooseRoundDilemma.execute({
          roomId,
          playerId: luisId,
          roundId: chosen!.id,
          dilemmaId: 'TestLuisPrivate1',
        });
        return lobby;
      }

      it('should play a random dilemma in the round whose dilemma an edit made only for adults', async () => {
        // Arrange
        const { startGame, catalog, gameRepository, roomId, anaId } = await withTheDilemmaOfLuis();
        catalog.add({
          ...dilemma('TestLuisPrivate1'),
          status: 'private',
          creator: 'TestLuisIdentity',
          minimumAge: 18,
        });

        // Act
        const { gameId } = await startGame.execute({ roomId, playerId: anaId });

        // Assert
        const dilemmas = (await gameRepository.findById(gameId))?.dilemmas ?? [];
        expect(dilemmas.map(({ dilemmaId }) => dilemmaId)).not.toContain('TestLuisPrivate1');
        expect(dilemmas[1]).toMatchObject({ origin: 'random', chosenBy: null, private: false });
      });

      it('should play a random dilemma in the round whose dilemma the catalog no longer gives', async () => {
        // Arrange
        const { startGame, setUp, catalog, gameRepository, roomId, anaId } = await arrange();
        await setUp([{ origin: 'specific', dilemmaId: 'TestCatalog3' }]);
        catalog.changeStatus('TestCatalog3', 'hidden-by-reports');

        // Act
        const { gameId } = await startGame.execute({ roomId, playerId: anaId });

        // Assert
        const [first] = (await gameRepository.findById(gameId))?.dilemmas ?? [];
        expect(first).toMatchObject({ origin: 'random' });
        expect(first?.dilemmaId).not.toBe('TestCatalog3');
      });

      it('should play a dilemma still in exploration, as a sent game puts one', async () => {
        // Arrange
        const { startGame, gameRepository, roomRepository, roomId, anaId } = await arrange();
        const room = (await roomRepository.findById(roomId))!;
        room.changeRounds(anaId, [{ origin: 'specific' }]);
        room.chooseRoundDilemma(anaId, room.settings.rounds[0]!.id, {
          dilemmaId: 'TestNew1',
          type: 'standard',
          scale: 'everyday',
          minimumAge: 16,
          hasGap: false,
          compromising: false,
          private: false,
        });
        await roomRepository.save(room);

        // Act
        const { gameId } = await startGame.execute({ roomId, playerId: anaId });

        // Assert
        const [first] = (await gameRepository.findById(gameId))?.dilemmas ?? [];
        expect(first).toMatchObject({ dilemmaId: 'TestNew1', origin: 'specific' });
      });

      it('should play a random dilemma in the round of a private dilemma whose creator left', async () => {
        // Arrange
        const { startGame, gameRepository, roomRepository, clock, roomId, anaId, luisId } =
          await withTheDilemmaOfLuis();
        const room = (await roomRepository.findById(roomId))!;
        room.leave(luisId, [], clock.now());
        await roomRepository.save(room);

        // Act
        const { gameId } = await startGame.execute({ roomId, playerId: anaId });

        // Assert
        const dilemmas = (await gameRepository.findById(gameId))?.dilemmas ?? [];
        expect(dilemmas.map(({ dilemmaId }) => dilemmaId)).not.toContain('TestLuisPrivate1');
      });
    });

    it('should take the dilemmas from every category by default', async () => {
      // Arrange: eleven dilemmas for everyone in the catalog, eight of life-and-death, two of
      // honesty and one of loyalty.
      const { startGame, setUp, gameRepository, roomId, anaId } = await arrange();
      await setUp(randomRounds(12), { newDilemmas: false });

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const ids = (await gameRepository.findById(gameId))?.dilemmas.map(
        ({ dilemmaId }) => dilemmaId,
      );
      expect(ids).toHaveLength(11);
      expect(ids).toEqual(expect.arrayContaining(['TestHonesty1', 'TestHonesty2', 'TestGap1']));
    });

    it('should copy the settings of the room into the game, and the ambience it has', async () => {
      // Arrange
      const { startGame, changeSettings, gameRepository, roomId, anaId } = await arrange();
      await changeSettings.execute({
        roomId,
        playerId: anaId,
        changes: { variant: 'anonymous', timePerDilemmaSeconds: 180 },
      });

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      // Anonymous, the room is no longer classic.
      expect((await gameRepository.findById(gameId))?.settings).toEqual({
        ambience: 'custom',
        variant: 'anonymous',
        dilemmaLanguage: 'es',
        timePerDilemmaSeconds: 180,
      });
    });

    it('should play the specific dilemma of a round in its place, and leave it to this game only', async () => {
      // Arrange
      const { startGame, setUp, gameRepository, roomRepository, roomId, anaId } = await arrange();
      await setUp([...randomRounds(1), { origin: 'specific', dilemmaId: 'TestCatalog5' }]);

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const game = await gameRepository.findById(gameId);
      expect(game?.dilemmas[1]).toMatchObject({
        dilemmaId: 'TestCatalog5',
        origin: 'specific',
        chosenBy: anaId,
      });
      const room = await roomRepository.findById(roomId);
      expect(room?.roundDilemmaIds).toEqual([]);
      expect(room?.settings.rounds[1]).toMatchObject({ origin: 'specific' });
    });

    it('should tell everyone in the room that the game started', async () => {
      // Arrange
      const { startGame, notifier, roomId, anaId, martaId } = await arrange();

      // Act
      await startGame.execute({ roomId, playerId: anaId });

      // Assert
      expect(notifier.receivedBy(martaId)).toEqual([
        new LobbyChangedEvent(roomId, 'game-started', 3),
      ]);
    });

    it('should not start, nor save any game, if a player who is not the host tries', async () => {
      // Arrange
      const { startGame, roomId, luisId, roomRepository } = await arrange();

      // Act & Assert
      await expect(startGame.execute({ roomId, playerId: luisId })).rejects.toThrow(NotHostError);
      expect((await roomRepository.findById(roomId))?.isInLobby).toBe(true);
    });

    it('should not start a second game while one is in progress', async () => {
      // Arrange
      const { startGame, roomId, anaId } = await arrange();
      await startGame.execute({ roomId, playerId: anaId });

      // Act & Assert
      await expect(startGame.execute({ roomId, playerId: anaId })).rejects.toThrow(
        GameInProgressError,
      );
    });

    it('should not start with fewer players than the room needs', async () => {
      // Arrange: Luis and Marta were expelled, so Ana is alone in a nominal room.
      const lobby = await arrange();
      const room = (await lobby.roomRepository.findById(lobby.roomId))!;
      room.expel(lobby.anaId, lobby.luisId);
      room.expel(lobby.anaId, lobby.martaId);
      await lobby.roomRepository.save(room);

      // Act & Assert
      await expect(
        lobby.startGame.execute({ roomId: lobby.roomId, playerId: lobby.anaId }),
      ).rejects.toThrow(NotEnoughPlayersError);
    });

    it('should not look for any dilemma before knowing the game can start', async () => {
      // Arrange
      const { startGame, catalog, roomId, luisId } = await arrange();
      const search = vi.spyOn(catalog, 'search');

      // Act & Assert
      await expect(startGame.execute({ roomId, playerId: luisId })).rejects.toThrow(NotHostError);
      expect(search).not.toHaveBeenCalled();
    });

    it('should not look for candidates when every round has its dilemma', async () => {
      // Arrange
      const { startGame, setUp, catalog, roomId, anaId } = await arrange();
      await setUp([{ origin: 'specific', dilemmaId: 'TestCatalog3' }]);
      const findCandidates = vi.spyOn(catalog, 'findCandidates');

      // Act
      await startGame.execute({ roomId, playerId: anaId });

      // Assert
      expect(findCandidates).not.toHaveBeenCalled();
    });

    it.each([
      ['nominal', true],
      ['anonymous', false],
    ] as const)(
      'should play a dilemma with the gap in a %s room of three only if it has the players it needs: %s',
      async (variant, played) => {
        // Arrange
        const { startGame, setUp, gameRepository, roomId, anaId } = await arrange();
        await setUp([{ origin: 'specific', dilemmaId: 'TestGap1' }], {
          variant,
          newDilemmas: false,
        });

        // Act
        const { gameId } = await startGame.execute({ roomId, playerId: anaId });

        // Assert
        const [first] = (await gameRepository.findById(gameId))?.dilemmas ?? [];
        expect(first?.dilemmaId === 'TestGap1').toBe(played);
        expect(first?.origin).toBe(played ? 'specific' : 'random');
      },
    );

    it('should draw first the dilemmas nobody in the room has played', async () => {
      // Arrange: Luis played four of the eight dilemmas of life-and-death for everyone.
      const lobby = await arrange();
      const { startGame, setUp, gameRepository, roomRepository, roomId, anaId } = lobby;
      const played = ['TestCatalog3', 'TestCatalog4', 'TestCatalog5', 'TestCatalog6'];
      const room = (await roomRepository.findById(roomId))!;
      const luis = room.playerWith('TestLuisIdentity')!;
      room.join(
        {
          underEighteen: false,
          nickname: luis.nickname,
          identity: luis.identity,
          avatar: luis.avatar,
          playedDilemmaIds: played,
        },
        lobby.idGenerator,
        lobby.clock.now(),
      );
      await roomRepository.save(room);
      await setUp(randomRounds(4, ['life-and-death']), { newDilemmas: false });

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const ids = (await gameRepository.findById(gameId))?.dilemmas.map(
        ({ dilemmaId }) => dilemmaId,
      );
      expect([...(ids ?? [])].sort()).toEqual([
        'TestCatalog10',
        'TestCatalog7',
        'TestCatalog8',
        'TestCatalog9',
      ]);
    });

    it('should play from every category the rounds of a rematch beyond what their categories have left', async () => {
      // Arrange: honesty has two dilemmas, and the room played one of them in its game before.
      const { startGame, setUp, gameRepository, roomRepository, roomId, anaId } = await arrange();
      await setUp(randomRounds(2, ['honesty']), { newDilemmas: false });
      const room = (await roomRepository.findById(roomId))!;
      await roomRepository.save(
        Room.restore({ ...room.toSnapshot(), playedDilemmaIds: ['TestHonesty1'] }),
      );

      // Act
      const { gameId } = await startGame.execute({ roomId, playerId: anaId });

      // Assert
      const ids = (await gameRepository.findById(gameId))?.dilemmas.map(
        ({ dilemmaId }) => dilemmaId,
      );
      expect(ids).toHaveLength(2);
      expect(ids).toContain('TestHonesty2');
      expect(ids).not.toContain('TestHonesty1');
    });

    it('should draw a few candidates for each round, never the dilemmas the rounds already play', async () => {
      // Arrange
      const { startGame, setUp, catalog, roomId, anaId } = await arrange();
      await setUp(
        [...randomRounds(2, ['life-and-death']), { origin: 'specific', dilemmaId: 'TestCatalog3' }],
        { newDilemmas: false },
      );
      const findCandidates = vi.spyOn(catalog, 'findCandidates');

      // Act
      await startGame.execute({ roomId, playerId: anaId });

      // Assert
      expect(findCandidates).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          categories: ['life-and-death'],
          count: 2 * CANDIDATES_PER_ROUND,
          excludedIds: ['TestCatalog3'],
          playedBy: [],
          includeGap: true,
          content: { age: 'any', compromising: 'any' },
        }),
      );
    });

    it('should draw the candidates of each content apart, and those of any content for them too', async () => {
      // Arrange
      const { startGame, setUp, catalog, roomId, anaId } = await arrange();
      await setUp(
        [
          ...randomRounds(4, ['life-and-death']),
          {
            id: 5,
            origin: 'random',
            categories: ['life-and-death'],
            content: { age: 'adults-only', compromising: 'any' },
          },
          {
            id: 6,
            origin: 'random',
            categories: ['life-and-death'],
            content: { age: 'adults-only', compromising: 'any' },
          },
        ],
        { adultsOnly: true, newDilemmas: false },
      );
      const findCandidates = vi.spyOn(catalog, 'findCandidates');

      // Act
      await startGame.execute({ roomId, playerId: anaId });

      // Assert
      expect(findCandidates).toHaveBeenCalledWith(
        expect.objectContaining({
          count: 6 * CANDIDATES_PER_ROUND,
          content: { age: 'any', compromising: 'any' },
        }),
      );
      expect(findCandidates).toHaveBeenCalledWith(
        expect.objectContaining({
          count: 2 * CANDIDATES_PER_ROUND,
          content: { age: 'adults-only', compromising: 'any' },
        }),
      );
    });

    it('should not draw a dilemma with the gap for a room without the players it needs', async () => {
      // Arrange: an anonymous room of three.
      const { startGame, setUp, catalog, roomId, anaId } = await arrange();
      await setUp(randomRounds(1), { variant: 'anonymous', newDilemmas: false });
      const findCandidates = vi.spyOn(catalog, 'findCandidates');

      // Act
      await startGame.execute({ roomId, playerId: anaId });

      // Assert
      expect(findCandidates).toHaveBeenCalledWith(expect.objectContaining({ includeGap: false }));
    });

    it('should never draw a compromising dilemma', async () => {
      // Arrange: love-and-relationships has only a compromising dilemma.
      const { startGame, setUp, roomId, anaId } = await arrange();
      await setUp(randomRounds(8, ['love-and-relationships']));

      // Act & Assert
      await expect(startGame.execute({ roomId, playerId: anaId })).rejects.toThrow(
        DilemmasMissingError,
      );
    });

    it('should not start a game without dilemmas, in categories that have none for the room', async () => {
      // Arrange
      const { startGame, setUp, roomId, anaId, roomRepository } = await arrange();
      await setUp(randomRounds(8, ['justice']));

      // Act & Assert
      await expect(startGame.execute({ roomId, playerId: anaId })).rejects.toThrow(
        DilemmasMissingError,
      );
      expect((await roomRepository.findById(roomId))?.isInLobby).toBe(true);
    });
  });
});
