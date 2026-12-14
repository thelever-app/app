import { describe, expect, it } from 'vitest';
import { DailyReminder, NOTICES_UNOPENED_TO_TURN_OFF } from '../../entities/daily-reminder.ts';
import { InvalidLanguageError } from '../../errors/invalid-language.error.ts';
import { InvalidPushSubscriptionError } from '../../errors/invalid-push-subscription.error.ts';
import { InvalidTimeZoneError } from '../../errors/invalid-time-zone.error.ts';

const SUBSCRIPTION = {
  endpoint: 'https://push.example/abc',
  keys: { p256dh: 'BPublicKey', auth: 'secret' },
};

/** 19:00 in Madrid on 14 December 2026, winter time. */
const SEVEN_IN_MADRID = new Date('2026-12-14T18:00:00Z');

function offered(timeZone = 'Europe/Madrid'): DailyReminder {
  return DailyReminder.offer({ identity: 'ana', timeZone, language: 'es' });
}

function on(timeZone = 'Europe/Madrid'): DailyReminder {
  const reminder = offered(timeZone);
  reminder.turnOn({ subscription: SUBSCRIPTION, timeZone, language: 'es' });
  return reminder;
}

function notifiedInARow(reminder: DailyReminder, notices: number): void {
  for (let day = 1; day <= notices; day++) {
    reminder.notify(`2026-11-${String(day).padStart(2, '0')}`);
  }
}

describe('the daily reminder', () => {
  it('is off once offered, until the player turns it on', () => {
    const reminder = offered();

    expect(reminder.isOn).toBe(false);
    expect(reminder.dayDueAt(SEVEN_IN_MADRID)).toBeUndefined();
  });

  it('is due at 19:00 in the time zone of the device, on its day there', () => {
    expect(on().dayDueAt(SEVEN_IN_MADRID)).toBe('2026-12-14');
    expect(on().dayDueAt(new Date('2026-12-14T17:00:00Z'))).toBeUndefined();
    expect(on('America/Mexico_City').dayDueAt(SEVEN_IN_MADRID)).toBeUndefined();
    expect(on('America/Mexico_City').dayDueAt(new Date('2026-12-15T01:00:00Z'))).toBe('2026-12-14');
  });

  it('is due at 19:30 where the clock is half an hour off the hour', () => {
    expect(on('Asia/Kolkata').dayDueAt(new Date('2026-12-14T14:00:00Z'))).toBe('2026-12-14');
  });

  it('is due once a day', () => {
    const reminder = on();
    reminder.notify('2026-12-14');

    expect(reminder.dayDueAt(SEVEN_IN_MADRID)).toBeUndefined();
    expect(reminder.dayDueAt(new Date('2026-12-15T18:00:00Z'))).toBe('2026-12-15');
  });

  it(`turns off instead of notifying after ${NOTICES_UNOPENED_TO_TURN_OFF} notices in a row not opened`, () => {
    const reminder = on();
    notifiedInARow(reminder, NOTICES_UNOPENED_TO_TURN_OFF);

    expect(reminder.notify('2026-12-14')).toBe(false);
    expect(reminder.isOn).toBe(false);
  });

  it('counts the notices not opened again from an opened one', () => {
    const reminder = on();
    notifiedInARow(reminder, NOTICES_UNOPENED_TO_TURN_OFF - 1);
    reminder.opened();
    notifiedInARow(reminder, NOTICES_UNOPENED_TO_TURN_OFF - 1);

    expect(reminder.notify('2026-12-14')).toBe(true);
    expect(reminder.isOn).toBe(true);
  });

  it('counts from nothing when it is turned on again', () => {
    const reminder = on();
    notifiedInARow(reminder, NOTICES_UNOPENED_TO_TURN_OFF);
    reminder.notify('2026-12-13');
    reminder.turnOn({ subscription: SUBSCRIPTION, timeZone: 'Europe/Madrid', language: 'es' });

    expect(reminder.notify('2026-12-14')).toBe(true);
  });

  it('forgets the subscription when turned off', () => {
    const reminder = on();
    reminder.turnOff();

    expect(reminder.isOn).toBe(false);
    expect(reminder.toSnapshot().subscription).toBeNull();
  });

  it('takes the time zone and the language of the device each time the player votes', () => {
    const reminder = on();
    reminder.votedFrom({ timeZone: 'America/Mexico_City', language: 'en' });

    expect(reminder.dayDueAt(SEVEN_IN_MADRID)).toBeUndefined();
    expect(reminder.language).toBe('en');
  });

  it('takes only time zones IANA knows, language codes and complete subscriptions', () => {
    expect(() => offered('Europe/Atlantis')).toThrow(InvalidTimeZoneError);
    expect(() =>
      DailyReminder.offer({ identity: 'ana', timeZone: 'Europe/Madrid', language: 'spanish' }),
    ).toThrow(InvalidLanguageError);
    expect(() =>
      offered().turnOn({
        subscription: { endpoint: 'http://push.example/abc', keys: SUBSCRIPTION.keys },
        timeZone: 'Europe/Madrid',
        language: 'es',
      }),
    ).toThrow(InvalidPushSubscriptionError);
    expect(() =>
      offered().turnOn({
        subscription: { endpoint: SUBSCRIPTION.endpoint, keys: { p256dh: '', auth: 'secret' } },
        timeZone: 'Europe/Madrid',
        language: 'es',
      }),
    ).toThrow(InvalidPushSubscriptionError);
  });

  it('is restored as it was kept', () => {
    const reminder = on();
    notifiedInARow(reminder, 3);

    const restored = DailyReminder.fromSnapshot(reminder.toSnapshot());

    expect(restored.toSnapshot()).toEqual(reminder.toSnapshot());
    expect(restored.toSnapshot()).toEqual({
      identity: 'ana',
      subscription: SUBSCRIPTION,
      timeZone: 'Europe/Madrid',
      language: 'es',
      lastNotifiedOn: '2026-11-03',
      unopenedInARow: 3,
    });
  });

  it('passes to another identity', () => {
    expect(on().of('account').identity).toBe('account');
  });
});
