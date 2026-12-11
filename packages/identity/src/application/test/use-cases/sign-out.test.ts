import { describe, expect, it } from 'vitest';
import { InMemoryFirstAccessRepository } from '../../../adapters/in-memory/in-memory-first-access-repository.ts';
import type { Randomness } from '../../../domain/ports/randomness.port.ts';
import { FirstAccessNotBegunError } from '../../errors/first-access-not-begun.error.ts';
import type { DataKeptOnSigningOut } from '../../ports/data-kept-on-signing-out.port.ts';
import { DeclareAgeUseCase } from '../../use-cases/declare-age.use-case.ts';
import { OpenAppUseCase } from '../../use-cases/open-app.use-case.ts';
import { SignOutUseCase } from '../../use-cases/sign-out.use-case.ts';

const NOW = new Date('2026-12-10T10:00:00Z');

/** A different number each time, so that each identity gets a code of its own. */
class CountingRandomness implements Randomness {
  #next = 0;

  integer(maxExclusive: number): number {
    this.#next += 1;
    return this.#next % maxExclusive;
  }
}

/** What a context keeps by identity, which the device keeps a copy of. */
class FakeConsents implements DataKeptOnSigningOut {
  readonly kept = new Map<string, string>();

  async copy(account: string, device: string): Promise<void> {
    const consent = this.kept.get(account);
    if (consent) this.kept.set(device, consent);
  }
}

async function setUp() {
  const firstAccesses = new InMemoryFirstAccessRepository();
  const clock = { now: () => NOW };
  const randomness = new CountingRandomness();
  const consents = new FakeConsents();
  const openApp = new OpenAppUseCase(firstAccesses, clock, randomness);
  await openApp.execute({ identity: 'uid-ana', country: 'ES' });
  await new DeclareAgeUseCase(firstAccesses, clock).execute({
    identity: 'uid-ana',
    birthYear: 1996,
  });
  consents.kept.set('uid-ana', 'game consent of 2026-11');
  const useCase = new SignOutUseCase({ firstAccesses, data: [consents], clock, randomness });
  return { firstAccesses, consents, openApp, useCase };
}

describe('SignOutUseCase', () => {
  it('should give the new identity of the device the first access of the account', async () => {
    // Arrange
    const { firstAccesses, useCase } = await setUp();

    // Act
    await useCase.execute({ account: 'uid-ana', device: 'uid-new' });

    // Assert
    const device = await firstAccesses.findByIdentity('uid-new');
    const account = await firstAccesses.findByIdentity('uid-ana');
    expect(device?.toSnapshot()).toMatchObject({ region: 'eea', birthYear: 1996 });
    expect(device?.step(NOW)).toBe('done');
    expect(device?.requestCode).not.toBe(account?.requestCode);
  });

  it('should keep the request code of a device that already opened the app', async () => {
    // Arrange
    const { firstAccesses, openApp, useCase } = await setUp();
    await openApp.execute({ identity: 'uid-new', country: 'ES' });
    const code = (await firstAccesses.findByIdentity('uid-new'))?.requestCode;

    // Act
    await useCase.execute({ account: 'uid-ana', device: 'uid-new' });

    // Assert
    const device = await firstAccesses.findByIdentity('uid-new');
    expect(device?.requestCode).toBe(code);
    expect(device?.toSnapshot().birthYear).toBe(1996);
  });

  it('should give the device a copy of what the other contexts keep on signing out', async () => {
    // Arrange
    const { consents, useCase } = await setUp();

    // Act
    await useCase.execute({ account: 'uid-ana', device: 'uid-new' });

    // Assert
    expect(consents.kept.get('uid-new')).toBe('game consent of 2026-11');
    expect(consents.kept.get('uid-ana')).toBe('game consent of 2026-11');
  });

  it('should refuse an account that never opened the app', async () => {
    // Arrange
    const { useCase } = await setUp();

    // Act
    const signingOut = useCase.execute({ account: 'uid-nobody', device: 'uid-new' });

    // Assert
    await expect(signingOut).rejects.toThrow(FirstAccessNotBegunError);
  });
});
