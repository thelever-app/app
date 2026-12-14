import { describe, expect, it } from 'vitest';
import { Room } from '../../entities/room.ts';
import { NotExpelledError } from '../../errors/not-expelled.error.ts';
import { NotHostError } from '../../errors/not-host.error.ts';
import { PlayerExpelledError } from '../../errors/player-expelled.error.ts';
import { RequestToComeBackNotFoundError } from '../../errors/request-to-come-back-not-found.error.ts';
import { RequestsToComeBackChangedEvent } from '../../events/requests-to-come-back-changed.event.ts';
import { AvatarVO } from '../../vos/avatar.vo.ts';
import { FixedIdGenerator } from '../support/fixed-id-generator.ts';
import { FixedRandomness } from '../support/fixed-randomness.ts';

const NOW = new Date('2026-11-28T10:00:00Z');
const SECOND = 1000;
const ANA_AVATAR = new AvatarVO('face-01', 'hair-01', 'mustard');
const SARA_AVATAR = new AvatarVO('face-05', 'hair-05', 'coral');

function after(ms: number): Date {
  return new Date(NOW.getTime() + ms);
}

/** Ana hosts Luis and Sara, and has expelled Sara; nothing that happened so far is pending. */
function roomWithSaraExpelled(): Room {
  const room = Room.create(
    {
      hostUnderEighteen: false,
      ambience: 'classic',
      hostNickname: 'Ana',
      hostIdentity: 'TestAnaIdentity',
      hostAvatar: ANA_AVATAR,
      dilemmaLanguage: 'es',
      code: 'K7M2Q',
      createdAt: NOW,
    },
    new FixedIdGenerator('TestRoomId', 'TestAnaId'),
  );
  for (const [nickname, avatar] of [
    ['Luis', new AvatarVO('face-02', 'hair-02', 'turquoise')],
    ['Sara', SARA_AVATAR],
  ] as const) {
    room.join(
      { underEighteen: false, nickname, identity: `Test${nickname}Identity`, avatar },
      new FixedIdGenerator(`Test${nickname}Id`),
      NOW,
    );
  }
  room.expel('TestAnaId', 'TestSaraId');
  room.pullEvents();
  return room;
}

function letSaraIn(room: Room, letIn = true, at = NOW) {
  return room.answerRequestToComeBack(
    'TestAnaId',
    'TestSaraId',
    letIn,
    { underEighteen: false },
    new FixedIdGenerator('TestSaraAgainId'),
    new FixedRandomness(),
    at,
  );
}

describe('Room, with a request to come back', () => {
  describe('requestToComeBack', () => {
    it('should ask the host to let the expelled player back in, by the nickname and avatar they had', () => {
      // Arrange
      const room = roomWithSaraExpelled();

      // Act
      room.requestToComeBack('TestSaraIdentity', NOW);

      // Assert
      expect(room.requestsToComeBack).toEqual([
        { playerId: 'TestSaraId', nickname: 'Sara', avatar: SARA_AVATAR },
      ]);
      expect(room.pullEvents()).toEqual([
        new RequestsToComeBackChangedEvent('TestRoomId', room.version),
      ]);
      expect(room.requestToComeBackOf('TestSaraIdentity', NOW)).toBe('waiting');
    });

    it('should not ask twice for who asks again while waiting', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.pullEvents();

      // Act
      room.requestToComeBack('TestSaraIdentity', after(SECOND));

      // Assert
      expect(room.requestsToComeBack).toHaveLength(1);
      expect(room.pullEvents()).toEqual([]);
    });

    it('should not take a request of whoever was not expelled', () => {
      // Arrange
      const room = roomWithSaraExpelled();

      // Act & Assert
      expect(() => room.requestToComeBack('TestPedroIdentity', NOW)).toThrow(NotExpelledError);
    });

    it('should keep the requests in the order they came', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.expel('TestAnaId', 'TestLuisId');
      room.requestToComeBack('TestLuisIdentity', NOW);

      // Act
      room.requestToComeBack('TestSaraIdentity', after(SECOND));

      // Assert
      expect(room.requestsToComeBack.map(({ nickname }) => nickname)).toEqual(['Luis', 'Sara']);
    });
  });

  describe('answerRequestToComeBack', () => {
    it('should let the player back in with the nickname and avatar they had, as a new player', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.pullEvents();

      // Act
      const player = letSaraIn(room);

      // Assert
      expect(player?.id).toBe('TestSaraAgainId');
      expect(room.playerWith('TestSaraIdentity')).toMatchObject({
        nickname: 'Sara',
        avatar: SARA_AVATAR,
      });
      expect(room.requestsToComeBack).toEqual([]);
      expect(room.isExpelled('TestSaraIdentity')).toBe(false);
      expect(room.requestToComeBackOf('TestSaraIdentity', NOW)).toBe('let-in');
    });

    it('should leave the player out of this game for good when the host says no', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);

      // Act
      const player = letSaraIn(room, false);

      // Assert
      expect(player).toBeNull();
      expect(room.requestsToComeBack).toEqual([]);
      expect(room.requestToComeBackOf('TestSaraIdentity', NOW)).toBe('refused');
      expect(() => room.requestToComeBack('TestSaraIdentity', NOW)).toThrow(PlayerExpelledError);
    });

    it('should let only the host answer', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);

      // Act & Assert
      expect(() =>
        room.answerRequestToComeBack(
          'TestLuisId',
          'TestSaraId',
          true,
          { underEighteen: false },
          new FixedIdGenerator('TestSaraAgainId'),
          new FixedRandomness(),
          NOW,
        ),
      ).toThrow(NotHostError);
    });

    it('should drop without anyone in a request nobody asked about for 15 seconds', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);

      // Act
      const player = letSaraIn(room, true, after(16 * SECOND));

      // Assert
      expect(player).toBeNull();
      expect(room.playerWith('TestSaraIdentity')).toBeUndefined();
      expect(room.requestsToComeBack).toEqual([]);
      expect(room.requestToComeBackOf('TestSaraIdentity', NOW)).toBe('none');
    });

    it('should keep a request asked about lately', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.requestToComeBackOf('TestSaraIdentity', after(10 * SECOND));

      // Act
      const player = letSaraIn(room, true, after(20 * SECOND));

      // Assert
      expect(player).not.toBeNull();
    });

    it('should give another avatar to who comes back if someone with their nickname took theirs', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.join(
        {
          underEighteen: false,
          nickname: 'sara',
          identity: 'TestOtherSaraIdentity',
          avatar: SARA_AVATAR,
        },
        new FixedIdGenerator('TestOtherSaraId'),
        NOW,
      );

      // Act
      const player = letSaraIn(room);

      // Assert
      expect(player?.avatar.equals(SARA_AVATAR)).toBe(false);
    });

    it('should throw an error for a request that is not there', () => {
      // Arrange
      const room = roomWithSaraExpelled();

      // Act & Assert
      expect(() => letSaraIn(room)).toThrow(RequestToComeBackNotFoundError);
    });
  });

  describe('cancelRequestToComeBack', () => {
    it('should stop asking the host', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.pullEvents();

      // Act
      room.cancelRequestToComeBack('TestSaraIdentity');

      // Assert
      expect(room.requestsToComeBack).toEqual([]);
      expect(room.pullEvents()).toEqual([
        new RequestsToComeBackChangedEvent('TestRoomId', room.version),
      ]);
      expect(room.requestToComeBackOf('TestSaraIdentity', NOW)).toBe('none');
    });
  });

  describe('restore', () => {
    it('should keep who was expelled, refused and waiting', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.expel('TestAnaId', 'TestLuisId');
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.requestToComeBack('TestLuisIdentity', NOW);
      room.answerRequestToComeBack(
        'TestAnaId',
        'TestLuisId',
        false,
        { underEighteen: false },
        new FixedIdGenerator('TestLuisAgainId'),
        new FixedRandomness(),
        NOW,
      );

      // Act
      const restored = Room.restore(room.toSnapshot());

      // Assert
      expect(restored.toSnapshot()).toEqual(room.toSnapshot());
      expect(restored.requestToComeBackOf('TestLuisIdentity', NOW)).toBe('refused');
      expect(restored.requestsToComeBack.map(({ nickname }) => nickname)).toEqual(['Sara']);
    });
  });

  describe('withdrawNickname', () => {
    it('should give who was expelled the generic nickname, so they do not come back with the one withdrawn', () => {
      // Arrange
      const room = roomWithSaraExpelled();
      room.requestToComeBack('TestSaraIdentity', NOW);
      room.pullEvents();

      // Act
      const withdrawn = room.withdrawNickname('TestSaraIdentity', 'sara');

      // Assert
      expect(withdrawn).toBe(true);
      expect(room.requestsToComeBack).toEqual([
        { playerId: 'TestSaraId', nickname: 'Jugador 3', avatar: SARA_AVATAR },
      ]);
      expect(room.pullEvents()).toEqual([
        new RequestsToComeBackChangedEvent('TestRoomId', room.version),
      ]);
      expect(letSaraIn(room)?.nickname).toBe('Jugador 3');
    });

    it('should leave who was expelled as they were for another nickname', () => {
      // Arrange
      const room = roomWithSaraExpelled();

      // Act
      const withdrawn = room.withdrawNickname('TestSaraIdentity', 'Luis');

      // Assert
      expect(withdrawn).toBe(false);
      expect(room.toSnapshot().expelled[0]?.nickname).toBe('Sara');
    });
  });
});
