import { describe, expect, it } from 'vitest';
import { InMemoryAcceptanceRepository } from '../../../adapters/in-memory/in-memory-acceptance-repository.ts';
import { InMemoryAnalyticsObjectionRepository } from '../../../adapters/in-memory/in-memory-analytics-objection-repository.ts';
import { InMemoryResearchConsentRepository } from '../../../adapters/in-memory/in-memory-research-consent-repository.ts';
import { Acceptances } from '../../../domain/entities/acceptances.ts';
import { ResearchConsent } from '../../../domain/entities/research-consent.ts';
import type { PublishedVersions } from '../../../domain/vos/legal-document.vo.ts';
import { CopyConsentUseCase } from '../../use-cases/copy-consent.use-case.ts';
import { CopyResearchConsentUseCase } from '../../use-cases/copy-research-consent.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';

const ACCOUNT_OBJECTED = new Date('2026-12-01T10:00:00Z');
const DEVICE_OBJECTED = new Date('2026-12-05T10:00:00Z');
const SIGNED_IN = new Date('2026-12-30T10:00:00Z');
const CURRENT = { research: 1, 'commercial-licence': 1 };
const PUBLISHED: PublishedVersions = [
  { document: 'terms-of-use', version: 1, asksAgain: true },
  { document: 'game-consent', version: 1, asksAgain: true },
];

function setUp() {
  const acceptances = new InMemoryAcceptanceRepository();
  const objections = new InMemoryAnalyticsObjectionRepository();
  const researchConsents = new InMemoryResearchConsentRepository();
  const eventsErased: string[] = [];
  const events = { erase: async (identity: string) => void eventsErased.push(identity) };
  return {
    acceptances,
    objections,
    researchConsents,
    eventsErased,
    merge: new MergeIdentityUseCase(objections, events, researchConsents, {
      now: () => SIGNED_IN,
    }),
    copy: new CopyConsentUseCase(acceptances, objections),
    copyResearch: new CopyResearchConsentUseCase(researchConsents, {
      next: () => 'research-id-of-the-device',
    }),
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

describe('MergeIdentityUseCase, with the research consent', () => {
  it('should pass to an account that was never asked what the device answered, with its research id', async () => {
    // Arrange
    const { merge, researchConsents } = setUp();
    const device = ResearchConsent.unanswered('uid-phone');
    device.giveResearch(
      1,
      'research-id-1',
      { research: 1, 'commercial-licence': 1 },
      DEVICE_OBJECTED,
    );
    device.answer(DEVICE_OBJECTED);
    await researchConsents.save(device);

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect((await researchConsents.findByIdentity('uid-account')).toSnapshot()).toMatchObject({
      research: { version: 1, givenAt: DEVICE_OBJECTED, withdrawnAt: null },
      researchId: 'research-id-1',
      answeredAt: DEVICE_OBJECTED,
    });
    expect((await researchConsents.findByIdentity('uid-phone')).isAnswered).toBe(false);
  });

  it('should keep what the account answered, and retire the research id of the device', async () => {
    // Arrange
    const { merge, researchConsents } = setUp();
    const device = ResearchConsent.unanswered('uid-phone');
    device.giveResearch(
      1,
      'research-id-1',
      { research: 1, 'commercial-licence': 1 },
      DEVICE_OBJECTED,
    );
    await researchConsents.save(device);
    const account = ResearchConsent.unanswered('uid-account');
    account.answer(ACCOUNT_OBJECTED);
    await researchConsents.save(account);

    // Act
    await merge.execute({ from: 'uid-phone', into: 'uid-account' });

    // Assert
    expect((await researchConsents.findByIdentity('uid-account')).toSnapshot()).toMatchObject({
      research: null,
      researchId: null,
      retiredResearchIds: [{ researchId: 'research-id-1', retiredAt: SIGNED_IN }],
    });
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

describe('CopyResearchConsentUseCase', () => {
  it('should give the new device what the account answered to the research question, with a research id of its own', async () => {
    // Arrange
    const { copyResearch, researchConsents } = setUp();
    const account = ResearchConsent.unanswered('uid-account');
    account.giveResearch(1, 'research-id-of-the-account', CURRENT, ACCOUNT_OBJECTED);
    account.answer(ACCOUNT_OBJECTED);
    await researchConsents.save(account);

    // Act
    await copyResearch.execute({ from: 'uid-account', to: 'uid-phone' });

    // Assert
    const device = await researchConsents.findByIdentity('uid-phone');
    expect(device.versionOf('research')).toBe(1);
    expect(device.isAnswered).toBe(true);
    expect(device.researchId).toBe('research-id-of-the-device');
    expect((await researchConsents.findByIdentity('uid-account')).researchId).toBe(
      'research-id-of-the-account',
    );
  });

  it('should keep what the new device withdrew when signing out is tried again', async () => {
    // Arrange
    const { copyResearch, researchConsents } = setUp();
    const account = ResearchConsent.unanswered('uid-account');
    account.giveResearch(1, 'research-id-of-the-account', CURRENT, ACCOUNT_OBJECTED);
    account.answer(ACCOUNT_OBJECTED);
    await researchConsents.save(account);
    await copyResearch.execute({ from: 'uid-account', to: 'uid-phone' });
    const device = await researchConsents.findByIdentity('uid-phone');
    device.withdrawResearch(SIGNED_IN);
    await researchConsents.save(device);

    // Act
    await copyResearch.execute({ from: 'uid-account', to: 'uid-phone' });

    // Assert
    const kept = await researchConsents.findByIdentity('uid-phone');
    expect(kept.versionOf('research')).toBeUndefined();
    expect(kept.toSnapshot().retiredResearchIds).toEqual([
      { researchId: 'research-id-of-the-device', retiredAt: SIGNED_IN },
    ]);
  });

  it('should leave the new device still to ask when the account was never asked', async () => {
    // Arrange
    const { copyResearch, researchConsents } = setUp();

    // Act
    await copyResearch.execute({ from: 'uid-account', to: 'uid-phone' });

    // Assert
    const device = await researchConsents.findByIdentity('uid-phone');
    expect(device.isAnswered).toBe(false);
    expect(device.researchId).toBeUndefined();
  });
});
