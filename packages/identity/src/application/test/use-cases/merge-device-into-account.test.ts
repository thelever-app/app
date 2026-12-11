import { describe, expect, it } from 'vitest';
import { InMemoryAccountRepository } from '../../../adapters/in-memory/in-memory-account-repository.ts';
import { InMemoryFirstAccessRepository } from '../../../adapters/in-memory/in-memory-first-access-repository.ts';
import type { Randomness } from '../../../domain/ports/randomness.port.ts';
import type { DataKeptOnSigningOut } from '../../ports/data-kept-on-signing-out.port.ts';
import type { DataThatFollowsTheAccount } from '../../ports/data-that-follows-the-account.port.ts';
import type { PersonalDataStore } from '../../ports/personal-data-store.port.ts';
import { DeclareAgeUseCase } from '../../use-cases/declare-age.use-case.ts';
import { MergeDeviceIntoAccountUseCase } from '../../use-cases/merge-device-into-account.use-case.ts';
import { OpenAppUseCase } from '../../use-cases/open-app.use-case.ts';

const NOW = new Date('2026-12-10T10:00:00Z');

/** What a context keeps by identity, which follows the account. */
class FakeData implements DataThatFollowsTheAccount {
  readonly owners = new Map<string, string>();
  failing = false;

  async merge(device: string, account: string): Promise<void> {
    if (this.failing) throw new Error('the store is down');
    for (const [thing, owner] of this.owners) {
      if (owner === device) this.owners.set(thing, account);
    }
  }
}

/** The users of the authentication provider. */
class FakeIdentityProvider implements PersonalDataStore {
  readonly section = 'identity';
  readonly deleted: string[] = [];

  async export(): Promise<unknown> {
    return undefined;
  }

  async erase(identity: string): Promise<void> {
    this.deleted.push(identity);
  }
}

/** A different number each time, so that each identity gets a code of its own. */
class CountingRandomness implements Randomness {
  #next = 0;

  integer(maxExclusive: number): number {
    this.#next += 1;
    return this.#next % maxExclusive;
  }
}

/** The consents of a context, which go with the first access they were given in. */
class FakeConsents implements DataKeptOnSigningOut {
  readonly kept = new Map<string, string>();

  async copy(from: string, to: string): Promise<void> {
    const consent = this.kept.get(from);
    if (consent) this.kept.set(to, consent);
  }
}

function setUp() {
  const accounts = new InMemoryAccountRepository();
  const firstAccesses = new InMemoryFirstAccessRepository();
  const consents = new FakeConsents();
  const clock = { now: () => NOW };
  const randomness = new CountingRandomness();
  const leagues = new FakeData();
  const votes = new FakeData();
  const identityProvider = new FakeIdentityProvider();
  const commands: string[] = [];
  const useCase = new MergeDeviceIntoAccountUseCase({
    accounts,
    data: [leagues, votes],
    identityProvider,
    firstAccesses,
    consents: [consents],
    clock,
    randomness,
    runCommand: async (command) => {
      commands.push('command');
      return command();
    },
  });
  const declare = async (identity: string, birthYear: number) => {
    await new OpenAppUseCase(firstAccesses, clock, randomness).execute({ identity, country: 'ES' });
    await new DeclareAgeUseCase(firstAccesses, clock).execute({ identity, birthYear });
  };
  return {
    accounts,
    firstAccesses,
    consents,
    declare,
    leagues,
    votes,
    identityProvider,
    commands,
    useCase,
  };
}

describe('MergeDeviceIntoAccountUseCase', () => {
  it('should move the data of the device to the account, in one command', async () => {
    // Arrange
    const { leagues, votes, commands, useCase } = setUp();
    leagues.owners.set('Los del curro', 'uid-phone');
    votes.owners.set("today's dilemma", 'uid-phone');

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    expect(leagues.owners.get('Los del curro')).toBe('uid-ana');
    expect(votes.owners.get("today's dilemma")).toBe('uid-ana');
    expect(commands).toEqual(['command']);
  });

  it('should give a new account the first access and the consents of the device', async () => {
    // Arrange
    const { firstAccesses, consents, declare, useCase } = setUp();
    await declare('uid-phone', 1996);
    consents.kept.set('uid-phone', 'game consent of 2026-11');

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    const account = await firstAccesses.findByIdentity('uid-ana');
    const device = await firstAccesses.findByIdentity('uid-phone');
    expect(account?.toSnapshot()).toMatchObject({ region: 'eea', birthYear: 1996 });
    expect(account?.step(NOW)).toBe('done');
    expect(account?.requestCode).not.toBe(device?.requestCode);
    expect(consents.kept.get('uid-ana')).toBe('game consent of 2026-11');
  });

  it('should keep the first access and the consents of an account that declared its age', async () => {
    // Arrange
    const { firstAccesses, consents, declare, useCase } = setUp();
    await declare('uid-phone', 2007);
    await declare('uid-ana', 2001);
    consents.kept.set('uid-phone', 'game consent of 2026-12');
    consents.kept.set('uid-ana', 'game consent of 2026-11');

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    const account = await firstAccesses.findByIdentity('uid-ana');
    expect(account?.toSnapshot().birthYear).toBe(2001);
    expect(consents.kept.get('uid-ana')).toBe('game consent of 2026-11');
  });

  it('should give the account nothing of a device that did not declare its age', async () => {
    // Arrange
    const { firstAccesses, consents, useCase } = setUp();
    await new OpenAppUseCase(firstAccesses, { now: () => NOW }, new CountingRandomness()).execute({
      identity: 'uid-phone',
      country: 'ES',
    });
    consents.kept.set('uid-phone', 'nothing accepted yet');

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    expect(await firstAccesses.findByIdentity('uid-ana')).toBeUndefined();
    expect(consents.kept.has('uid-ana')).toBe(false);
  });

  it('should keep the identity of the device as one of the account, to delete and download it', async () => {
    // Arrange
    const { accounts, useCase } = setUp();

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    const account = await accounts.findByIdentity('uid-phone');
    expect(account?.identities).toEqual(['uid-ana', 'uid-phone']);
    expect(account?.toSnapshot().merged).toEqual([{ identity: 'uid-phone', mergedAt: NOW }]);
  });

  it('should delete the identity of the device from the provider once its data moved', async () => {
    // Arrange
    const { identityProvider, useCase } = setUp();

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    expect(identityProvider.deleted).toEqual(['uid-phone']);
  });

  it('should add each device to the same account', async () => {
    // Arrange
    const { accounts, useCase } = setUp();
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Act
    await useCase.execute({ device: 'uid-tablet', account: 'uid-ana' });

    // Assert
    const account = await accounts.findByIdentity('uid-ana');
    expect(account?.identities).toEqual(['uid-ana', 'uid-phone', 'uid-tablet']);
  });

  it('should do nothing when the device registered, since its identity is that of the account', async () => {
    // Arrange
    const { accounts, identityProvider, commands, useCase } = setUp();

    // Act
    await useCase.execute({ device: 'uid-ana', account: 'uid-ana' });

    // Assert
    expect(await accounts.findByIdentity('uid-ana')).toBeUndefined();
    expect(identityProvider.deleted).toEqual([]);
    expect(commands).toEqual([]);
  });

  it('should only delete the identity of the device again when the merge is done again', async () => {
    // Arrange
    const { leagues, identityProvider, commands, useCase } = setUp();
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });
    leagues.failing = true;

    // Act
    await useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    expect(commands).toEqual(['command']);
    expect(identityProvider.deleted).toEqual(['uid-phone', 'uid-phone']);
  });

  it('should keep the identity of the device when its data could not move, to try again', async () => {
    // Arrange
    const { leagues, identityProvider, useCase } = setUp();
    leagues.failing = true;

    // Act
    const merging = useCase.execute({ device: 'uid-phone', account: 'uid-ana' });

    // Assert
    await expect(merging).rejects.toThrow('the store is down');
    expect(identityProvider.deleted).toEqual([]);
  });
});
