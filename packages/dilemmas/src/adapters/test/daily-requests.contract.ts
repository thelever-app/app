import { describe, expect, it } from 'vitest';
import type { DailyRequests } from '../../application/ports/daily-requests.port.ts';

/** What every DailyRequests must do, in memory or in PostgreSQL (ADR 0002). */
export function describeDailyRequestsContract(
  name: string,
  create: () => Promise<DailyRequests>,
): void {
  describe(`${name} (DailyRequests contract)`, () => {
    it('should count up to the limit, by player, kind and day', async () => {
      // Arrange
      const requests = await create();
      await requests.take('TestAna', 'save', '2026-12-16', 2);
      await requests.take('TestAna', 'save', '2026-12-16', 2);

      // Act
      const taken = [
        await requests.take('TestAna', 'save', '2026-12-16', 2),
        await requests.take('TestAna', 'preview', '2026-12-16', 2),
        await requests.take('TestBea', 'save', '2026-12-16', 2),
        await requests.take('TestAna', 'save', '2026-12-17', 2),
      ];

      // Assert
      expect(taken).toEqual([false, true, true, true]);
    });

    it('should count no more than the limit of requests asked for at once', async () => {
      // Arrange
      const requests = await create();

      // Act
      const taken = await Promise.all(
        Array.from({ length: 5 }, () => requests.take('TestAna', 'preview', '2026-12-16', 3)),
      );

      // Assert
      expect(taken.filter(Boolean)).toHaveLength(3);
    });

    it('should forget the days before one, and say how many players and kinds it forgot', async () => {
      // Arrange
      const requests = await create();
      await requests.take('TestAna', 'preview', '2026-12-15', 1);
      await requests.take('TestAna', 'save', '2026-12-15', 1);
      await requests.take('TestBea', 'save', '2026-12-16', 1);

      // Act
      const forgotten = await requests.forgetBefore('2026-12-16');

      // Assert
      expect(forgotten).toBe(2);
      expect(await requests.take('TestAna', 'preview', '2026-12-15', 1)).toBe(true);
      expect(await requests.take('TestBea', 'save', '2026-12-16', 1)).toBe(false);
    });

    it('should forget what a player asked for, and nothing of the others', async () => {
      // Arrange
      const requests = await create();
      await requests.take('TestAna', 'save', '2026-12-16', 1);
      await requests.take('TestBea', 'save', '2026-12-16', 1);

      // Act
      await requests.forgetOf('TestAna');

      // Assert
      expect(await requests.take('TestAna', 'save', '2026-12-16', 1)).toBe(true);
      expect(await requests.take('TestBea', 'save', '2026-12-16', 1)).toBe(false);
    });
  });
}
