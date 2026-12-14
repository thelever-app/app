import { describe, expect, it } from 'vitest';
import type { DailyReminderRepository } from '../../application/ports/daily-reminder-repository.port.ts';
import { DailyReminder } from '../../domain/entities/daily-reminder.ts';

const SUBSCRIPTION = {
  endpoint: 'https://push.example/TestEndpoint',
  keys: { p256dh: 'TestP256dh', auth: 'TestAuth' },
};

function offered(identity: string): DailyReminder {
  return DailyReminder.offer({ identity, timeZone: 'Europe/Madrid', language: 'es' });
}

function on(identity: string, endpoint = SUBSCRIPTION.endpoint): DailyReminder {
  const reminder = offered(identity);
  reminder.turnOn({
    subscription: { ...SUBSCRIPTION, endpoint },
    timeZone: 'America/Mexico_City',
    language: 'en',
  });
  return reminder;
}

/** What every DailyReminderRepository must do, in memory or in PostgreSQL (ADR 0002). */
export function describeDailyReminderRepositoryContract(
  name: string,
  create: () => Promise<DailyReminderRepository>,
): void {
  describe(`${name} (DailyReminderRepository contract)`, () => {
    it('should find the reminder of an identity as it was saved last', async () => {
      // Arrange
      const repository = await create();
      const reminder = on('TestIdentity');
      await repository.save(offered('TestIdentity'));
      reminder.notify('2026-12-14');

      // Act
      await repository.save(reminder);

      // Assert
      expect((await repository.find('TestIdentity'))?.toSnapshot()).toEqual(reminder.toSnapshot());
      expect(await repository.find('TestOtherIdentity')).toBeUndefined();
    });

    it('should find only the reminders that are on', async () => {
      // Arrange
      const repository = await create();
      await repository.save(on('TestOn'));
      await repository.save(offered('TestOffered'));

      // Act
      const found = await repository.findOn();

      // Assert
      expect(found.map(({ identity }) => identity)).toEqual(['TestOn']);
    });

    it('should find the reminders on with a browser', async () => {
      // Arrange
      const repository = await create();
      await repository.save(on('TestAccount', 'https://push.example/TestShared'));
      await repository.save(on('TestDevice', 'https://push.example/TestShared'));
      await repository.save(on('TestOther', 'https://push.example/TestOther'));
      const off = on('TestOff', 'https://push.example/TestShared');
      off.turnOff();
      await repository.save(off);

      // Act
      const found = await repository.findOnWith('https://push.example/TestShared');

      // Assert
      expect(found.map(({ identity }) => identity).sort()).toEqual(['TestAccount', 'TestDevice']);
    });

    it('should save a notice sent only while the reminder is kept on with that browser', async () => {
      // Arrange
      const repository = await create();
      const kept = on('TestKept');
      const turnedOff = on('TestTurnedOff');
      const erased = on('TestErased');
      for (const reminder of [kept, turnedOff, erased]) await repository.save(reminder);
      const off = on('TestTurnedOff');
      off.turnOff();
      await repository.save(off);
      await repository.forget('TestErased');
      for (const reminder of [kept, turnedOff, erased]) reminder.notify('2026-12-14');

      // Act
      for (const reminder of [kept, turnedOff, erased]) {
        await repository.saveNotified(reminder, SUBSCRIPTION.endpoint);
      }

      // Assert
      expect((await repository.find('TestKept'))?.toSnapshot()).toEqual(kept.toSnapshot());
      expect((await repository.find('TestTurnedOff'))?.isOn).toBe(false);
      expect(await repository.find('TestErased')).toBeUndefined();
    });

    it('should forget the reminder of an identity', async () => {
      // Arrange
      const repository = await create();
      await repository.save(on('TestIdentity'));
      await repository.save(on('TestOtherIdentity'));

      // Act
      await repository.forget('TestIdentity');

      // Assert
      expect(await repository.find('TestIdentity')).toBeUndefined();
      expect(await repository.find('TestOtherIdentity')).toBeDefined();
    });
  });
}
