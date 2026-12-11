import { describe, expect, it } from 'vitest';
import { Account } from '../../entities/account.ts';

const MERGED = new Date('2026-12-10T10:00:00Z');

describe('Account', () => {
  it('should have only its own identity when nothing has been merged into it', () => {
    // Act
    const account = Account.open('uid-ana');

    // Assert
    expect(account.identities).toEqual(['uid-ana']);
    expect(account.toSnapshot()).toEqual({ identity: 'uid-ana', merged: [] });
  });

  it('should have the identity of each device merged into it', () => {
    // Arrange
    const account = Account.open('uid-ana');

    // Act
    account.merge('uid-phone', MERGED);
    account.merge('uid-tablet', new Date('2026-12-11T10:00:00Z'));

    // Assert
    expect(account.identities).toEqual(['uid-ana', 'uid-phone', 'uid-tablet']);
    expect(account.hasMerged('uid-phone')).toBe(true);
    expect(account.hasMerged('uid-laptop')).toBe(false);
  });

  it('should keep the first time a device was merged when it is merged again', () => {
    // Arrange
    const account = Account.open('uid-ana');
    account.merge('uid-phone', MERGED);

    // Act
    account.merge('uid-phone', new Date('2026-12-11T10:00:00Z'));

    // Assert
    expect(account.toSnapshot().merged).toEqual([{ identity: 'uid-phone', mergedAt: MERGED }]);
  });

  it('should not merge its own identity into itself', () => {
    // Arrange
    const account = Account.open('uid-ana');

    // Act
    account.merge('uid-ana', MERGED);

    // Assert
    expect(account.identities).toEqual(['uid-ana']);
    expect(account.hasMerged('uid-ana')).toBe(false);
  });

  it('should come back from its snapshot as it was', () => {
    // Arrange
    const account = Account.open('uid-ana');
    account.merge('uid-phone', MERGED);

    // Act
    const again = Account.fromSnapshot(account.toSnapshot());

    // Assert
    expect(again.toSnapshot()).toEqual(account.toSnapshot());
  });
});
