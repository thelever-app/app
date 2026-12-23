import { describe, expect, it } from 'vitest';
import { Room } from '../../entities/room.ts';
import { DilemmaAlreadyPlayedError } from '../../errors/dilemma-already-played.error.ts';
import { HostChangedEvent } from '../../events/host-changed.event.ts';
import { LobbyChangedEvent } from '../../events/lobby-changed.event.ts';
import { AvatarVO } from '@thelever-app/avatar';
import type { LobbyDilemma } from '../../vos/round.vo.ts';
import { FixedIdGenerator } from '../support/fixed-id-generator.ts';
import { FixedRandomness } from '../support/fixed-randomness.ts';

const NOW = new Date('2026-11-18T10:00:00Z');
const PLAYED = ['TestDilemma1', 'TestDilemma2'];
const GAME = { dilemmaIds: PLAYED, playerIds: ['Ana', 'Luis', 'Marta', 'Pepe'] };

function lobbyDilemma(dilemmaId: string): LobbyDilemma {
  return {
    dilemmaId,
    minimumAge: 16,
    compromising: false,
    hasGap: false,
    type: 'standard',
    scale: 'everyday',
    private: false,
  };
}

function join(room: Room, nickname: string): void {
  room.join(
    {
      underEighteen: false,
      nickname,
      identity: `Test${nickname}Identity`,
      avatar: room.suggestAvatar(new FixedRandomness()),
    },
    new FixedIdGenerator(nickname),
    NOW,
  );
}

/**
 * Ana hosts Luis and Marta, who played a game that has just ended; what the lobby got ready before,
 * if given.
 */
function roomAfterAGame(inTheLobby: (room: Room) => void = () => {}): Room {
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
  join(room, 'Marta');
  inTheLobby(room);
  room.startGame('Ana', 'TestGameId');
  room.pullEvents();
  return room;
}

describe('Room, rematch', () => {
  it('should take the room back to the lobby, keeping its settings and who is still in it', () => {
    // Arrange
    const room = roomAfterAGame();
    const settings = room.settings.toSnapshot();

    // Act
    room.startRematch('Ana', GAME);

    // Assert
    expect(room.isInLobby).toBe(true);
    expect(room.currentGameId).toBeNull();
    expect(room.settings.toSnapshot()).toEqual(settings);
    expect(room.players.map(({ id }) => id)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(room.pullEvents()).toEqual([
      new LobbyChangedEvent('TestRoomId', 'rematch-started', room.version),
    ]);
  });

  it('should leave out of the rematch who left the room', () => {
    // Arrange
    const room = roomAfterAGame();
    room.leave('Marta', ['Ana', 'Luis', 'Marta'], NOW);

    // Act
    room.startRematch('Ana', GAME);

    // Assert
    expect(room.players.map(({ id }) => id)).toEqual(['Ana', 'Luis']);
  });

  it('should let in who was expelled from the lobby of the game before', () => {
    // Arrange
    const room = Room.restore({
      ...roomAfterAGame().toSnapshot(),
      expelled: [
        {
          identity: 'TestPedroIdentity',
          playerId: 'TestPedroId',
          nickname: 'Pedro',
          avatar: { face: 'face-09', hair: 'hair-09', color: 'lime' },
          refused: false,
          request: null,
        },
      ],
    });

    // Act
    room.startRematch('Ana', GAME);
    join(room, 'Pedro');

    // Assert
    expect(room.hasPlayer('Pedro')).toBe(true);
  });

  it('should keep the origin of each round, without the dilemmas the players put in them', () => {
    // Arrange
    const room = roomAfterAGame((lobby) => {
      lobby.changeRounds('Luis', [
        { id: 1, origin: 'specific' },
        { id: 2, origin: 'new' },
        { id: 3, origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
      ]);
      lobby.chooseRoundDilemma('Luis', 1, lobbyDilemma('TestDilemma1'));
      lobby.chooseRoundDilemma('Marta', 2, lobbyDilemma('TestDilemma2'));
    });

    // Act
    room.startRematch('Ana', GAME);

    // Assert
    expect(room.settings.rounds.map(({ id, origin }) => ({ id, origin }))).toEqual([
      { id: 1, origin: 'specific' },
      { id: 2, origin: 'new' },
      { id: 3, origin: 'random' },
    ]);
    expect(room.chosenDilemmas).toEqual([]);
  });

  it('should remember every dilemma played in the room and let no round take one again', () => {
    // Arrange
    const room = roomAfterAGame();
    room.startRematch('Ana', GAME);
    room.changeRounds('Luis', [
      { origin: 'new' },
      { origin: 'specific' },
      { origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
    ]);
    const [newRound, specificRound] = room.settings.rounds;

    // Act
    const putInTheNew = () =>
      room.chooseRoundDilemma('Luis', newRound!.id, lobbyDilemma('TestDilemma1'));
    const putInTheSpecific = () =>
      room.chooseRoundDilemma('Ana', specificRound!.id, lobbyDilemma('TestDilemma2'));

    // Assert
    expect(room.playedDilemmaIds).toEqual(PLAYED);
    expect(putInTheNew).toThrow(DilemmaAlreadyPlayedError);
    expect(putInTheSpecific).toThrow(DilemmaAlreadyPlayedError);
  });

  it('should be started by any player, once, keeping the host', () => {
    // Arrange
    const room = roomAfterAGame();

    // Act
    const started = room.startRematch('Luis', GAME);
    room.pullEvents();
    const again = room.startRematch('Marta', GAME);

    // Assert
    expect(started).toBe(true);
    expect(again).toBe(false);
    expect(room.pullEvents()).toEqual([]);
    expect(room.host.id).toBe('Ana');
  });

  it('should hand the role of a disconnected host over to who has been connected longest', () => {
    // Arrange
    const room = roomAfterAGame();
    room.connect('Marta', 'TestMartaConnection', NOW);
    room.connect('Luis', 'TestLuisConnection', NOW);

    // Act
    room.startRematch('Marta', GAME);

    // Assert
    expect(room.host.id).toBe('Luis');
    expect(room.pullEvents()).toContainEqual(
      new HostChangedEvent('TestRoomId', 'Luis', room.version),
    );
  });

  it('should give the role for good to who stays, when every player of the game has left', () => {
    // Arrange: Pepe joined at the end of the game, and the role went from Ana to Marta.
    const room = roomAfterAGame();
    join(room, 'Pepe');
    const players = ['Ana', 'Luis', 'Marta'];
    for (const leaver of players) room.leave(leaver, players, NOW);

    // Act
    room.startRematch('Pepe', GAME);

    // Assert
    expect(room.host.id).toBe('Pepe');
    expect(room.players.map(({ id }) => id)).toEqual(['Pepe']);
    expect(Room.restore(room.toSnapshot()).host.id).toBe('Pepe');
  });

  it('should give the role back to the host who connects again in the lobby of the rematch', () => {
    // Arrange
    const room = roomAfterAGame();
    room.connect('Luis', 'TestLuisConnection', NOW);
    room.startRematch('Luis', GAME);

    // Act
    room.connect('Ana', 'TestAnaConnection', NOW);

    // Assert
    expect(room.host.id).toBe('Ana');
  });

  it('should keep the host away through a snapshot, to give them the role back', () => {
    // Arrange
    const room = roomAfterAGame();
    room.connect('Luis', 'TestLuisConnection', NOW);
    room.startRematch('Luis', GAME);

    // Act
    const restored = Room.restore(room.toSnapshot());
    restored.connect('Ana', 'TestAnaConnection', NOW);

    // Assert
    expect(restored.host.id).toBe('Ana');
  });

  it('should keep what was played when restored', () => {
    // Arrange
    const room = roomAfterAGame();
    room.startRematch('Ana', GAME);

    // Act
    const restored = Room.restore(room.toSnapshot());

    // Assert
    expect(restored.playedDilemmaIds).toEqual(PLAYED);
  });
});
