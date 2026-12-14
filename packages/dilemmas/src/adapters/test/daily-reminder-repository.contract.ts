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

function on(identity: string): DailyReminder {
  const reminder = offered(identity);
  reminder.turnOn({ subscription: SUBSCRIPTION, timeZone: 'America/Mexico_City', language: 'en' });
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
