import { describe, expect, it } from 'vitest';
import { serverClock, whenPartsOf } from '../../src/sent-game/when.ts';

describe('whenPartsOf', () => {
  it('should say today, tomorrow, a day of the week or a date, by the days in between', () => {
    // Arrange
    const now = new Date(2026, 11, 2, 15, 0);

    // Act
    const kinds = [0, 1, 3, 7].map(
      (days) => whenPartsOf(new Date(2026, 11, 2 + days, 16, 0), now, 'es').kind,
    );

    // Assert
    expect(kinds).toEqual(['today', 'tomorrow', 'weekday', 'date']);
  });

  it('should write the hour and the day as the language does', () => {
    // Act
    const parts = whenPartsOf(new Date(2026, 11, 9, 16, 0), new Date(2026, 11, 2, 15, 0), 'es');

    // Assert
    expect(parts).toMatchObject({ time: '16:00', weekday: 'miércoles', day: '9' });
  });
});

describe('serverClock', () => {
  it('should correct the clock of the device with that of the server', () => {
    // Act
    const now = serverClock(new Date(Date.now() + 60_000).toISOString())();

    // Assert
    expect(Math.abs(now.getTime() - (Date.now() + 60_000))).toBeLessThan(1000);
  });
});
