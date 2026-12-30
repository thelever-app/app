import { AvatarVO } from '@thelever-app/avatar';
import { describe, expect, it } from 'vitest';
import { Room } from '../../entities/room.ts';
import { PlayerNotInRoomError } from '../../errors/player-not-in-room.error.ts';
import { GameForTomorrowSentEvent } from '../../events/game-for-tomorrow-sent.event.ts';
import { FixedIdGenerator } from '../support/fixed-id-generator.ts';
import { FixedRandomness } from '../support/fixed-randomness.ts';

const NOW = new Date('2026-12-23T22:40:00Z');
const PLAYERS = ['Ana', 'Luis', 'Marta'];
const GAME = { dilemmaIds: ['TestDilemma1'], playerIds: PLAYERS };

function join(room: Room, id: string, { nickname = id, underEighteen = false } = {}): void {
  room.join(
    {
      underEighteen,
      nickname,
      identity: `Test${id}Identity`,
      avatar: room.suggestAvatar(new FixedRandomness()),
    },
    new FixedIdGenerator(id),
    NOW,
  );
}

/** Ana hosts Luis and Marta, who play a game. */
function roomPlaying({ martaUnderEighteen = false } = {}): Room {
  const room = Room.create(
    {
      hostUnderEighteen: false,
      ambience: 'classic',
      hostNickname: 'Ana',
      hostIdentity: 'TestAnaIdentity',
      hostAvatar: new AvatarVO('face-01', 'hair-01', 'mustard'),
      dilemmaLanguage: 'es',
      code: 'K7M2Q',
      createdAt: NOW,
    },
    new FixedIdGenerator('TestRoomId', 'Ana'),
  );
  join(room, 'Luis');
  join(room, 'Marta', { underEighteen: martaUnderEighteen });
  room.startGame('Ana', 'TestGameId');
  room.pullEvents();
  return room;
}

/** Marta leaves the game, and Ana and Luis go to the lobby of the rematch. */
function rematchWithoutMarta(options?: { readonly martaUnderEighteen?: boolean }): Room {
  const room = roomPlaying(options);
  room.leave('Marta', PLAYERS, NOW);
  room.startRematch('Ana', GAME);
  room.pullEvents();
  return room;
}

function nicknamesFor(room: Room, playerId: string): string[] {
  return room.groupForTomorrow(playerId).map(({ nickname }) => nickname);
}

describe('Room, the game for tomorrow', () => {
  it('should have every player as a member, who sends it first, as they are in the room', () => {
    // Arrange
    const room = roomPlaying();
    const luis = room.players[1]!;

    // Act
    const group = room.groupForTomorrow('Luis');

    // Assert
    expect(group.map(({ identity }) => identity)).toEqual([
      'TestLuisIdentity',
      'TestAnaIdentity',
      'TestMartaIdentity',
    ]);
    expect(group[0]).toEqual({
      identity: 'TestLuisIdentity',
      nickname: 'Luis',
      avatar: luis.avatar,
    });
  });

  it('should have who left the game as a member', () => {
    // Arrange
    const room = roomPlaying();

    // Act
    room.leave('Marta', PLAYERS, NOW);

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana', 'Marta']);
  });

  it('should have who left before the rematch as a member, once', () => {
    // Arrange
    const room = rematchWithoutMarta();

    // Act
    room.startGame('Ana', 'TestOtherGameId');

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana', 'Marta']);
  });

  it('should have who played and left from the lobby of the rematch as a member', () => {
    // Arrange
    const room = roomPlaying();
    room.startRematch('Ana', GAME);

    // Act
    room.leave('Marta', [], NOW);

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana', 'Marta']);
  });

  it('should not have who left the lobby without having played', () => {
    // Arrange
    const room = rematchWithoutMarta();
    join(room, 'Eva');

    // Act
    room.leave('Eva', [], NOW);

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana', 'Marta']);
  });

  it('should not have who joined once the game had ended and left the lobby without playing', () => {
    // Arrange
    const room = roomPlaying();
    join(room, 'Eva');
    room.startRematch('Ana', GAME);

    // Act
    room.leave('Eva', [], NOW);

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana', 'Marta']);
    expect(room.toSnapshot().pastPlayers.map(({ identity }) => identity)).not.toContain(
      'TestEvaIdentity',
    );
  });

  it('should not have who was expelled', () => {
    // Arrange
    const room = roomPlaying();
    room.startRematch('Ana', GAME);

    // Act
    room.expel('Ana', 'Marta');

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana']);
  });

  it('should not have who was expelled once the game started without them, though it knows who they were', () => {
    // Arrange
    const room = roomPlaying();
    room.startRematch('Ana', GAME);
    room.expel('Ana', 'Marta');
    room.startGame('Ana', 'TestOtherGameId');

    // Act
    const restored = Room.restore(room.toSnapshot());
    restored.startRematch('Ana', { ...GAME, playerIds: ['Ana', 'Luis'] });

    // Assert
    expect(nicknamesFor(restored, 'Luis')).toEqual(['Luis', 'Ana']);
    expect(restored.whoWas('Marta')).toEqual({
      identity: 'TestMartaIdentity',
      underEighteen: false,
    });
  });

  it('should not have who deleted their data, in the room or gone from it', () => {
    // Arrange
    const inTheRoom = roomPlaying();
    const gone = rematchWithoutMarta();

    // Act
    inTheRoom.forget('TestMartaIdentity');
    gone.forget('TestMartaIdentity');

    // Assert
    expect(nicknamesFor(inTheRoom, 'Luis')).toEqual(['Luis', 'Ana']);
    expect(nicknamesFor(gone, 'Luis')).toEqual(['Luis', 'Ana']);
  });

  it('should not have who left under 18 once the room is for adults', () => {
    // Arrange
    const room = rematchWithoutMarta({ martaUnderEighteen: true });

    // Act
    room.changeSettings('Ana', { ambience: 'spicy' });

    // Assert
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana']);
  });

  it('should tell apart with a number the players with the same nickname', () => {
    // Arrange
    const room = roomPlaying();
    join(room, 'OtherLuis', { nickname: 'luís' });
    join(room, 'ThirdLuis', { nickname: 'Luis 2' });

    // Act
    const nicknames = nicknamesFor(room, 'Ana');

    // Assert
    expect(nicknames).toEqual(['Ana', 'Luis', 'Marta', 'luís 3', 'Luis 2']);
  });

  it('should go by the generic nickname once theirs is withdrawn, also gone from the room', () => {
    // Arrange
    const room = rematchWithoutMarta();

    // Act
    const withdrawn = room.withdrawNickname('TestMartaIdentity', 'Marta');

    // Assert
    expect(withdrawn).toBe(true);
    expect(nicknamesFor(room, 'Luis')).toEqual(['Luis', 'Ana', 'Jugador 3']);
  });

  it('should follow who left to the account they sign in to', () => {
    // Arrange
    const room = rematchWithoutMarta();

    // Act
    const relinked = room.relink('TestMartaIdentity', 'TestAccount');

    // Assert
    expect(relinked).toBe(true);
    expect(room.groupForTomorrow('Luis').at(-1)?.identity).toBe('TestAccount');
  });

  it('should keep the game a player sent and never play its dilemmas', () => {
    // Arrange
    const room = roomPlaying();

    // Act
    room.sendGameForTomorrow('Luis', 'TestSentGameId', ['TestTomorrow1', 'TestTomorrow2']);

    // Assert
    expect(room.gameForTomorrowId).toBe('TestSentGameId');
    expect(room.playedDilemmaIds).toEqual(['TestTomorrow1', 'TestTomorrow2']);
    expect(room.pullEvents()).toEqual([new GameForTomorrowSentEvent('TestRoomId', room.version)]);
  });

  it('should not let who left the room send it', () => {
    // Arrange
    const room = roomPlaying();
    room.leave('Marta', PLAYERS, NOW);

    // Act
    const send = () => room.sendGameForTomorrow('Marta', 'TestSentGameId', []);

    // Assert
    expect(send).toThrow(PlayerNotInRoomError);
  });

  it('should keep who played and the game for tomorrow in its snapshot', () => {
    // Arrange
    const room = rematchWithoutMarta();
    room.sendGameForTomorrow('Luis', 'TestSentGameId', ['TestTomorrow1']);

    // Act
    const restored = Room.restore(room.toSnapshot());

    // Assert
    expect(restored.toSnapshot()).toEqual(room.toSnapshot());
    expect(restored.gameForTomorrowId).toBe('TestSentGameId');
    expect(nicknamesFor(restored, 'Luis')).toEqual(['Luis', 'Ana', 'Marta']);
  });
});

describe('Room, who played its games before', () => {
  it('should keep which player was who left before a rematch', () => {
    // Act
    const room = rematchWithoutMarta();

    // Assert
    const marta = room
      .toSnapshot()
      .pastPlayers.find(({ identity }) => identity === 'TestMartaIdentity');
    expect(marta?.playerIds).toEqual(['Marta']);
  });

  it('should keep both players of who left and came back in as another one', () => {
    // Arrange
    const room = rematchWithoutMarta();
    room.join(
      {
        underEighteen: false,
        nickname: 'Marta',
        identity: 'TestMartaIdentity',
        avatar: room.suggestAvatar(new FixedRandomness()),
      },
      new FixedIdGenerator('MartaAgain'),
      NOW,
    );
    room.startGame('Ana', 'TestOtherGameId');

    // Act
    room.startRematch('Ana', { ...GAME, playerIds: ['Ana', 'Luis', 'MartaAgain'] });

    // Assert
    const marta = room
      .toSnapshot()
      .pastPlayers.find(({ identity }) => identity === 'TestMartaIdentity');
    expect(marta?.playerIds).toEqual(['Marta', 'MartaAgain']);
  });

  it('should be of the account, with its players, once the device signs in', () => {
    // Arrange
    const room = rematchWithoutMarta();

    // Act
    room.relink('TestMartaIdentity', 'TestAccountIdentity');

    // Assert
    const { pastPlayers } = room.toSnapshot();
    expect(pastPlayers.map(({ identity }) => identity)).not.toContain('TestMartaIdentity');
    expect(
      pastPlayers.find(({ identity }) => identity === 'TestAccountIdentity')?.playerIds,
    ).toEqual(['Marta']);
  });
});
