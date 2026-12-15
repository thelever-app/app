import { describe, expect, it } from 'vitest';
import { RoomNicknamesForModeration } from '../room-nicknames-for-moderation.ts';

function nicknames(withdrawn: unknown[] = [], withdrawnFromTheWorld: unknown[] = []) {
  return new RoomNicknamesForModeration({
    findNicknameOfReference: {
      execute: async (reference) =>
        reference.includes('TestNickname')
          ? { nickname: 'TestNickname', owner: 'TestOwner' }
          : null,
    },
    withdrawNickname: {
      execute: async (input) => {
        withdrawn.push(input);
      },
    },
    withdrawWorldNickname: {
      execute: async (input) => {
        withdrawnFromTheWorld.push(input);
      },
    },
  });
}

describe('RoomNicknamesForModeration', () => {
  it('should find the nickname a notice points to, and who goes by it', async () => {
    // Act & Assert
    await expect(nicknames().nicknameOf('Sala TESTS, apodo TestNickname')).resolves.toEqual({
      nickname: 'TestNickname',
      owner: 'TestOwner',
    });
  });

  it('should withdraw the nickname of that player from their rooms', async () => {
    // Arrange
    const withdrawn: unknown[] = [];

    // Act
    await nicknames(withdrawn).withdraw('TestOwner', 'TestNickname');

    // Assert
    expect(withdrawn).toEqual([{ identity: 'TestOwner', nickname: 'TestNickname' }]);
  });

  it('should withdraw it from the world ranking too, where that player may go by it', async () => {
    // Arrange
    const withdrawnFromTheWorld: unknown[] = [];

    // Act
    await nicknames([], withdrawnFromTheWorld).withdraw('TestOwner', 'TestNickname');

    // Assert
    expect(withdrawnFromTheWorld).toEqual([{ owner: 'TestOwner', nickname: 'TestNickname' }]);
  });
});
