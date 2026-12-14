import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { closingOf } from '../../src/sent-game/sent-status.tsx';

const t = ((key: string) => key) as unknown as TFunction;

describe('closingOf', () => {
  it('should say the hour today, the day and the hour this week, and the date a week away', () => {
    // Arrange
    const now = new Date(2026, 11, 2, 15, 0);

    // Act
    const shorts = [0, 3, 7].map(
      (days) => closingOf(new Date(2026, 11, 2 + days, 16, 0), now, t, 'es').short,
    );

    // Assert
    expect(shorts).toEqual(['16:00', 'sáb, 16:00', 'mié 9, 16:00']);
  });
});
