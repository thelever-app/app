import { KeepOrderRandomness } from '../../../domain/test/support/keep-order-randomness.ts';
import { describe, expect, it, vi } from 'vitest';
import { AnswerDilemmaUseCase } from '../../use-cases/answer-dilemma.use-case.ts';
import { GetGameStateUseCase } from '../../use-cases/get-game-state.use-case.ts';
import { GameNotFoundError } from '../../errors/game-not-found.error.ts';
import { RoomNotFoundError } from '../../errors/room-not-found.error.ts';
import { PlayerNotInGameError } from '../../../domain/errors/player-not-in-game.error.ts';
import { Game } from '../../../domain/entities/game.ts';
import { DistributionPredictionVO } from '../../../domain/vos/distribution-prediction.vo.ts';
import type { RoomVariant } from '../../../domain/vos/room-settings.vo.ts';
import { InMemorySentGameRepository } from '../../../adapters/in-memory/in-memory-sent-game-repository.ts';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemorySealProvider } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { FixedIdGenerator } from '../../../domain/test/support/fixed-id-generator.ts';
import { DilemmaNotFoundError } from '../../errors/dilemma-not-found.error.ts';
import { ConnectPlayerUseCase } from '../../use-cases/connect-player.use-case.ts';
import { TEST_DILEMMA_IDS, TEST_OPTION_IDS } from '../support/test-catalog.ts';
import {
  gameInDecisionPhase as sharedGameInDecisionPhase,
  TEST_GAME_SETTINGS,
} from '../support/game-in-decision-phase.ts';

/** Ana hosts a room with Luis and Marta, and the game is in the decision phase; anonymous unless asked. */
async function gameInDecisionPhase(variant: RoomVariant = 'anonymous') {
  const game = await sharedGameInDecisionPhase(new InMemoryPlayerNotifier(), variant);
  return {
    ...game,
    answerDilemma: new AnswerDilemmaUseCase({
      dilemmaCatalog: game.catalog,
      roomRepository: game.roomRepository,
      gameRepository: game.gameRepository,
      notifier: new InMemoryPlayerNotifier(),
      sealProvider: new InMemorySealProvider(),
      clock: game.clock,
    }),
    getGameState: new GetGameStateUseCase(
      game.roomRepository,
      game.gameRepository,
      game.catalog,
      new InMemoryDilemmaLikes(),
      new InMemorySentGameRepository(),
    ),
  };
}

describe('GetGameStateUseCase', () => {
  describe('execute', () => {
    it('should return the game, the player who asks, the code of the room and the content of the dilemmas in order', async () => {
      // Arrange
      const { getGameState, gameId, anaId, luisId, roomRepository, roomId } =
        await gameInDecisionPhase();

      // Act
      const state = await getGameState.execute({ gameId, playerId: luisId, language: 'es' });

      // Assert
      expect(state.gameId).toBe(gameId);
      expect(state.playerId).toBe(luisId);
      expect(state.code).toBe((await roomRepository.findById(roomId))?.code);
      expect(state.dilemmas).toEqual(
        TEST_DILEMMA_IDS.map((dilemmaId) => ({
          dilemmaId,
          text: `TextOf${dilemmaId}`,
          options: TEST_OPTION_IDS.map((optionId) => ({ optionId, text: `TextOf${optionId}` })),
          category: 'life-and-death',
          personInTheGap: null,
          private: false,
        })),
      );
      expect(state.round).toMatchObject({ position: 0, phase: 'decision', revealedBy: null });
      expect(state.hostId).toBe(anaId);
      expect(state.reveal).toBeNull();
      expect(state.playersToPredict).toEqual([]);
    });

    it('should say the ambience the game started with, so a dilemma of it goes to another group with it', async () => {
      // Arrange
      const { getGameState, gameId, luisId } = await gameInDecisionPhase('nominal');

      // Act
      const state = await getGameState.execute({ gameId, playerId: luisId, language: 'es' });

      // Assert
      expect(state.ambience).toBe('classic');
    });

    it('should return every other player to predict in a nominal room', async () => {
      // Arrange
      const { getGameState, gameId, anaId, luisId, martaId } = await gameInDecisionPhase('nominal');

      // Act
      const state = await getGameState.execute({ gameId, playerId: luisId, language: 'es' });

      // Assert
      expect(state.playersToPredict).toEqual([anaId, martaId]);
    });

    it('should return every player with their nickname and avatar, and only how many answered in an anonymous room', async () => {
      // Arrange
      const {
        getGameState,
        answerDilemma,
        roomRepository,
        roomId,
        gameId,
        anaId,
        luisId,
        martaId,
      } = await gameInDecisionPhase();
      const room = await roomRepository.findById(roomId);
      const avatarOf = (playerId: string) => {
        const avatar = room?.players.find(({ id }) => id === playerId)?.avatar;
        return avatar && { face: avatar.face, hair: avatar.hair, color: avatar.color };
      };
      await answerDilemma.execute({
        language: 'es',
        roomId,
        playerId: luisId,
        dilemmaId: 'TestDilemma1',
        vote: 'TestOption',
        ready: true,
      });

      // Act
      const state = await getGameState.execute({ gameId, playerId: anaId, language: 'es' });

      // Assert
      expect(state.players).toEqual([
        {
          playerId: anaId,
          nickname: 'Ana',
          avatar: avatarOf(anaId),
          answered: null,
          connected: false,
          left: false,
        },
        {
          playerId: luisId,
          nickname: 'Luis',
          avatar: avatarOf(luisId),
          answered: null,
          connected: false,
          left: false,
        },
        {
          playerId: martaId,
          nickname: 'Marta',
          avatar: avatarOf(martaId),
          answered: null,
          connected: false,
          left: false,
        },
      ]);
      expect(state.answeredCount).toBe(1);
    });

    it('should return whether each player is connected', async () => {
      // Arrange
      const { getGameState, roomRepository, clock, roomId, gameId, anaId, luisId } =
        await gameInDecisionPhase();
      const connectPlayer = new ConnectPlayerUseCase(
        roomRepository,
        new InMemoryPlayerNotifier(),
        new FixedIdGenerator('TestConnectionId'),
        clock,
      );
      await connectPlayer.execute({ roomId, identity: 'TestLuisIdentity' });

      // Act
      const state = await getGameState.execute({ gameId, playerId: anaId, language: 'es' });

      // Assert
      const connected = state.players.map(({ playerId, connected }) => ({ playerId, connected }));
      expect(connected).toContainEqual({ playerId: luisId, connected: true });
      expect(connected).toContainEqual({ playerId: anaId, connected: false });
    });

    it('should return the version of the game and of the room it was computed from', async () => {
      // Arrange
      const { getGameState, answerDilemma, roomRepository, clock, roomId, gameId, luisId } =
        await gameInDecisionPhase();
      await answerDilemma.execute({
        language: 'es',
        roomId,
        playerId: luisId,
        dilemmaId: 'TestDilemma1',
        vote: 'TestOption',
        ready: true,
      });
      await new ConnectPlayerUseCase(
        roomRepository,
        new InMemoryPlayerNotifier(),
        new FixedIdGenerator('TestConnectionId'),
        clock,
      ).execute({ roomId, identity: 'TestLuisIdentity' });

      // Act
      const state = await getGameState.execute({ gameId, playerId: luisId, language: 'es' });

      // Assert
      expect(state.gameVersion).toBe(2);
      expect(state.roomVersion).toBe((await roomRepository.findById(roomId))?.version);
    });

    it('should return the answers of the player who asks', async () => {
      // Arrange
      const { getGameState, answerDilemma, roomId, gameId, luisId } = await gameInDecisionPhase();
      await answerDilemma.execute({
        language: 'es',
        roomId,
        playerId: luisId,
        dilemmaId: 'TestDilemma1',
        vote: 'TestOption',
        ready: true,
      });

      // Act
      const state = await getGameState.execute({ gameId, playerId: luisId, language: 'es' });

      // Assert
      const evenSplit = DistributionPredictionVO.even(
        state.dilemmas[0]!.options.map(({ optionId }) => optionId),
      ).shares;
      expect(state.answers).toEqual([
        {
          dilemmaId: 'TestDilemma1',
          vote: 'TestOption',
          votePredictions: [],
          distributionPrediction: evenSplit,
          ready: true,
        },
      ]);
    });

    it('should never return the answers of the other players', async () => {
      // Arrange
      const { getGameState, answerDilemma, roomId, gameId, anaId, luisId } =
        await gameInDecisionPhase();
      await answerDilemma.execute({
        language: 'es',
        roomId,
        playerId: luisId,
        dilemmaId: 'TestDilemma1',
        vote: 'TestSecretOption',
        ready: true,
      });

      // Act
      const state = await getGameState.execute({ gameId, playerId: anaId, language: 'es' });

      // Assert
      expect(state.answers).toEqual([]);
      for (const player of state.players) {
        expect(Object.keys(player).sort()).toEqual([
          'answered',
          'avatar',
          'connected',
          'left',
          'nickname',
          'playerId',
        ]);
      }
    });

    it('should throw an error if the game does not exist', async () => {
      // Arrange
      const { getGameState, luisId } = await gameInDecisionPhase();

      // Act & Assert
      await expect(
        getGameState.execute({ gameId: 'TestUnknownGameId', playerId: luisId, language: 'es' }),
      ).rejects.toThrow(GameNotFoundError);
    });

    it('should throw an error if the player is not in the game', async () => {
      // Arrange
      const { getGameState, gameId } = await gameInDecisionPhase();

      // Act & Assert
      await expect(
        getGameState.execute({ gameId, playerId: 'TestStrangerId', language: 'es' }),
      ).rejects.toThrow(PlayerNotInGameError);
    });

    it('should throw an error if a dilemma of the game is no longer in the catalog', async () => {
      // Arrange
      const { getGameState, gameRepository, roomRepository, luisId } = await gameInDecisionPhase();
      const room = (await roomRepository.findById('id-1'))!;
      const game = Game.create(
        {
          roomId: room.id,
          dilemmas: [
            {
              dilemmaId: 'TestGoneDilemma',
              version: 1,
              optionIds: TEST_OPTION_IDS,
              hasGap: false,
              fixedOrder: false,
              origin: 'specific',
              chosenBy: null,
              private: false,
            },
          ],
          settings: TEST_GAME_SETTINGS,
        },
        new FixedIdGenerator('TestGoneGameId'),
      );
      game.start(room.players, new Date(), new KeepOrderRandomness());
      await gameRepository.save(game);

      // Act & Assert
      await expect(
        getGameState.execute({ gameId: game.id, playerId: luisId, language: 'es' }),
      ).rejects.toThrow(DilemmaNotFoundError);
    });

    it('should ask the catalog for the version of each dilemma the game plays', async () => {
      // Arrange
      const { getGameState, gameRepository, roomRepository, luisId } = await gameInDecisionPhase();
      const room = (await roomRepository.findById('id-1'))!;
      const [dilemmaId] = TEST_DILEMMA_IDS;
      const game = Game.create(
        {
          roomId: room.id,
          dilemmas: [
            {
              dilemmaId: dilemmaId!,
              version: 2,
              optionIds: TEST_OPTION_IDS,
              hasGap: false,
              fixedOrder: false,
              origin: 'specific',
              chosenBy: null,
              private: false,
            },
          ],
          settings: TEST_GAME_SETTINGS,
        },
        new FixedIdGenerator('TestLaterVersionGameId'),
      );
      game.start(room.players, new Date(), new KeepOrderRandomness());
      await gameRepository.save(game);

      // Act & Assert: the test catalog only has the first version of its dilemmas.
      await expect(
        getGameState.execute({ gameId: game.id, playerId: luisId, language: 'es' }),
      ).rejects.toThrow(DilemmaNotFoundError);
    });

    it('should mark a private dilemma, and tell in the reveal only who created it that it is theirs', async () => {
      // Arrange: Luis put his private dilemma in the only round, which Ana reveals.
      const { getGameState, gameRepository, roomRepository, anaId, luisId } =
        await gameInDecisionPhase();
      const room = (await roomRepository.findById('id-1'))!;
      const [dilemmaId] = TEST_DILEMMA_IDS;
      const game = Game.create(
        {
          roomId: room.id,
          dilemmas: [
            {
              dilemmaId: dilemmaId!,
              version: 1,
              optionIds: TEST_OPTION_IDS,
              hasGap: false,
              fixedOrder: false,
              origin: 'new',
              chosenBy: luisId,
              private: true,
            },
          ],
          settings: TEST_GAME_SETTINGS,
        },
        new FixedIdGenerator('TestPrivateGameId'),
      );
      game.start(room.players, new Date(), new KeepOrderRandomness());
      game.reveal('time', new Date());
      await gameRepository.save(game);

      // Act
      const forLuis = await getGameState.execute({
        gameId: game.id,
        playerId: luisId,
        language: 'es',
      });
      const forAna = await getGameState.execute({
        gameId: game.id,
        playerId: anaId,
        language: 'es',
      });

      // Assert
      expect(forLuis.reveal).toMatchObject({ private: true, createdByYou: true });
      expect(forAna.reveal).toMatchObject({ private: true, createdByYou: false });
      expect(forAna.dilemmas.map((dilemma) => dilemma.private)).toEqual([true]);
    });

    it('should not mark a private dilemma before its round is revealed', async () => {
      // Arrange: Luis put his private dilemma in the only round, still in its decision phase.
      const { getGameState, gameRepository, roomRepository, anaId, luisId } =
        await gameInDecisionPhase();
      const room = (await roomRepository.findById('id-1'))!;
      const [dilemmaId] = TEST_DILEMMA_IDS;
      const game = Game.create(
        {
          roomId: room.id,
          dilemmas: [
            {
              dilemmaId: dilemmaId!,
              version: 1,
              optionIds: TEST_OPTION_IDS,
              hasGap: false,
              fixedOrder: false,
              origin: 'new',
              chosenBy: luisId,
              private: true,
            },
          ],
          settings: TEST_GAME_SETTINGS,
        },
        new FixedIdGenerator('TestUnrevealedPrivateGameId'),
      );
      game.start(room.players, new Date(), new KeepOrderRandomness());
      await gameRepository.save(game);

      // Act
      const forAna = await getGameState.execute({
        gameId: game.id,
        playerId: anaId,
        language: 'es',
      });

      // Assert
      expect(forAna.dilemmas.map((dilemma) => dilemma.private)).toEqual([false]);
    });

    it('should throw an error if the room of the game does not exist', async () => {
      // Arrange
      const { getGameState, gameRepository, luisId } = await gameInDecisionPhase();
      const orphan = Game.create(
        {
          roomId: 'TestUnknownRoomId',
          dilemmas: TEST_DILEMMA_IDS.map((dilemmaId) => ({
            dilemmaId,
            version: 1,
            optionIds: TEST_OPTION_IDS,
            hasGap: false,
            fixedOrder: false,
            origin: 'specific' as const,
            chosenBy: null,
            private: false,
          })),
          settings: TEST_GAME_SETTINGS,
        },
        new FixedIdGenerator('TestOrphanGameId'),
      );
      await gameRepository.save(orphan);

      // Act & Assert
      await expect(
        getGameState.execute({ gameId: orphan.id, playerId: luisId, language: 'es' }),
      ).rejects.toThrow(RoomNotFoundError);
    });
  });

  describe('executeForEach', () => {
    it('should give each player what execute gives them, reading the game and the room once', async () => {
      // Arrange
      const game = await gameInDecisionPhase('nominal');
      const { getGameState, gameRepository, roomRepository, roomId, gameId, anaId, luisId } = game;
      await game.answerDilemma.execute({
        language: 'es',
        roomId,
        playerId: anaId,
        dilemmaId: 'TestDilemma1',
        vote: 'TestOption',
      });
      const forAna = await getGameState.execute({ gameId, playerId: anaId, language: 'es' });
      const forLuis = await getGameState.execute({ gameId, playerId: luisId, language: 'en' });
      const findGame = vi.spyOn(gameRepository, 'findById');
      const findRoom = vi.spyOn(roomRepository, 'findById');

      // Act
      const views = await getGameState.executeForEach({
        gameId,
        viewers: [
          { playerId: anaId, language: 'es' },
          { playerId: luisId, language: 'en' },
        ],
      });

      // Assert
      expect(views).toEqual(
        new Map([
          [anaId, forAna],
          [luisId, forLuis],
        ]),
      );
      expect(findGame).toHaveBeenCalledOnce();
      expect(findRoom).toHaveBeenCalledOnce();
    });

    it('should leave out whoever is not in the game', async () => {
      // Arrange
      const { getGameState, gameId, anaId } = await gameInDecisionPhase();

      // Act
      const views = await getGameState.executeForEach({
        gameId,
        viewers: [
          { playerId: anaId, language: 'es' },
          { playerId: 'TestStrangerId', language: 'es' },
        ],
      });

      // Assert
      expect([...views.keys()]).toEqual([anaId]);
    });
  });
});
