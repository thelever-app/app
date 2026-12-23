import { describe, expect, it } from 'vitest';
import { goesBy, tellApart } from '../../services/tell-apart.ts';
import { MAXIMUM_NICKNAME_LENGTH, NicknameVO } from '../../vos/nickname.vo.ts';

const LONG = 'Maximiliano Fernando';

describe('tellApart', () => {
  it('should leave as they are the nicknames nobody shares', () => {
    // Arrange & Act
    const nicknames = tellApart(['Ana', 'Luis']);

    // Assert
    expect(nicknames).toEqual(['Ana', 'Luis']);
  });

  it('should number who shares theirs, and leave the numbers others wrote to them', () => {
    // Arrange & Act
    const nicknames = tellApart(['Luis', 'luís', 'Luis 2']);

    // Assert
    expect(nicknames).toEqual(['Luis', 'luís 3', 'Luis 2']);
  });

  it('should cut a nickname whose number would make it longer than a nickname can be', () => {
    // Arrange & Act
    const nicknames = tellApart([LONG, LONG, LONG]);

    // Assert
    expect(nicknames).toEqual([LONG, 'Maximiliano Fernan 2', 'Maximiliano Fernan 3']);
    expect(nicknames.every(({ length }) => length <= MAXIMUM_NICKNAME_LENGTH)).toBe(true);
  });

  it('should not cut an emoji in half', () => {
    // Arrange
    const emojis = '🚋'.repeat(10);

    // Act
    const nicknames = tellApart([emojis, emojis]);

    // Assert
    expect(nicknames[1]).toBe(`${'🚋'.repeat(9)} 2`);
  });
});

describe('goesBy', () => {
  it.each([
    ['Luis', 'luís', true],
    ['Luis 2', 'Luis', true],
    ['Maximiliano Fernan 2', LONG, true],
    ['Luisa 2', 'Luis', false],
    ['Marta', 'Luis', false],
  ])('should tell whether «%s» is «%s», with its number or without', (own, nickname, expected) => {
    // Arrange & Act
    const same = goesBy(new NicknameVO(own), new NicknameVO(nickname));

    // Assert
    expect(same).toBe(expected);
  });
});
