import { AvatarVO } from '@thelever-app/avatar';
import { describe, expect, it } from 'vitest';
import { InMemoryDilemmaCatalog } from '../../../adapters/in-memory/in-memory-dilemma-catalog.ts';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { InMemorySentGameRepository } from '../../../adapters/in-memory/in-memory-sent-game-repository.ts';
import { InMemoryHistoryRepository } from '../../../adapters/in-memory/in-memory-history-repository.ts';
import { InMemoryLeagueRepository } from '../../../adapters/in-memory/in-memory-league-repository.ts';
import { SequentialLinkIdGenerator } from '../../../adapters/in-memory/sequential-link-id-generator.ts';
import { GameNotEndedError } from '../../../domain/errors/game-not-ended.error.ts';
import { GameNotInProgressError } from '../../../domain/errors/game-not-in-progress.error.ts';
import { NotAMemberError } from '../../../domain/errors/not-a-member.error.ts';
import { NotEnoughPlayersError } from '../../../domain/errors/not-enough-players.error.ts';
import { GameForTomorrowSentEvent } from '../../../domain/events/game-for-tomorrow-sent.event.ts';
import type { RoomSettingsChanges, RoundChange } from '../../../domain/entities/room.ts';
import { IdentityNotInRoomError } from '../../errors/identity-not-in-room.error.ts';
import { ClaimNicknameUseCase } from '../../use-cases/claim-nickname.use-case.ts';
import { EraseGameDataUseCase } from '../../use-cases/erase-game-data.use-case.ts';
import { GetGameStateUseCase } from '../../use-cases/get-game-state.use-case.ts';
import { GetSentGameUseCase } from '../../use-cases/get-sent-game.use-case.ts';
import { GoOnTomorrowUseCase } from '../../use-cases/go-on-tomorrow.use-case.ts';
import { LeaveRoomUseCase } from '../../use-cases/leave-room.use-case.ts';
import { ListYourSentGamesUseCase } from '../../use-cases/list-your-sent-games.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';
import { RecordSentGameShareUseCase } from '../../use-cases/record-sent-game-share.use-case.ts';
import { StartRematchUseCase } from '../../use-cases/start-rematch.use-case.ts';
import { WithdrawNicknameUseCase } from '../../use-cases/withdraw-nickname.use-case.ts';
import { ADULT_SEALS, lobbyOfThree } from '../support/game-in-decision-phase.ts';
import { CANDIDATES_PER_ROUND, dilemma, EXPLORATION_SLOTS } from '../support/test-catalog.ts';

const DEADLINE_TEXT = 'mañana a las 23:40';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Enough for a game, its rematch and the game for tomorrow, half of it for adults. */
function catalogForTomorrow(): InMemoryDilemmaCatalog {
  return new InMemoryDilemmaCatalog(
    Array.from({ length: 80 }, (_, index) => ({
      ...dilemma(`TestDilemma${index + 1}`),
      minimumAge: index % 2 === 0 ? (16 as const) : (18 as const),
      ...(index % 5 === 0 && { category: 'honesty' as const }),
    })),
  );
}

interface Lobby {
  readonly changes?: RoomSettingsChanges;
  readonly rounds?: readonly RoundChange[];
}

/** Ana hosts Luis and Marta, and their game has been started. */
async function gameStarted({ changes, rounds }: Lobby = {}) {
  const lobby = await lobbyOfThree(new InMemoryPlayerNotifier(), catalogForTomorrow());
  const { roomRepository, gameRepository, notifier, clock, usage, idGenerator, randomness } = lobby;
  const room = (await roomRepository.findById(lobby.roomId))!;
  if (changes) room.changeSettings(lobby.anaId, changes);
  if (rounds) room.changeRounds(lobby.anaId, rounds);
  await roomRepository.save(room);
  await lobby.startGame.execute({ roomId: lobby.roomId, playerId: lobby.anaId });

  const sentGameRepository = new InMemorySentGameRepository();
  const likes = new InMemoryDilemmaLikes();
  const eraseGameData = new EraseGameDataUseCase(
    roomRepository,
    gameRepository,
    notifier,
    clock,
    randomness,
    sentGameRepository,
  );
  return {
    ...lobby,
    sentGameRepository,
    goOnTomorrow: new GoOnTomorrowUseCase(
      {
        roomRepository,
        gameRepository,
        sentGameRepository,
        dilemmaCatalog: lobby.catalog,
        notifier,
        idGenerator,
        linkIdGenerator: new SequentialLinkIdGenerator(),
        randomness,
        clock,
        usage,
      },
      EXPLORATION_SLOTS,
      CANDIDATES_PER_ROUND,
    ),
    getGameState: new GetGameStateUseCase(
      roomRepository,
      gameRepository,
      lobby.catalog,
      likes,
      sentGameRepository,
    ),
    getSentGame: new GetSentGameUseCase({
      repository: sentGameRepository,
      dilemmaCatalog: lobby.catalog,
      likes,
      sealProvider: ADULT_SEALS,
      clock,
    }),
    yours: new ListYourSentGamesUseCase(sentGameRepository, clock),
    claim: new ClaimNicknameUseCase(sentGameRepository, ADULT_SEALS, usage),
    share: new RecordSentGameShareUseCase(sentGameRepository, usage),
    rematch: new StartRematchUseCase(roomRepository, gameRepository, notifier),
    leave: new LeaveRoomUseCase(roomRepository, gameRepository, notifier, clock, usage, randomness),
    eraseGameData,
    mergeIdentity: new MergeIdentityUseCase({
      rooms: roomRepository,
      sentGames: sentGameRepository,
      leagues: new InMemoryLeagueRepository(),
      likes,
      history: new InMemoryHistoryRepository(),
      eraseGameData,
    }),
  };
}

type Started = Awaited<ReturnType<typeof gameStarted>>;

/** The time of every round runs out and Ana moves everyone on, to the end of the game. */
async function playToTheEnd({ roomRepository, gameRepository, clock, roomId, anaId }: Started) {
  const room = (await roomRepository.findById(roomId))!;
  const game = (await gameRepository.findById(room.currentGameId!))!;
  for (let from = 0; game.stage.kind !== 'ended'; from += 1) {
    if (from > 60) throw new Error('the game does not end');
    clock.advance(10 * 60 * 1000);
    game.runOutRound(clock.now());
    game.moveOn(anaId, from, clock.now());
  }
  await gameRepository.save(game);
  return game;
}

async function gameEnded(lobby?: Lobby) {
  const started = await gameStarted(lobby);
  const game = await playToTheEnd(started);
  return { ...started, game };
}

/** Luis, by default, goes on tomorrow. */
function goOn({ goOnTomorrow, roomId }: Started, name = 'Luis') {
  return goOnTomorrow.execute({
    roomId,
    identity: `Test${name}Identity`,
    deadlineText: DEADLINE_TEXT,
  });
}

describe('GoOnTomorrowUseCase', () => {
  it('should send the players of the room a game of 5 random dilemmas until tomorrow', async () => {
    // Arrange
    const ended = await gameEnded();

    // Act
    const output = await goOn(ended);

    // Assert
    const sent = (await ended.sentGameRepository.findById(output.sentGameId))!;
    const room = (await ended.roomRepository.findById(ended.roomId))!;
    const luis = room.players.find(({ nickname }) => nickname === 'Luis')!;
    expect(sent.members.map(({ nickname }) => nickname)).toEqual(['Luis', 'Ana', 'Marta']);
    expect(sent.members[0]?.avatar).toEqual({
      face: luis.avatar.face,
      hair: luis.avatar.hair,
      color: luis.avatar.color,
    });
    expect(sent.settings).toMatchObject({
      ambience: 'classic',
      deadlineHours: 24,
      deadlineText: DEADLINE_TEXT,
      name: null,
    });
    expect(output).toEqual({
      sentGameId: sent.id,
      senderNickname: 'Luis',
      deadlineAt: new Date(ended.clock.now().getTime() + DAY_MS),
    });
    const played = ended.game.dilemmas.map(({ dilemmaId }) => dilemmaId);
    expect(sent.dilemmas).toHaveLength(5);
    for (const { dilemmaId } of sent.dilemmas) expect(played).not.toContain(dilemmaId);
  });

  it('should tell everyone in the room', async () => {
    // Arrange
    const ended = await gameEnded();

    // Act
    await goOn(ended);

    // Assert
    const room = (await ended.roomRepository.findById(ended.roomId))!;
    expect(ended.notifier.receivedBy(ended.anaId).at(-1)).toEqual(
      new GameForTomorrowSentEvent(ended.roomId, room.version),
    );
  });

  it('should send one per room: who comes second gets the one already sent', async () => {
    // Arrange
    const ended = await gameEnded();
    const first = await goOn(ended, 'Luis');

    // Act
    const second = await goOn(ended, 'Marta');

    // Assert
    expect(second).toEqual(first);
    expect(await ended.sentGameRepository.findIdsWith('TestMartaIdentity')).toEqual([
      first.sentGameId,
    ]);
  });

  it('should show it again after a rematch, which plays none of its dilemmas', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);
    const sent = (await ended.sentGameRepository.findById(sentGameId))!;

    // Act
    await ended.rematch.execute({ roomId: ended.roomId, playerId: ended.anaId });
    await ended.startGame.execute({ roomId: ended.roomId, playerId: ended.anaId });
    const rematch = await playToTheEnd(ended);

    // Assert
    const forTomorrow = sent.dilemmas.map(({ dilemmaId }) => dilemmaId);
    for (const { dilemmaId } of rematch.dilemmas) expect(forTomorrow).not.toContain(dilemmaId);
    const state = await ended.getGameState.execute({
      gameId: rematch.id,
      playerId: ended.anaId,
      language: 'es',
    });
    expect(state.gameForTomorrow?.sent).toMatchObject({ sentGameId, senderNickname: 'Luis' });
  });

  it('should have who left the room as a member', async () => {
    // Arrange
    const ended = await gameEnded();
    await ended.leave.execute({ roomId: ended.roomId, playerId: ended.martaId });

    // Act
    const { sentGameId } = await goOn(ended);

    // Assert
    const sent = await ended.sentGameRepository.findById(sentGameId);
    expect(sent?.memberKeptFor('TestMartaIdentity')?.nickname).toBe('Marta');
  });

  it('should keep the ambience of the room, with random dilemmas in place of the chosen ones', async () => {
    // Arrange
    const spicy = await gameEnded({ changes: { ambience: 'spicy' } });

    // Act
    const { sentGameId } = await goOn(spicy);

    // Assert
    const { settings } = (await spicy.sentGameRepository.findById(sentGameId))!;
    expect(settings.ambience).toBe('spicy');
    expect(settings.play.adultsOnly).toBe(true);
    expect(settings.play.rounds.map(({ origin }) => origin)).toEqual(
      Array.from({ length: 5 }, () => 'random'),
    );
  });

  it('should play again from the first the rounds of a room with fewer of its own', async () => {
    // Arrange
    const custom = await gameEnded({
      rounds: [{ origin: 'random', categories: ['honesty'] }, { origin: 'specific' }],
    });

    // Act
    const { sentGameId } = await goOn(custom);

    // Assert
    const { settings } = (await custom.sentGameRepository.findById(sentGameId))!;
    expect(settings.ambience).toBe('custom');
    expect(
      settings.play.rounds.map((round) => (round.origin === 'random' ? round.categories : round)),
    ).toEqual([['honesty'], null, ['honesty'], null, ['honesty']]);
  });

  it('should count for the product analytics a game sent from a room and its link shared', async () => {
    // Arrange
    const ended = await gameEnded();

    // Act
    const { sentGameId } = await goOn(ended);
    await ended.share.execute({
      identity: 'TestMartaIdentity',
      sentGameId,
      what: 'invitation',
    });

    // Assert
    expect(ended.usage.facts.slice(-2)).toEqual([
      {
        kind: 'sent-game-sent',
        identity: 'TestLuisIdentity',
        sentGameId,
        members: 3,
        deadlineHours: 24,
        fromAnother: false,
        fromDilemma: null,
        fromRoom: true,
      },
      { kind: 'sent-game-shared', identity: 'TestMartaIdentity', sentGameId, what: 'invitation' },
    ]);
  });

  it('should not let someone who is not in it share its link', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);

    // Act
    const share = ended.share.execute({
      identity: 'TestSomeoneIdentity',
      sentGameId,
      what: 'invitation',
    });

    // Assert
    await expect(share).rejects.toThrow(NotAMemberError);
  });

  it('should wait for the game to end', async () => {
    // Arrange
    const started = await gameStarted();

    // Act & Assert
    await expect(goOn(started)).rejects.toThrow(GameNotEndedError);
  });

  it('should send nothing from the lobby of the rematch', async () => {
    // Arrange
    const ended = await gameEnded();
    await ended.rematch.execute({ roomId: ended.roomId, playerId: ended.anaId });

    // Act & Assert
    await expect(goOn(ended)).rejects.toThrow(GameNotInProgressError);
  });

  it('should be only for who is still in the room', async () => {
    // Arrange
    const ended = await gameEnded();
    await ended.leave.execute({ roomId: ended.roomId, playerId: ended.martaId });

    // Act & Assert
    await expect(goOn(ended, 'Marta')).rejects.toThrow(IdentityNotInRoomError);
    await expect(goOn(ended, 'Someone')).rejects.toThrow(IdentityNotInRoomError);
  });

  it('should need the players of the variant of the room, and the end of the game say how many are missing', async () => {
    // Arrange
    const ended = await gameEnded();
    await ended.eraseGameData.execute('TestMartaIdentity');
    await ended.eraseGameData.execute('TestLuisIdentity');

    // Act & Assert
    await expect(goOn(ended, 'Ana')).rejects.toThrow(NotEnoughPlayersError);
    const state = await ended.getGameState.execute({
      gameId: ended.game.id,
      playerId: ended.anaId,
      language: 'es',
    });
    expect(state.gameForTomorrow).toMatchObject({ missingMembers: 1, sent: null });
  });
});

describe('The end of the game, for the game for tomorrow', () => {
  it('should say nothing before the game has ended', async () => {
    // Arrange
    const started = await gameStarted();
    const room = await started.roomRepository.findById(started.roomId);

    // Act
    const state = await started.getGameState.execute({
      gameId: room!.currentGameId!,
      playerId: started.anaId,
      language: 'es',
    });

    // Assert
    expect(state.gameForTomorrow).toBeNull();
  });

  it('should say who it is for and, once sent, who sent it and until when', async () => {
    // Arrange
    const ended = await gameEnded();
    const seenBy = async (playerId: string) =>
      (await ended.getGameState.execute({ gameId: ended.game.id, playerId, language: 'es' }))
        .gameForTomorrow;
    const before = await seenBy(ended.anaId);

    // Act
    const { sentGameId, deadlineAt } = await goOn(ended);

    // Assert
    expect(before?.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(before).toMatchObject({ missingMembers: 0, adultsOnly: false, sent: null });
    const sent = { sentGameId, senderNickname: 'Luis', deadlineAt };
    expect((await seenBy(ended.anaId))?.sent).toEqual({ ...sent, sentByYou: false, inGame: true });
    expect((await seenBy(ended.luisId))?.sent).toEqual({ ...sent, sentByYou: true, inGame: true });
    expect(JSON.stringify(await seenBy(ended.anaId))).not.toContain('Identity');
  });

  it('should tell who joined the room once it was sent who plays it, and that they do not', async () => {
    // Arrange
    const ended = await gameEnded();
    await goOn(ended);
    const room = (await ended.roomRepository.findById(ended.roomId))!;
    const pedro = room.join(
      {
        nickname: 'Pedro',
        identity: 'TestPedroIdentity',
        avatar: new AvatarVO('face-04', 'hair-04', 'coral'),
        underEighteen: false,
      },
      ended.idGenerator,
      room.toSnapshot().lastConnectedAt,
    );
    await ended.roomRepository.save(room);

    // Act
    const state = await ended.getGameState.execute({
      gameId: ended.game.id,
      playerId: pedro.id,
      language: 'es',
    });

    // Assert
    const { members, sent, missingMembers } = state.gameForTomorrow!;
    expect(members.map(({ nickname }) => nickname)).toEqual(['Luis', 'Ana', 'Marta']);
    expect(sent).toMatchObject({ senderNickname: 'Luis', sentByYou: false, inGame: false });
    expect(missingMembers).toBe(0);
  });
});

describe('A nickname the team withdraws', () => {
  it.each([
    ['who sent it', 'Luis', 'Jugador 1'],
    ['who has not opened it', 'Marta', 'Jugador 3'],
  ])('should be withdrawn from the game for tomorrow too, of %s', async (_, nickname, generic) => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);
    const withdraw = new WithdrawNicknameUseCase(
      ended.roomRepository,
      ended.sentGameRepository,
      ended.notifier,
    );

    // Act
    await withdraw.execute({ identity: `Test${nickname}Identity`, nickname });

    // Assert
    const names = (await ended.sentGameRepository.findById(sentGameId))!.members.map(
      (member) => member.nickname,
    );
    expect(names).toContain(generic);
    expect(names).not.toContain(nickname);
  });

  it('should stay where who goes by it has another', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);
    const withdraw = new WithdrawNicknameUseCase(
      ended.roomRepository,
      ended.sentGameRepository,
      ended.notifier,
    );

    // Act
    await withdraw.execute({ identity: 'TestMartaIdentity', nickname: 'Eva' });

    // Assert
    const sent = await ended.sentGameRepository.findById(sentGameId);
    expect(sent!.members.map(({ nickname }) => nickname)).toEqual(['Luis', 'Ana', 'Marta']);
  });
});

describe('The nickname kept for a player', () => {
  it('should be told to their device alone, and the game wait for them on their home', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);
    const seenBy = (identity: string) =>
      ended.getSentGame.execute({ identity, sentGameId, language: 'es' });

    // Act
    const marta = await seenBy('TestMartaIdentity');
    const otherPhone = await seenBy('TestOtherPhone');
    const home = await ended.yours.execute({ identity: 'TestMartaIdentity' });

    // Assert
    const member = marta.members.find(({ nickname }) => nickname === 'Marta')!;
    expect(marta.keptForYou).toBe(member.memberId);
    expect(marta.you).toBeNull();
    expect(member.claimed).toBe(false);
    expect(otherPhone.keptForYou).toBeNull();
    expect(home).toEqual([
      expect.objectContaining({ sentGameId, state: 'your-turn', dilemmasLeft: 5 }),
    ]);
  });

  it('should be claimed by their device like any other', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);
    const identity = 'TestMartaIdentity';
    const { keptForYou } = await ended.getSentGame.execute({
      identity,
      sentGameId,
      language: 'es',
    });

    // Act
    await ended.claim.execute({ identity, sentGameId, memberId: keptForYou! });

    // Assert
    const after = await ended.getSentGame.execute({ identity, sentGameId, language: 'es' });
    expect(after.you?.memberId).toBe(keptForYou);
    expect(after.keptForYou).toBeNull();
  });

  it('should be kept no more once they delete their data, in the game nor in the room', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);
    await ended.leave.execute({ roomId: ended.roomId, playerId: ended.martaId });
    await ended.rematch.execute({ roomId: ended.roomId, playerId: ended.anaId });

    // Act
    await ended.eraseGameData.execute('TestMartaIdentity');

    // Assert
    const sent = await ended.sentGameRepository.findById(sentGameId);
    const room = await ended.roomRepository.findById(ended.roomId);
    expect(JSON.stringify(sent?.toSnapshot())).not.toContain('TestMartaIdentity');
    expect(JSON.stringify(room?.toSnapshot())).not.toContain('TestMartaIdentity');
  });

  it('should follow them to the account they sign in to', async () => {
    // Arrange
    const ended = await gameEnded();
    const { sentGameId } = await goOn(ended);

    // Act
    await ended.mergeIdentity.execute({ from: 'TestMartaIdentity', into: 'TestAccount' });

    // Assert
    const sent = await ended.sentGameRepository.findById(sentGameId);
    expect(sent?.memberKeptFor('TestAccount')?.nickname).toBe('Marta');
  });
});
