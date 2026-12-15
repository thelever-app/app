import { describe, expect, it } from 'vitest';
import { lastDayOf, previousWeekOf, weekOf } from '../../services/world-week.ts';

describe('the week of the world ranking', () => {
  it.each([
    ['2026-12-14', '2026-12-14'],
    ['2026-12-16', '2026-12-14'],
    ['2026-12-20', '2026-12-14'],
    ['2026-12-21', '2026-12-21'],
    ['2027-01-01', '2026-12-28'],
  ])('of the day %s starts on Monday %s', (day, monday) => {
    expect(weekOf(day)).toBe(monday);
  });

  it('ends on its Sunday', () => {
    expect(lastDayOf('2026-12-28')).toBe('2027-01-03');
  });

  it('comes after the week before, which started seven days earlier', () => {
    expect(previousWeekOf('2027-01-04')).toBe('2026-12-28');
  });
});
