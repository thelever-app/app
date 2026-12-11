import { describe, expect, it } from 'vitest';
import { InMemoryAcceptanceRepository } from '../../../adapters/in-memory/in-memory-acceptance-repository.ts';
import { InMemoryAnalyticsObjectionRepository } from '../../../adapters/in-memory/in-memory-analytics-objection-repository.ts';
import { Acceptances } from '../../../domain/entities/acceptances.ts';
import type { PublishedVersions } from '../../../domain/vos/legal-document.vo.ts';
import { CopyConsentUseCase } from '../../use-cases/copy-consent.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';

const ACCOUNT_OBJECTED = new Date('2026-12-01T10:00:00Z');
const DEVICE_OBJECTED = new Date('2026-12-05T10:00:00Z');
const PUBLISHED: PublishedVersions = [
  { document: 'terms-of-use', version: 1, asksAgain: true },
  { document: 'game-consent', version: 1, asksAgain: true },
];

function setUp() {
  const acceptances = new InMemoryAcceptanceRepository();
  const objections = new InMemoryAnalyticsObjectionRepository();
  const eventsErased: string[] = [];
  const events = { erase: async (identity: string) => void eventsErased.push(identity) };
  return {
    acceptances,
    objections,
    eventsErased,
    merge: new MergeIdentityUseCase(objections, events),
    copy: new CopyConsentUseCase(acceptances, objections),
  };
}

describe('MergeIdentityUseCase', () => {
  it('should pass the objection of the device to the account, and erase what the account recorded', async () => {
    // Arrange
    const { merge, objections, eventsErased } = setUp();
    await objections.object('uid-phone', DEVICE_OBJECTED);

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await objections.objectedAt('uid-account')).toEqual(DEVICE_OBJECTED);
    expect(await objections.objectedAt('uid-phone')).toBeUndefined();
    expect(eventsErased).toEqual(['uid-account']);
  });

  it('should keep the objection of the account, and erase what the device recorded', async () => {
    // Arrange
    const { merge, objections, eventsErased } = setUp();
    await objections.object('uid-account', ACCOUNT_OBJECTED);

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await objections.objectedAt('uid-account')).toEqual(ACCOUNT_OBJECTED);
    expect(eventsErased).toEqual(['uid-phone']);
  });

  it('should keep the first objection when both objected, and erase nothing more', async () => {
    // Arrange
    const { merge, objections, eventsErased } = setUp();
    await objections.object('uid-account', ACCOUNT_OBJECTED);
    await objections.object('uid-phone', DEVICE_OBJECTED);

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await objections.objectedAt('uid-account')).toEqual(ACCOUNT_OBJECTED);
    expect(await objections.objectedAt('uid-phone')).toBeUndefined();
    expect(eventsErased).toEqual([]);
  });

  it('should change nothing when neither objected', async () => {
    // Arrange
    const { merge, objections, eventsErased } = setUp();

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect(await objections.objectedAt('uid-account')).toBeUndefined();
    expect(eventsErased).toEqual([]);
  });
});

describe('CopyConsentUseCase', () => {
  it('should give the new device what the account accepted, as it accepted it, and its objection', async () => {
    // Arrange
    const { copy, acceptances, objections } = setUp();
    const accepted = Acceptances.none('uid-account');
    accepted.accept('terms-of-use', 1, PUBLISHED, ACCOUNT_OBJECTED);
    accepted.accept('game-consent', 1, PUBLISHED, ACCOUNT_OBJECTED);
    accepted.withdraw('game-consent', DEVICE_OBJECTED);
    await acceptances.save(accepted);
    await objections.object('uid-account', ACCOUNT_OBJECTED);

    // Act
    await copy.execute({ from: 'uid-account', to: 'uid-new-device' });

    // Assert
    expect((await acceptances.findByIdentity('uid-new-device')).toSnapshot()).toEqual({
      identity: 'uid-new-device',
      accepted: accepted.toSnapshot().accepted,
    });
    expect(await objections.objectedAt('uid-new-device')).toEqual(ACCOUNT_OBJECTED);
    expect((await acceptances.findByIdentity('uid-account')).toSnapshot()).toEqual(
      accepted.toSnapshot(),
    );
  });

  it('should give the new device no objection when the account has none', async () => {
    // Arrange
    const { copy, objections } = setUp();

    // Act
    await copy.execute({ from: 'uid-account', to: 'uid-new-device' });

    // Assert
    expect(await objections.objectedAt('uid-new-device')).toBeUndefined();
  });
});
