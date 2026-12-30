import { FindResearchIdUseCase, ResearchConsent } from '@thelever-app/consent';
import { InMemoryResearchConsentRepository } from '@thelever-app/consent/in-memory';
import { DeclareAgeUseCase, OpenAppUseCase, WasAdultOnUseCase } from '@thelever-app/identity';
import { InMemoryFirstAccessRepository } from '@thelever-app/identity/in-memory';
import { describe, expect, it } from 'vitest';
import { ContributorsInConsentAndIdentity } from '../contributors-in-consent-and-identity.ts';

const NOW = new Date('2026-12-30T10:00:00Z');

async function arrange() {
  const clock = { now: () => NOW };
  const firstAccesses = new InMemoryFirstAccessRepository();
  const openApp = new OpenAppUseCase(firstAccesses, clock, { integer: () => 7 });
  const declareAge = new DeclareAgeUseCase(firstAccesses, clock);
  await openApp.execute({ identity: 'TestIdentity', country: 'ES' });
  await declareAge.execute({ identity: 'TestIdentity', birthYear: 2008, birthMonth: 11 });
  const consents = new InMemoryResearchConsentRepository();
  const consent = ResearchConsent.unanswered('TestIdentity');
  consent.giveResearch(1, 'TestResearchId', { research: 1, 'commercial-licence': 1 }, NOW);
  await consents.save(consent);
  return new ContributorsInConsentAndIdentity(
    new FindResearchIdUseCase(consents),
    new WasAdultOnUseCase(firstAccesses),
  );
}

describe('ContributorsInConsentAndIdentity', () => {
  it('should tell the research consent that stands and that they were an adult that day', async () => {
    const contributors = await arrange();

    expect(await contributors.find('TestIdentity', '2026-12-01')).toEqual({
      researchConsent: { researchId: 'TestResearchId', version: 1 },
      adultWhenPlaying: true,
    });
  });

  it('should tell they were not an adult the day they played, whatever they are now', async () => {
    const contributors = await arrange();

    expect(await contributors.find('TestIdentity', '2026-11-30')).toMatchObject({
      adultWhenPlaying: false,
    });
  });

  it('should take for under 18, and without the consent, who never opened the app', async () => {
    const contributors = await arrange();

    expect(await contributors.find('TestStrangerIdentity', '2026-12-30')).toEqual({
      researchConsent: null,
      adultWhenPlaying: false,
    });
  });
});
