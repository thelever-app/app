import { describe, expect, it } from 'vitest';
import { CreateRoomRequestDto, CreateRoomResponseDto } from '../../http/create-room.ts';

describe('CreateRoomRequestDto', () => {
  const request = {
    nickname: 'Ana',
    ambience: 'classic',
    avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
    dilemmaLanguage: 'es',
  };

  it('should accept the nickname and the avatar of the host, and the language', () => {
    // Act & Assert
    expect(CreateRoomRequestDto.parse(request)).toEqual(request);
  });

  it('should reject an empty nickname or an identity sent by the client', () => {
    // Act & Assert
    expect(CreateRoomRequestDto.safeParse({ ...request, nickname: '' }).success).toBe(false);
    expect(CreateRoomRequestDto.safeParse({ ...request, identity: 'uid' }).success).toBe(false);
  });

  it('should reject a nickname longer than the screens let anyone write', () => {
    // Act & Assert
    expect(CreateRoomRequestDto.safeParse({ ...request, nickname: 'A'.repeat(21) }).success).toBe(
      false,
    );
  });

  it('should reject a missing avatar', () => {
    // Arrange
    const { avatar, ...withoutAvatar } = request;
    void avatar;

    // Act & Assert
    expect(CreateRoomRequestDto.safeParse(withoutAvatar).success).toBe(false);
  });

  it('should reject a language it does not know or a place, which the game no longer asks', () => {
    // Act & Assert
    expect(CreateRoomRequestDto.safeParse({ ...request, place: 'remote' }).success).toBe(false);
    expect(CreateRoomRequestDto.safeParse({ ...request, dilemmaLanguage: 'ja' }).success).toBe(
      false,
    );
  });
});

describe('CreateRoomResponseDto', () => {
  it('should carry the room, its code and the player of the host', () => {
    // Arrange
    const response = { roomId: 'room-1', code: 'K7M2Q', playerId: 'player-1' };

    // Act & Assert
    expect(CreateRoomResponseDto.parse(response)).toEqual(response);
  });
});
