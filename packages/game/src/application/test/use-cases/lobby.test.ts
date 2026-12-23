import { InMemoryUsage } from '../../../adapters/in-memory/in-memory-usage.ts';
import { InMemorySealProvider } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { describe, expect, it, vi } from 'vitest';
import { ChangeProfileUseCase } from '../../use-cases/change-profile.use-case.ts';
import { ChangeRoomSettingsUseCase } from '../../use-cases/change-room-settings.use-case.ts';
import { ChangeRoundsUseCase } from '../../use-cases/change-rounds.use-case.ts';
import { ExpelPlayerUseCase } from '../../use-cases/expel-player.use-case.ts';
import { GetRoomPreviewUseCase } from '../../use-cases/get-room-preview.use-case.ts';
import { GetRoomStateUseCase } from '../../use-cases/get-room-state.use-case.ts';
import { JoinRoomUseCase } from '../../use-cases/join-room.use-case.ts';
import { ChooseRoundDilemmaUseCase } from '../../use-cases/choose-round-dilemma.use-case.ts';
import { ClearRoundDilemmaUseCase } from '../../use-cases/clear-round-dilemma.use-case.ts';
import { EmptyRoundsWithUseCase } from '../../use-cases/empty-rounds-with.use-case.ts';
import { AnyDilemmaInPlayUseCase } from '../../use-cases/any-dilemma-in-play.use-case.ts';
import {
  SEARCH_PAGE_SIZE,
  SearchDilemmasUseCase,
} from '../../use-cases/search-dilemmas.use-case.ts';
import { DilemmaNotFoundError } from '../../errors/dilemma-not-found.error.ts';
import { RoomCodeNotFoundError } from '../../errors/room-code-not-found.error.ts';
import { RoomNotFoundError } from '../../errors/room-not-found.error.ts';
import { IdentityNotInRoomError } from '../../errors/identity-not-in-room.error.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { NicknameAndAvatarTakenError } from '../../../domain/errors/nickname-and-avatar-taken.error.ts';
import { DilemmaNotSuitableError } from '../../../domain/errors/dilemma-not-suitable.error.ts';
import { NotChooserError } from '../../../domain/errors/not-chooser.error.ts';
import { NotHostError } from '../../../domain/errors/not-host.error.ts';
import { PlayerNotInRoomError } from '../../../domain/errors/player-not-in-room.error.ts';
import { RoundOfAnotherPlayerError } from '../../../domain/errors/round-of-another-player.error.ts';
import { LobbyChangedEvent } from '../../../domain/events/lobby-changed.event.ts';
import { FixedRandomness } from '../../../domain/test/support/fixed-randomness.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { CLOSES_WITH_NOBODY_CONNECTED_AFTER_MS, Room } from '../../../domain/entities/room.ts';
import { lobbyOfThree } from '../support/game-in-decision-phase.ts';
import { lobbyCatalog, testCatalogWithEnglishFor } from '../support/test-catalog.ts';
import { InMemoryDilemmaCatalog } from '../../../adapters/in-memory/in-memory-dilemma-catalog.ts';
import { InMemoryHistoryRepository } from '../../../adapters/in-memory/in-memory-history-repository.ts';

/** The lobby of three, with a catalog to search and add from, and every lobby use case. */
async function arrange() {
  const notifier = new InMemoryPlayerNotifier();
  const lobby = await lobbyOfThree(new InMemoryPlayerNotifier(), lobbyCatalog());
  const { roomRepository, catalog } = lobby;
  const changeRounds = new ChangeRoundsUseCase(roomRepository, notifier);
  return {
    ...lobby,
    notifier,
    changeSettings: new ChangeRoomSettingsUseCase(roomRepository, notifier),
    changeRounds,
    /** Round 1 random and round 2 specific, without a dilemma. */
    leaveARoundToFill: () =>
      changeRounds.execute({
        roomId: lobby.roomId,
        playerId: lobby.anaId,
        rounds: [
          {
            id: 1,
            origin: 'random',
            categories: null,
            content: { age: 'any', compromising: 'any' },
          },
          { id: 2, origin: 'specific' },
        ],
      }),
    changeProfile: new ChangeProfileUseCase(roomRepository, notifier),
    chooseRoundDilemma: new ChooseRoundDilemmaUseCase(roomRepository, catalog, notifier),
    clearRoundDilemma: new ClearRoundDilemmaUseCase(roomRepository, notifier),
    expelPlayer: new ExpelPlayerUseCase(roomRepository, notifier),
    searchDilemmas: new SearchDilemmasUseCase(roomRepository, catalog),
    getRoomPreview: new GetRoomPreviewUseCase(roomRepository, new FixedRandomness(), lobby.clock),
    joinRoom: new JoinRoomUseCase(
      { sealProvider: new InMemorySealProvider(), ...lobby, notifier },
      new InMemoryUsage(),
    ),
    getRoomState: new GetRoomStateUseCase(roomRepository, catalog),
    emptyRoundsWith: new EmptyRoundsWithUseCase(roomRepository, notifier),
    anyDilemmaInPlay: new AnyDilemmaInPlayUseCase(
      roomRepository,
      lobby.gameRepository,
      lobby.clock,
    ),
  };
}

describe('GetRoomPreviewUseCase', () => {
  it('should show whose room it is and its type, from its code', async () => {
    // Arrange
    const { getRoomPreview, roomRepository, roomId } = await arrange();
    const { code } = (await roomRepository.findById(roomId))!;

    // Act
    const preview = await getRoomPreview.execute({
      code: code.toLowerCase(),
      identity: 'TestPabloIdentity',
    });

    // Assert
    expect(preview).toMatchObject({
      roomId,
      ambience: 'classic',
      hostNickname: 'Ana',
      variant: 'nominal',
      adultsOnly: false,
      compromisingDilemmas: false,
    });
  });

  it('should show the nickname and the avatar of everyone inside, in the order they came in', async () => {
    // Arrange
    const { getRoomPreview, roomRepository, roomId } = await arrange();
    const { code } = (await roomRepository.findById(roomId))!;

    // Act
    const { players } = await getRoomPreview.execute({ code, identity: 'TestPabloIdentity' });

    // Assert
    expect(players).toEqual([
      { nickname: 'Ana', avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' } },
      { nickname: 'Luis', avatar: { face: 'face-02', hair: 'hair-02', color: 'turquoise' } },
      { nickname: 'Marta', avatar: { face: 'face-03', hair: 'hair-03', color: 'cinnamon' } },
    ]);
  });

  it('should leave out the player of whoever asks, who is already inside', async () => {
    // Arrange
    const { getRoomPreview, roomRepository, roomId } = await arrange();
    const { code } = (await roomRepository.findById(roomId))!;

    // Act
    const { players } = await getRoomPreview.execute({ code, identity: 'TestLuisIdentity' });

    // Assert
    expect(players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Marta']);
  });

  it('should suggest, at random, an avatar nobody inside has', async () => {
    // Arrange: Ana wears the first avatar, so the free ones start at the second.
    const { roomRepository, roomId, clock } = await arrange();
    const { code } = (await roomRepository.findById(roomId))!;
    const getRoomPreview = new GetRoomPreviewUseCase(roomRepository, new FixedRandomness(0), clock);

    // Act
    const { suggestedAvatar } = await getRoomPreview.execute({
      code,
      identity: 'TestPabloIdentity',
    });

    // Assert
    const [, second] = AvatarVO.all();
    expect(suggestedAvatar).toEqual({
      face: second?.face,
      hair: second?.hair,
      color: second?.color,
    });
  });

  it('should throw an error if no open room has that code', async () => {
    // Arrange
    const { getRoomPreview } = await arrange();

    // Act & Assert
    await expect(
      getRoomPreview.execute({ code: 'ZZZZZ', identity: 'TestPabloIdentity' }),
    ).rejects.toThrow(RoomCodeNotFoundError);
  });
});

describe('ChangeProfileUseCase', () => {
  it('should save the new nickname and avatar and tell everyone in the room', async () => {
    // Arrange
    const { changeProfile, notifier, roomRepository, roomId, luisId, martaId } = await arrange();

    // Act
    await changeProfile.execute({
      roomId,
      playerId: luisId,
      nickname: 'Lucho',
      face: 'face-12',
      hair: 'hair-12',
      color: 'pink',
    });

    // Assert
    const luis = (await roomRepository.findById(roomId))?.players.find(({ id }) => id === luisId);
    expect(luis?.nickname).toBe('Lucho');
    expect(luis?.avatar).toMatchObject({ face: 'face-12', hair: 'hair-12', color: 'pink' });
    expect(notifier.receivedBy(martaId)).toEqual([
      new LobbyChangedEvent(roomId, 'profile-changed', 3),
    ]);
  });

  it('should let a player take the avatar of someone with another nickname', async () => {
    // Arrange
    const { changeProfile, roomRepository, roomId, luisId } = await arrange();

    // Act
    await changeProfile.execute({
      roomId,
      playerId: luisId,
      nickname: 'Luis',
      face: 'face-01',
      hair: 'hair-01',
      color: 'mustard',
    });

    // Assert
    const luis = (await roomRepository.findById(roomId))?.players.find(({ id }) => id === luisId);
    expect(luis?.avatar).toMatchObject({ face: 'face-01', hair: 'hair-01', color: 'mustard' });
  });

  it('should throw an error if someone with the same nickname has that avatar', async () => {
    // Arrange: a second Ana joins, and tries to take the avatar of the first one.
    const { changeProfile, joinRoom, roomId } = await arrange();
    const { playerId } = await joinRoom.execute({
      roomId,
      nickname: 'ana',
      identity: 'TestOtherAnaIdentity',
      avatar: { face: 'face-04', hair: 'hair-04', color: 'lilac' },
    });

    // Act & Assert
    await expect(
      changeProfile.execute({
        roomId,
        playerId,
        nickname: 'ana',
        face: 'face-01',
        hair: 'hair-01',
        color: 'mustard',
      }),
    ).rejects.toThrow(NicknameAndAvatarTakenError);
  });
});

describe('ChangeRoomSettingsUseCase', () => {
  it('should save the settings the host changes and tell everyone in the room', async () => {
    // Arrange
    const { changeSettings, notifier, roomRepository, roomId, anaId, luisId } = await arrange();

    // Act
    await changeSettings.execute({
      roomId,
      playerId: anaId,
      changes: { variant: 'anonymous', timePerDilemmaSeconds: 90 },
    });

    // Assert
    const { settings } = (await roomRepository.findById(roomId))!;
    expect(settings.variant).toBe('anonymous');
    expect(settings.timePerDilemmaSeconds).toBe(90);
    expect(settings.rounds).toHaveLength(8);
    expect(notifier.receivedBy(luisId)).toEqual([
      new LobbyChangedEvent(roomId, 'settings-changed', 3),
    ]);
  });

  it('should throw an error if a player who is not the host tries', async () => {
    // Arrange
    const { changeSettings, roomId, luisId } = await arrange();

    // Act & Assert
    await expect(
      changeSettings.execute({ roomId, playerId: luisId, changes: { variant: 'anonymous' } }),
    ).rejects.toThrow(NotHostError);
  });

  it('should throw an error if the room does not exist', async () => {
    // Arrange
    const { changeSettings, anaId } = await arrange();

    // Act & Assert
    await expect(
      changeSettings.execute({ roomId: 'TestUnknownId', playerId: anaId, changes: {} }),
    ).rejects.toThrow(RoomNotFoundError);
  });
});

describe('ChangeRoundsUseCase', () => {
  it('should save the rounds any player sets and tell everyone in the room', async () => {
    // Arrange
    const { changeRounds, notifier, roomRepository, roomId, anaId, luisId } = await arrange();

    // Act
    await changeRounds.execute({
      roomId,
      playerId: luisId,
      rounds: [
        {
          origin: 'random',
          categories: ['honesty', 'loyalty'],
          content: { age: 'any', compromising: 'any' },
        },
        { origin: 'specific' },
        { origin: 'new' },
      ],
    });

    // Assert
    const { settings } = (await roomRepository.findById(roomId))!;
    expect(settings.rounds).toEqual([
      {
        id: 9,
        origin: 'random',
        categories: ['honesty', 'loyalty'],
        content: { age: 'any', compromising: 'any' },
      },
      { id: 10, origin: 'specific' },
      { id: 11, origin: 'new' },
    ]);
    expect(notifier.receivedBy(anaId)).toEqual([
      new LobbyChangedEvent(roomId, 'settings-changed', 3),
    ]);
  });

  it('should throw an error if a player removes a round with the dilemma of another', async () => {
    // Arrange
    const lobby = await arrange();
    const { leaveARoundToFill, chooseRoundDilemma, changeRounds, roomRepository } = lobby;
    const { roomId, luisId, martaId } = lobby;
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestCatalog5',
    });

    // Act
    const byMarta = changeRounds.execute({
      roomId,
      playerId: martaId,
      rounds: [
        { id: 1, origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
      ],
    });

    // Assert
    await expect(byMarta).rejects.toThrow(RoundOfAnotherPlayerError);
    const room = (await roomRepository.findById(roomId))!;
    expect(room.settings.rounds).toHaveLength(2);
    expect(room.chosenDilemmas.map(({ roundId }) => roundId)).toEqual([2]);
  });

  it('should throw an error if the room does not exist', async () => {
    // Arrange
    const { changeRounds, luisId } = await arrange();

    // Act & Assert
    await expect(
      changeRounds.execute({ roomId: 'TestUnknownId', playerId: luisId, rounds: [] }),
    ).rejects.toThrow(RoomNotFoundError);
  });
});

describe('ChooseRoundDilemmaUseCase and ClearRoundDilemmaUseCase', () => {
  it('should keep a dilemma of the catalog a player puts in a round, and let them take it out', async () => {
    // Arrange
    const lobby = await arrange();
    const { leaveARoundToFill, chooseRoundDilemma, clearRoundDilemma, roomRepository } = lobby;
    const { roomId, anaId, luisId, martaId, notifier } = lobby;
    await leaveARoundToFill();

    // Act
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestCatalog5',
    });
    const chosen = (await roomRepository.findById(roomId))?.chosenDilemmas;
    const byMarta = clearRoundDilemma.execute({ roomId, playerId: martaId, roundId: 2 });
    await expect(byMarta).rejects.toThrow(NotChooserError);
    await clearRoundDilemma.execute({ roomId, playerId: luisId, roundId: 2 });

    // Assert
    expect(chosen).toEqual([
      {
        dilemmaId: 'TestCatalog5',
        type: 'standard',
        scale: 'everyday',
        hasGap: false,
        minimumAge: 16,
        compromising: false,
        private: false,
        roundId: 2,
        playerId: luisId,
      },
    ]);
    expect((await roomRepository.findById(roomId))?.chosenDilemmas).toEqual([]);
    expect(notifier.receivedBy(anaId).map(({ type }) => type)).toEqual([
      'LobbyChanged',
      'LobbyChanged',
      'LobbyChanged',
    ]);
  });

  it('should let the host empty a round with the dilemma of another player', async () => {
    // Arrange
    const lobby = await arrange();
    const { leaveARoundToFill, chooseRoundDilemma, clearRoundDilemma, roomRepository } = lobby;
    const { roomId, anaId, luisId } = lobby;
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestCatalog5',
    });

    // Act
    await clearRoundDilemma.execute({ roomId, playerId: anaId, roundId: 2 });

    // Assert
    const room = (await roomRepository.findById(roomId))!;
    expect(room.chosenDilemmas).toEqual([]);
    expect(room.settings.rounds[1]).toEqual({ id: 2, origin: 'specific' });
  });

  it('should let a player put one of their own private dilemmas in a round', async () => {
    // Arrange
    const { leaveARoundToFill, chooseRoundDilemma, roomRepository, roomId, luisId } =
      await arrange();
    await leaveARoundToFill();

    // Act
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestLuisPrivate1',
    });

    // Assert
    expect((await roomRepository.findById(roomId))?.chosenDilemmas).toEqual([
      {
        dilemmaId: 'TestLuisPrivate1',
        type: 'standard',
        scale: 'everyday',
        hasGap: false,
        minimumAge: 16,
        compromising: false,
        private: true,
        roundId: 2,
        playerId: luisId,
      },
    ]);
  });

  it('should throw an error if a player puts the private dilemma of another', async () => {
    // Arrange
    const { leaveARoundToFill, chooseRoundDilemma, roomRepository, roomId, martaId } =
      await arrange();
    await leaveARoundToFill();

    // Act
    const byMarta = chooseRoundDilemma.execute({
      roomId,
      playerId: martaId,
      roundId: 2,
      dilemmaId: 'TestLuisPrivate1',
    });

    // Assert
    await expect(byMarta).rejects.toThrow(DilemmaNotFoundError);
    expect((await roomRepository.findById(roomId))?.chosenDilemmas).toEqual([]);
  });

  it('should put a dilemma still in exploration, which its creator finds among theirs', async () => {
    // Arrange
    const { leaveARoundToFill, chooseRoundDilemma, roomRepository, roomId, luisId } =
      await arrange();
    await leaveARoundToFill();

    // Act
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestNew1',
    });

    // Assert
    expect((await roomRepository.findById(roomId))?.chosenDilemmas).toEqual([
      expect.objectContaining({ dilemmaId: 'TestNew1', private: false, roundId: 2 }),
    ]);
  });

  it.each([
    {
      case: 'that does not suit the room',
      dilemmaId: 'TestCatalog2',
      error: DilemmaNotSuitableError,
    },
    {
      case: 'that is compromising',
      dilemmaId: 'TestCompromising1',
      error: DilemmaNotSuitableError,
    },
    {
      case: 'that does not exist',
      dilemmaId: 'TestUnknown1',
      error: DilemmaNotFoundError,
    },
  ])('should throw an error for a dilemma $case', async ({ dilemmaId, error }) => {
    // Arrange
    const { leaveARoundToFill, chooseRoundDilemma, roomId, luisId } = await arrange();
    await leaveARoundToFill();

    // Act & Assert
    await expect(
      chooseRoundDilemma.execute({ roomId, playerId: luisId, roundId: 2, dilemmaId }),
    ).rejects.toThrow(error);
  });
});

describe('ExpelPlayerUseCase', () => {
  it('should take the player out and tell the room and the expelled player', async () => {
    // Arrange
    const { expelPlayer, notifier, roomRepository, roomId, anaId, martaId } = await arrange();

    // Act
    await expelPlayer.execute({ roomId, playerId: anaId, expelledPlayerId: martaId });

    // Assert
    expect((await roomRepository.findById(roomId))?.hasPlayer(martaId)).toBe(false);
    const event = new LobbyChangedEvent(roomId, 'player-expelled', 3);
    expect(notifier.receivedBy(anaId)).toEqual([event]);
    expect(notifier.receivedBy(martaId)).toEqual([event]);
  });

  it('should record who the expelled player was, for the history of the games they played', async () => {
    // Arrange
    const { roomRepository, notifier, roomId, anaId, martaId } = await arrange();
    const history = new InMemoryHistoryRepository();
    const expelPlayer = new ExpelPlayerUseCase(roomRepository, notifier, history);

    // Act
    await expelPlayer.execute({ roomId, playerId: anaId, expelledPlayerId: martaId });

    // Assert
    await history.forget('TestMartaIdentity', []);
    expect(await history.forgottenAmong([martaId])).toEqual([martaId]);
  });
});

describe('SearchDilemmasUseCase', () => {
  it('should find only dilemmas of the catalog that suit the room', async () => {
    // Arrange
    const { searchDilemmas, roomId } = await arrange();

    // Act
    const { dilemmas: found } = await searchDilemmas.execute({
      roomId,
      identity: 'TestLuisIdentity',
    });

    // Assert
    const ids = found.map(({ dilemmaId }) => dilemmaId);
    expect(ids).not.toContain('TestCatalog1');
    expect(ids).not.toContain('TestNew1');
    expect(ids).not.toContain('TestCompromising1');
    expect(found.every(({ minimumAge }) => minimumAge === 16)).toBe(true);
  });

  it('should find the dilemmas with what is searched, also those for adults in a room for adults', async () => {
    // Arrange
    const { searchDilemmas, changeSettings, roomId, anaId } = await arrange();
    await changeSettings.execute({ roomId, playerId: anaId, changes: { adultsOnly: true } });

    // Act
    const { dilemmas: all } = await searchDilemmas.execute({ roomId, identity: 'TestAnaIdentity' });
    const { dilemmas: family } = await searchDilemmas.execute({
      roomId,
      identity: 'TestAnaIdentity',
      text: 'family',
    });

    // Assert
    expect(all.map(({ dilemmaId }) => dilemmaId)).toContain('TestCatalog1');
    expect(family.map(({ dilemmaId }) => dilemmaId)).toEqual([
      'TestCatalog3',
      'TestCatalog4',
      'TestCatalog5',
    ]);
  });

  it('should find only the dilemmas of the category given', async () => {
    // Arrange
    const { searchDilemmas, roomId } = await arrange();

    // Act
    const { dilemmas: found } = await searchDilemmas.execute({
      roomId,
      identity: 'TestAnaIdentity',
      category: 'honesty',
    });

    // Assert
    expect(found.map(({ dilemmaId }) => dilemmaId)).toEqual(['TestHonesty1', 'TestHonesty2']);
  });

  it('should give the dilemmas twenty at a time, and the next twenty after them', async () => {
    // Arrange
    const twentyFive = new InMemoryDilemmaCatalog(
      Array.from({ length: 25 }, (_, index) => ({
        dilemmaId: `TestDilemma${String(index + 1).padStart(2, '0')}`,
        text: `TextOf${index + 1}`,
        options: [
          { optionId: 'TestOption', text: 'TestOptionText' },
          { optionId: 'TestOtherOption', text: 'TestOtherOptionText' },
        ],
      })),
    );
    const { roomRepository, roomId } = await lobbyOfThree(new InMemoryPlayerNotifier(), twentyFive);
    const searchDilemmas = new SearchDilemmasUseCase(roomRepository, twentyFive);

    // Act
    const first = await searchDilemmas.execute({ roomId, identity: 'TestAnaIdentity' });
    const second = await searchDilemmas.execute({
      roomId,
      identity: 'TestAnaIdentity',
      after: first.next!,
    });

    // Assert
    expect(first.dilemmas).toHaveLength(SEARCH_PAGE_SIZE);
    expect(second.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual([
      'TestDilemma21',
      'TestDilemma22',
      'TestDilemma23',
      'TestDilemma24',
      'TestDilemma25',
    ]);
    expect(second.next).toBeUndefined();
  });

  it('should go on to the next page when every dilemma of one was played in the room', async () => {
    // Arrange
    const twentyFive = new InMemoryDilemmaCatalog(
      Array.from({ length: 25 }, (_, index) => ({
        dilemmaId: `TestDilemma${String(index + 1).padStart(2, '0')}`,
        text: `TextOf${index + 1}`,
        options: [
          { optionId: 'TestOption', text: 'TestOptionText' },
          { optionId: 'TestOtherOption', text: 'TestOtherOptionText' },
        ],
      })),
    );
    const { roomRepository, roomId } = await lobbyOfThree(new InMemoryPlayerNotifier(), twentyFive);
    const room = (await roomRepository.findById(roomId))!;
    await roomRepository.save(
      Room.restore({
        ...room.toSnapshot(),
        playedDilemmaIds: Array.from(
          { length: 20 },
          (_, index) => `TestDilemma${String(index + 1).padStart(2, '0')}`,
        ),
      }),
    );
    const searchDilemmas = new SearchDilemmasUseCase(roomRepository, twentyFive);

    // Act
    const found = await searchDilemmas.execute({ roomId, identity: 'TestAnaIdentity' });

    // Assert
    expect(found.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual([
      'TestDilemma21',
      'TestDilemma22',
      'TestDilemma23',
      'TestDilemma24',
      'TestDilemma25',
    ]);
    expect(found.next).toBeUndefined();
  });

  it('should throw an error if whoever searches is not in the room', async () => {
    // Arrange
    const { searchDilemmas, roomId } = await arrange();

    // Act & Assert
    await expect(
      searchDilemmas.execute({ roomId, identity: 'TestStrangerIdentity' }),
    ).rejects.toThrow(IdentityNotInRoomError);
  });
});

describe('GetRoomStateUseCase', () => {
  it('should mark in the lobby of a rematch the rounds beyond the dilemmas their categories have left', async () => {
    // Arrange: honesty has two dilemmas, and the room played one of them in its game before.
    const { getRoomState, changeSettings, changeRounds, roomRepository, roomId, anaId } =
      await arrange();
    await changeSettings.execute({ roomId, playerId: anaId, changes: { newDilemmas: false } });
    await changeRounds.execute({
      roomId,
      playerId: anaId,
      rounds: [
        {
          origin: 'random',
          categories: ['honesty'],
          content: { age: 'any', compromising: 'any' },
        },
        {
          origin: 'random',
          categories: ['honesty'],
          content: { age: 'any', compromising: 'any' },
        },
      ],
    });
    const room = (await roomRepository.findById(roomId))!;
    await roomRepository.save(
      Room.restore({ ...room.toSnapshot(), playedDilemmaIds: ['TestHonesty1'] }),
    );

    // Act
    const { rounds } = await getRoomState.execute({ roomId, playerId: anaId, language: 'es' });

    // Assert
    expect(rounds.map((round) => round.origin === 'random' && round.withoutNewDilemmas)).toEqual([
      false,
      true,
    ]);
  });

  it('should give who put the dilemma of a round its text in their language, if it has a translation into it', async () => {
    // Arrange
    const lobby = await lobbyOfThree(
      new InMemoryPlayerNotifier(),
      testCatalogWithEnglishFor('TestDilemma1'),
    );
    const { roomRepository, catalog, roomId, luisId } = lobby;
    const notifier = new InMemoryPlayerNotifier();
    await new ChangeRoundsUseCase(roomRepository, notifier).execute({
      roomId,
      playerId: luisId,
      rounds: [{ id: 1, origin: 'specific' }],
    });
    await new ChooseRoundDilemmaUseCase(roomRepository, catalog, notifier).execute({
      roomId,
      playerId: luisId,
      roundId: 1,
      dilemmaId: 'TestDilemma1',
    });
    const getRoomState = new GetRoomStateUseCase(roomRepository, catalog);

    // Act
    const inSpanish = await getRoomState.execute({ roomId, playerId: luisId, language: 'es' });
    const inEnglish = await getRoomState.execute({ roomId, playerId: luisId, language: 'en' });

    // Assert
    const textOf = (rounds: typeof inSpanish.rounds) =>
      rounds[0]?.origin === 'specific' ? rounds[0].dilemma?.text : undefined;
    expect(textOf(inSpanish.rounds)).toBe('TextOfTestDilemma1');
    expect(textOf(inEnglish.rounds)).toBe('EnglishTextOfTestDilemma1');
  });

  it('should give everything the lobby shows, without who put the dilemma of each round', async () => {
    // Arrange
    const lobby = await arrange();
    const { getRoomState, changeRounds, chooseRoundDilemma, roomRepository } = lobby;
    const { roomId, anaId, luisId } = lobby;
    await changeRounds.execute({
      roomId,
      playerId: anaId,
      rounds: [
        {
          id: 1,
          origin: 'random',
          categories: ['honesty'],
          content: { age: 'any', compromising: 'any' },
        },
        { id: 2, origin: 'specific' },
        { id: 3, origin: 'new' },
        { id: 4, origin: 'new' },
      ],
    });
    await chooseRoundDilemma.execute({
      roomId,
      playerId: anaId,
      roundId: 2,
      dilemmaId: 'TestCatalog4',
    });
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 3,
      dilemmaId: 'TestGap1',
    });
    const room = (await roomRepository.findById(roomId))!;

    // Act
    const forAna = await getRoomState.execute({ roomId, playerId: anaId, language: 'es' });
    const forLuis = await getRoomState.execute({ roomId, playerId: luisId, language: 'es' });

    // Assert
    const {
      rounds,
      variant,
      adultsOnly,
      compromisingDilemmas,
      timePerDilemmaSeconds,
      newDilemmas,
    } = room.settings.toSnapshot();
    const settings = {
      variant,
      adultsOnly,
      compromisingDilemmas,
      timePerDilemmaSeconds,
      newDilemmas,
    };
    expect(forAna).toMatchObject({
      roomId,
      roomVersion: room.version,
      code: room.code,
      playerId: anaId,
      hostId: anaId,
      settings,
      ambience: 'custom',
      hasPlayerUnderEighteen: false,
      minimumPlayers: 2,
      minimumPlayersForTheGap: 3,
      currentGameId: null,
    });
    expect(forAna.rounds).toEqual([
      {
        roundId: 1,
        origin: 'random',
        categories: ['honesty'],
        withoutNewDilemmas: false,
        content: { age: 'any', compromising: 'any' },
      },
      {
        roundId: 2,
        origin: 'specific',
        putBy: 'you',
        dilemma: { dilemmaId: 'TestCatalog4', text: 'TextOfTestCatalog4', hasGap: false },
        hasGap: false,
      },
      { roundId: 3, origin: 'new', putBy: 'another', dilemma: null, hasGap: true },
      { roundId: 4, origin: 'new', putBy: null, dilemma: null, hasGap: false },
    ]);
    expect(rounds).toHaveLength(4);
    expect(forAna.players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(forLuis.rounds.slice(1, 3)).toEqual([
      { roundId: 2, origin: 'specific', putBy: 'another', dilemma: null, hasGap: false },
      {
        roundId: 3,
        origin: 'new',
        putBy: 'you',
        dilemma: { dilemmaId: 'TestGap1', text: 'TextOfTestGap1 about {gap}', hasGap: true },
        hasGap: true,
      },
    ]);
    expect(JSON.stringify(forAna)).not.toContain('TestGap1');
  });

  it('should give who put a private dilemma in a round its text', async () => {
    // Arrange
    const lobby = await arrange();
    const { getRoomState, leaveARoundToFill, chooseRoundDilemma, roomId, luisId } = lobby;
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestLuisPrivate1',
    });

    // Act
    const { rounds } = await getRoomState.execute({ roomId, playerId: luisId, language: 'es' });

    // Assert
    expect(rounds[1]).toEqual({
      roundId: 2,
      origin: 'specific',
      putBy: 'you',
      dilemma: { dilemmaId: 'TestLuisPrivate1', text: 'TextOfTestLuisPrivate1', hasGap: false },
      hasGap: false,
    });
  });

  it('should give the text of a dilemma still in exploration that someone put in a round', async () => {
    // Arrange
    const lobby = await arrange();
    const { getRoomState, leaveARoundToFill, chooseRoundDilemma, roomId, luisId } = lobby;
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestNew1',
    });

    // Act
    const { rounds } = await getRoomState.execute({ roomId, playerId: luisId, language: 'es' });

    // Assert
    expect(rounds[1]).toMatchObject({
      dilemma: { dilemmaId: 'TestNew1', text: 'TextOfTestNew1' },
    });
  });

  it('should throw an error if whoever asks is not in the room', async () => {
    // Arrange
    const { getRoomState, roomId } = await arrange();

    // Act & Assert
    await expect(
      getRoomState.execute({ roomId, playerId: 'TestStrangerId', language: 'es' }),
    ).rejects.toThrow(PlayerNotInRoomError);
  });

  describe('executeForEach', () => {
    it('should give each player what execute gives them, reading the room once', async () => {
      // Arrange
      const lobby = await arrange();
      const { getRoomState, chooseRoundDilemma, roomRepository, roomId, anaId, luisId } = lobby;
      await lobby.leaveARoundToFill();
      await chooseRoundDilemma.execute({
        roomId,
        playerId: luisId,
        roundId: 2,
        dilemmaId: 'TestCatalog5',
      });
      const forAna = await getRoomState.execute({ roomId, playerId: anaId, language: 'es' });
      const forLuis = await getRoomState.execute({ roomId, playerId: luisId, language: 'en' });
      const findById = vi.spyOn(roomRepository, 'findById');

      // Act
      const views = await getRoomState.executeForEach({
        roomId,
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
      expect(findById).toHaveBeenCalledOnce();
    });

    it('should leave out whoever is not in the room', async () => {
      // Arrange
      const { getRoomState, roomId, anaId } = await arrange();

      // Act
      const views = await getRoomState.executeForEach({
        roomId,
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

describe('EmptyRoundsWithUseCase', () => {
  it('should empty the round of a lobby with a dilemma deleted, and tell its players', async () => {
    // Arrange
    const {
      leaveARoundToFill,
      chooseRoundDilemma,
      emptyRoundsWith,
      roomRepository,
      roomId,
      luisId,
    } = await arrange();
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestLuisPrivate1',
    });

    // Act
    await emptyRoundsWith.execute(['TestLuisPrivate1', 'TestLuisPrivate1-en']);

    // Assert
    const room = (await roomRepository.findById(roomId))!;
    expect(room.chosenDilemmas).toEqual([]);
    expect(room.settings.rounds[1]).toEqual({ id: 2, origin: 'specific' });
    expect(await roomRepository.findIdsWithDilemmas(['TestLuisPrivate1'])).toEqual([]);
  });

  it('should leave alone the rooms without it', async () => {
    // Arrange
    const {
      leaveARoundToFill,
      chooseRoundDilemma,
      emptyRoundsWith,
      roomRepository,
      roomId,
      luisId,
    } = await arrange();
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestLuisPrivate1',
    });
    const before = (await roomRepository.findById(roomId))!.version;

    // Act
    await emptyRoundsWith.execute(['TestOther']);

    // Assert
    expect((await roomRepository.findById(roomId))!.version).toBe(before);
  });
});

describe('AnyDilemmaInPlayUseCase', () => {
  /** Luis put his private dilemma in round 2, and Ana started the game. */
  async function playingTheDilemmaOfLuis() {
    const arranged = await arrange();
    const { leaveARoundToFill, chooseRoundDilemma, startGame, roomId, anaId, luisId } = arranged;
    await leaveARoundToFill();
    await chooseRoundDilemma.execute({
      roomId,
      playerId: luisId,
      roundId: 2,
      dilemmaId: 'TestLuisPrivate1',
    });
    await startGame.execute({ roomId, playerId: anaId });
    return arranged;
  }

  it('should tell that the game of an open room plays one of them', async () => {
    // Arrange
    const { anyDilemmaInPlay } = await playingTheDilemmaOfLuis();

    // Act & Assert
    expect(await anyDilemmaInPlay.execute(['TestOther', 'TestLuisPrivate1'])).toBe(true);
    expect(await anyDilemmaInPlay.execute(['TestOther'])).toBe(false);
  });

  it('should not count the game of a room that closed', async () => {
    // Arrange: nobody connected for longer than a room stays open.
    const { anyDilemmaInPlay, clock } = await playingTheDilemmaOfLuis();
    clock.advance(CLOSES_WITH_NOBODY_CONNECTED_AFTER_MS);

    // Act & Assert
    expect(await anyDilemmaInPlay.execute(['TestLuisPrivate1'])).toBe(false);
  });
});

describe('SearchDilemmasUseCase, the dilemmas of the player', () => {
  it('should find only the private dilemmas of whoever searches', async () => {
    // Arrange
    const { searchDilemmas, roomId } = await arrange();

    // Act
    const byLuis = await searchDilemmas.execute({
      roomId,
      identity: 'TestLuisIdentity',
      mine: true,
    });
    const byAna = await searchDilemmas.execute({
      roomId,
      identity: 'TestAnaIdentity',
      mine: true,
    });

    // Assert
    expect(byLuis.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['TestLuisPrivate1']);
    expect(byAna.dilemmas).toEqual([]);
  });

  it('should still find a dilemma once its creator publishes it', async () => {
    // Arrange
    const { searchDilemmas, catalog, roomId } = await arrange();
    catalog.changeStatus('TestLuisPrivate1', 'in-exploration');

    // Act
    const byLuis = await searchDilemmas.execute({
      roomId,
      identity: 'TestLuisIdentity',
      mine: true,
    });

    // Assert
    expect(byLuis.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['TestLuisPrivate1']);
  });

  it('should not find a private dilemma in the catalog', async () => {
    // Arrange
    const { searchDilemmas, roomId } = await arrange();

    // Act
    const page = await searchDilemmas.execute({ roomId, identity: 'TestLuisIdentity' });

    // Assert
    expect(page.dilemmas.map(({ dilemmaId }) => dilemmaId)).not.toContain('TestLuisPrivate1');
  });
});
