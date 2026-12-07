import { describe, expect, it } from 'vitest';
import { runnersUpOf } from '../../src/results/title-screen.tsx';

describe('runnersUpOf', () => {
  it('should join people alone in one list', () => {
    // Act
    const names = runnersUpOf([['Ana'], ['Luis (tú)']], 'es');

    // Assert
    expect(names).toBe('Ana y Luis (tú)');
  });

  it('should set two tied pairs apart, each pair joined on its own', () => {
    // Act
    const names = runnersUpOf(
      [
        ['Ana', 'Marta'],
        ['Luis (tú)', 'Marta'],
      ],
      'es',
    );

    // Assert
    expect(names).toBe('Ana y Marta / Luis (tú) y Marta');
  });

  it('should name each group once, and each name once within its group', () => {
    // Act
    const names = runnersUpOf(
      [
        ['Ana', 'Marta'],
        ['Marta', 'Ana'],
        ['Luis', 'Luis'],
      ],
      'en',
    );

    // Assert
    expect(names).toBe('Ana and Marta / Luis');
  });
});
