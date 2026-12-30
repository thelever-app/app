import { DeclareAgeUseCase, GetFirstAccessUseCase, OpenAppUseCase } from '@thelever-app/identity';
import { InMemoryFirstAccessRepository } from '@thelever-app/identity/in-memory';
import { describe, expect, it } from 'vitest';
import { AgesInIdentity } from '../ages-in-identity.ts';

function setUp() {
  const clock = { now: () => new Date('2026-12-30T10:00:00Z') };
  const firstAccesses = new InMemoryFirstAccessRepository();
  return {
    openApp: new OpenAppUseCase(firstAccesses, clock, { integer: () => 7 }),
    declareAge: new DeclareAgeUseCase(firstAccesses, clock),
    ages: new AgesInIdentity(new GetFirstAccessUseCase(firstAccesses, clock)),
  };
}

describe('AgesInIdentity', () => {
  it('should take for an adult who declared being 18 or more', async () => {
    // Arrange
    const { ages, openApp, declareAge } = setUp();
    await openApp.execute({ identity: 'uid-ana', country: 'ES' });
    await declareAge.execute({ identity: 'uid-ana', birthYear: 1990 });

    // Act & Assert
    expect(await ages.isUnderEighteen('uid-ana')).toBe(false);
  });

  it('should take for under 18 who declared so', async () => {
    // Arrange
    const { ages, openApp, declareAge } = setUp();
    await openApp.execute({ identity: 'uid-luis', country: 'ES' });
    await declareAge.execute({ identity: 'uid-luis', birthYear: 2010, birthMonth: 5 });

    // Act & Assert
    expect(await ages.isUnderEighteen('uid-luis')).toBe(true);
  });

  it('should take for under 18 who has not declared their age, or never opened the app', async () => {
    // Arrange
    const { ages, openApp } = setUp();
    await openApp.execute({ identity: 'uid-ana', country: 'ES' });

    // Act & Assert
    expect(await ages.isUnderEighteen('uid-ana')).toBe(true);
    expect(await ages.isUnderEighteen('uid-nobody')).toBe(true);
  });
});
