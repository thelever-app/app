import { describe, expect, it } from 'vitest';
import { AVATAR_FACES, AVATAR_HAIRS, AvatarVO, PLAYER_COLORS } from '../../vos/avatar.vo.ts';
import { InvalidAvatarError } from '../../errors/invalid-avatar.error.ts';

describe('AvatarVO', () => {
  it('should keep its face, its hair and its colour', () => {
    // Act
    const avatar = new AvatarVO('face-03', 'hair-29', 'turquoise');

    // Assert
    expect(avatar.face).toBe('face-03');
    expect(avatar.hair).toBe('hair-29');
    expect(avatar.color).toBe('turquoise');
  });

  it('should have forty-six faces and sixty hairs', () => {
    // Assert
    expect(AVATAR_FACES).toHaveLength(46);
    expect(AVATAR_FACES[45]).toBe('face-46');
    expect(AVATAR_HAIRS).toHaveLength(60);
    expect(AVATAR_HAIRS[59]).toBe('hair-60');
  });

  it('should throw an error for a face that does not exist', () => {
    // Act & Assert
    expect(() => new AvatarVO('face-47', 'hair-01', 'turquoise')).toThrow(InvalidAvatarError);
  });

  it('should throw an error for a hair that does not exist', () => {
    // Act & Assert
    expect(() => new AvatarVO('face-03', 'hair-61', 'turquoise')).toThrow(InvalidAvatarError);
  });

  it('should throw an error for a colour that does not exist', () => {
    // Act & Assert
    expect(() => new AvatarVO('face-03', 'hair-01', 'teal')).toThrow(InvalidAvatarError);
  });

  it('should be equal to another avatar only with the same face, hair and colour', () => {
    // Arrange
    const avatar = new AvatarVO('face-03', 'hair-01', 'turquoise');

    // Act & Assert
    expect(avatar.equals(new AvatarVO('face-03', 'hair-01', 'turquoise'))).toBe(true);
    expect(avatar.equals(new AvatarVO('face-04', 'hair-01', 'turquoise'))).toBe(false);
    expect(avatar.equals(new AvatarVO('face-03', 'hair-02', 'turquoise'))).toBe(false);
    expect(avatar.equals(new AvatarVO('face-03', 'hair-01', 'coral'))).toBe(false);
  });

  it('should offer an avatar for every face, hair and colour, enough for a full room of 50', () => {
    // Act
    const all = AvatarVO.all();

    // Assert
    expect(all).toHaveLength(AVATAR_FACES.length * AVATAR_HAIRS.length * PLAYER_COLORS.length);
    expect(all.length).toBeGreaterThanOrEqual(50);
  });
});
