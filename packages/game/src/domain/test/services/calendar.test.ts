import { describe, expect, it } from 'vitest';
import { addDays, dayOf, isTimeZone, startOfDay, weekOf } from '../../services/calendar.ts';

describe('the calendar', () => {
  it('names the day of an instant as the time zone lives it', () => {
    expect(dayOf(new Date('2026-12-10T22:59:59Z'), 'Europe/Madrid')).toBe('2026-12-10');
    expect(dayOf(new Date('2026-12-10T23:00:00Z'), 'Europe/Madrid')).toBe('2026-12-11');
    expect(dayOf(new Date('2026-12-11T05:59:59Z'), 'America/Mexico_City')).toBe('2026-12-10');
    expect(dayOf(new Date('2026-12-10T15:00:00Z'), 'Asia/Tokyo')).toBe('2026-12-11');
  });

  it('follows summer time', () => {
    expect(dayOf(new Date('2026-07-10T21:59:59Z'), 'Europe/Madrid')).toBe('2026-07-10');
    expect(dayOf(new Date('2026-07-10T22:00:00Z'), 'Europe/Madrid')).toBe('2026-07-11');
  });

  it('starts a day at midnight of the time zone', () => {
    expect(startOfDay('2026-12-11', 'Europe/Madrid')).toEqual(new Date('2026-12-10T23:00:00Z'));
    expect(startOfDay('2026-07-11', 'Europe/Madrid')).toEqual(new Date('2026-07-10T22:00:00Z'));
    expect(startOfDay('2026-12-11', 'America/Mexico_City')).toEqual(
      new Date('2026-12-11T06:00:00Z'),
    );
    expect(startOfDay('2026-12-11', 'Asia/Tokyo')).toEqual(new Date('2026-12-10T15:00:00Z'));
  });

  it('starts the days around a change of the clock at their own midnight', () => {
    expect(startOfDay('2026-03-29', 'Europe/Madrid')).toEqual(new Date('2026-03-28T23:00:00Z'));
    expect(startOfDay('2026-03-30', 'Europe/Madrid')).toEqual(new Date('2026-03-29T22:00:00Z'));
    expect(startOfDay('2026-10-25', 'Europe/Madrid')).toEqual(new Date('2026-10-24T22:00:00Z'));
    expect(startOfDay('2026-10-26', 'Europe/Madrid')).toEqual(new Date('2026-10-25T23:00:00Z'));
  });

  it('knows which time zones exist', () => {
    expect(isTimeZone('America/Argentina/Buenos_Aires')).toBe(true);
    expect(isTimeZone('Mars/Olympus_Mons')).toBe(false);
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('puts a day in its week, from Monday to Sunday', () => {
    expect(weekOf('2026-12-10')).toEqual({ monday: '2026-12-07', sunday: '2026-12-13' });
    expect(weekOf('2026-12-07')).toEqual({ monday: '2026-12-07', sunday: '2026-12-13' });
    expect(weekOf('2026-12-13')).toEqual({ monday: '2026-12-07', sunday: '2026-12-13' });
  });
});

describe('a day that starts at 1:00 because the clock changes at midnight', () => {
  it('should start at its first instant, not an hour before, still in the day before', () => {
    const start = startOfDay('2026-09-06', 'America/Santiago');

    expect(dayOf(start, 'America/Santiago')).toBe('2026-09-06');
    expect(dayOf(new Date(start.getTime() - 1), 'America/Santiago')).toBe('2026-09-05');
  });
});
