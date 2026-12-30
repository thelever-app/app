import {
  AcceptDocumentUseCase,
  type DatasetConsentVersions,
  GetConsentUseCase,
  GetResearchConsentUseCase,
  ObjectsToAnalyticsUseCase,
  type PublishedVersions,
  ResearchConsent,
} from '@thelever-app/consent';
import {
  InMemoryAcceptanceRepository,
  InMemoryAnalyticsObjectionRepository,
  InMemoryResearchConsentRepository,
} from '@thelever-app/consent/in-memory';
import { DeclareAgeUseCase, GetFirstAccessUseCase, OpenAppUseCase } from '@thelever-app/identity';
import { InMemoryFirstAccessRepository } from '@thelever-app/identity/in-memory';
import { describe, expect, it } from 'vitest';
import { FirstAccessSealProvider } from '../first-access-seal-provider.ts';

const PUBLISHED: PublishedVersions = [
  { document: 'terms-of-use', version: 1, asksAgain: true },
  { document: 'game-consent', version: 3, asksAgain: true },
];
const DATASET: DatasetConsentVersions = { research: 2, 'commercial-licence': 1 };

function setUp() {
  const clock = { now: () => new Date('2026-11-19T10:00:00Z') };
  const firstAccesses = new InMemoryFirstAccessRepository();
  const acceptances = new InMemoryAcceptanceRepository();
  const getFirstAccess = new GetFirstAccessUseCase(firstAccesses, clock);
  const getConsent = new GetConsentUseCase(acceptances, PUBLISHED);
  const objections = new InMemoryAnalyticsObjectionRepository();
  const researchConsents = new InMemoryResearchConsentRepository();
  let draw = 0;
  const randomness = { integer: (maxExclusive: number) => draw++ % maxExclusive };
  return {
    objections,
    researchConsents,
    openApp: new OpenAppUseCase(firstAccesses, clock, randomness),
    declareAge: new DeclareAgeUseCase(firstAccesses, clock),
    accept: new AcceptDocumentUseCase(acceptances, PUBLISHED, clock),
    seals: new FirstAccessSealProvider(
      getFirstAccess,
      getConsent,
      new ObjectsToAnalyticsUseCase(objections),
      new GetResearchConsentUseCase(researchConsents, DATASET),
    ),
  };
}

describe('FirstAccessSealProvider', () => {
  it('should seal that the player objects to product analytics', async () => {
    // Arrange
    const { seals, openApp, objections } = setUp();
    await openApp.execute({ identity: 'uid-luis', country: 'ES' });
    await objections.object('uid-luis', new Date('2026-11-19T10:00:00Z'));

    // Act & Assert
    expect((await seals.sealFor('uid-luis')).objectsToAnalytics).toBe(true);
  });

  it('should seal with the game consent given and whether the player is under 18', async () => {
    // Arrange
    const { seals, openApp, declareAge, accept } = setUp();
    await openApp.execute({ identity: 'uid-luis', country: 'ES' });
    await declareAge.execute({ identity: 'uid-luis', birthYear: 2009, birthMonth: 5 });
    await accept.execute({ identity: 'uid-luis', document: 'game-consent', version: 3 });

    // Act & Assert
    expect(await seals.sealFor('uid-luis')).toEqual({
      gameConsentVersion: '3',
      researchConsentVersion: null,
      commercialLicenceConsentVersion: null,
      underEighteen: true,
      objectsToAnalytics: false,
    });
  });

  it('should seal with the research and commercial licence consents that stand', async () => {
    // Arrange
    const { seals, openApp, declareAge, researchConsents } = setUp();
    await openApp.execute({ identity: 'uid-ana', country: 'ES' });
    await declareAge.execute({ identity: 'uid-ana', birthYear: 1990 });
    const consent = ResearchConsent.unanswered('uid-ana');
    consent.giveResearch(2, 'research-id-1', DATASET, new Date('2026-11-19T10:00:00Z'));
    consent.giveCommercialLicence(1, DATASET, new Date('2026-11-19T10:00:00Z'));
    await researchConsents.save(consent);

    // Act & Assert
    expect(await seals.sealFor('uid-ana')).toMatchObject({
      researchConsentVersion: '2',
      commercialLicenceConsentVersion: '1',
      underEighteen: false,
    });
  });

  it('should seal without the consents an adult withdrew', async () => {
    // Arrange
    const { seals, openApp, declareAge, researchConsents } = setUp();
    await openApp.execute({ identity: 'uid-ana', country: 'ES' });
    await declareAge.execute({ identity: 'uid-ana', birthYear: 1990 });
    const consent = ResearchConsent.unanswered('uid-ana');
    consent.giveResearch(2, 'research-id-1', DATASET, new Date('2026-11-19T10:00:00Z'));
    consent.withdrawResearch(new Date('2026-11-20T10:00:00Z'));
    await researchConsents.save(consent);

    // Act & Assert
    expect(await seals.sealFor('uid-ana')).toMatchObject({
      researchConsentVersion: null,
      commercialLicenceConsentVersion: null,
    });
  });

  it('should seal who has no first access as under 18, without a game consent', async () => {
    // Arrange
    const { seals } = setUp();

    // Act & Assert
    expect(await seals.sealFor('uid-nobody')).toMatchObject({
      gameConsentVersion: '0',
      underEighteen: true,
    });
  });
});
