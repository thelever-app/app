import { describe, expect, it } from 'vitest';
import type { BlockedCreators } from '../../application/ports/blocked-creators.port.ts';

const REASONS = {
  facts: { es: 'TestHechos', en: 'TestFacts' },
  rule: '4.2',
  decidedAt: new Date('2026-12-23T10:00:00Z'),
};

/** What every BlockedCreators must do, in memory or in PostgreSQL (ADR 0002). */
export function describeBlockedCreatorsContract(
  name: string,
  create: () => Promise<BlockedCreators>,
): void {
  describe(`${name} (BlockedCreators contract)`, () => {
    it('should give why a player is blocked, and nothing of anyone else', async () => {
      // Arrange
      const blocked = await create();

      // Act
      await blocked.block('TestAna', REASONS);

      // Assert
      expect(await blocked.find('TestAna')).toEqual(REASONS);
      expect(await blocked.find('TestBea')).toBeUndefined();
    });

    it('should keep the reasons of the last block', async () => {
      // Arrange
      const blocked = await create();
      await blocked.block('TestAna', REASONS);
      const later = { ...REASONS, facts: { es: 'TestOtrosHechos' }, rule: '6' };

      // Act
      await blocked.block('TestAna', later);

      // Assert
      expect(await blocked.find('TestAna')).toEqual(later);
    });

    it('should let a blocked player create again, and do nothing with one who is not blocked', async () => {
      // Arrange
      const blocked = await create();
      await blocked.block('TestAna', REASONS);

      // Act
      await blocked.unblock('TestAna');
      await blocked.unblock('TestBea');

      // Assert
      expect(await blocked.find('TestAna')).toBeUndefined();
    });
  });
}
