import { describe, expect, it } from 'vitest';
import type { AccountRepository } from '../../application/ports/account-repository.port.ts';
import { Account } from '../../domain/entities/account.ts';

/** What every AccountRepository must do, in memory or in PostgreSQL (ADR 0002). */
export function describeAccountRepositoryContract(
  name: string,
  create: () => Promise<AccountRepository>,
): void {
  describe(`${name} (AccountRepository contract)`, () => {
    it('should give back an account as it was saved, by its own identity', async () => {
      // Arrange
      const repository = await create();
      const account = Account.open('TestAccount');
      account.merge('TestPhone', new Date('2026-12-10T10:00:00Z'));
      account.merge('TestTablet', new Date('2026-12-11T10:00:00Z'));

      // Act
      await repository.save(account);

      // Assert
      const found = await repository.findByIdentity('TestAccount');
      expect(found?.toSnapshot()).toEqual(account.toSnapshot());
    });

    it('should find the account by the identity of a device merged into it', async () => {
      // Arrange
      const repository = await create();
      const account = Account.open('TestAccount');
      account.merge('TestPhone', new Date('2026-12-10T10:00:00Z'));
      await repository.save(account);

      // Act
      const found = await repository.findByIdentity('TestPhone');

      // Assert
      expect(found?.identity).toBe('TestAccount');
      expect(await repository.findByIdentity('TestSomeoneElse')).toBeUndefined();
    });

    it('should keep a device merged after the account is saved again', async () => {
      // Arrange
      const repository = await create();
      const account = Account.open('TestAccount');
      account.merge('TestPhone', new Date('2026-12-10T10:00:00Z'));
      await repository.save(account);
      account.merge('TestTablet', new Date('2026-12-11T10:00:00Z'));

      // Act
      await repository.save(account);

      // Assert
      const found = await repository.findByIdentity('TestTablet');
      expect(found?.identities).toEqual(['TestAccount', 'TestPhone', 'TestTablet']);
    });

    it('should not keep an account before a device is merged into it', async () => {
      // Arrange
      const repository = await create();

      // Act
      await repository.save(Account.open('TestAccount'));

      // Assert
      expect(await repository.findByIdentity('TestAccount')).toBeUndefined();
    });

    it('should forget the account, by any of its identities', async () => {
      // Arrange
      const repository = await create();
      const account = Account.open('TestAccount');
      account.merge('TestPhone', new Date('2026-12-10T10:00:00Z'));
      await repository.save(account);

      // Act
      await repository.delete('TestPhone');

      // Assert
      expect(await repository.findByIdentity('TestAccount')).toBeUndefined();
      expect(await repository.findByIdentity('TestPhone')).toBeUndefined();
    });
  });
}
