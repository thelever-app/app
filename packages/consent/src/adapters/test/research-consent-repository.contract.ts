import { describe, expect, it } from 'vitest';
import type { ResearchConsentRepository } from '../../application/ports/research-consent-repository.port.ts';
import { ResearchConsent } from '../../domain/entities/research-consent.ts';
import type { DatasetConsentVersions } from '../../domain/vos/dataset-consent.vo.ts';

const GIVEN_AT = new Date('2026-12-30T10:00:00Z');
const LATER = new Date('2026-12-31T08:00:00Z');
const CURRENT: DatasetConsentVersions = { research: 1, 'commercial-licence': 1 };

/** What every ResearchConsentRepository must do, in memory or in PostgreSQL (ADR 0002). */
export function describeResearchConsentRepositoryContract(
  name: string,
  create: () => Promise<ResearchConsentRepository>,
): void {
  describe(`${name} (ResearchConsentRepository contract)`, () => {
    it('should give an identity that was never asked an unanswered research consent', async () => {
      // Arrange
      const repository = await create();

      // Act
      const consent = await repository.findByIdentity('TestIdentity');

      // Assert
      expect(consent.toSnapshot()).toEqual(ResearchConsent.unanswered('TestIdentity').toSnapshot());
    });

    it('should give back both consents, the research id and when it was answered and reminded', async () => {
      // Arrange
      const repository = await create();
      const consent = ResearchConsent.unanswered('TestIdentity');
      consent.giveResearch(1, 'TestResearchId', CURRENT, GIVEN_AT);
      consent.giveCommercialLicence(1, CURRENT, GIVEN_AT);
      consent.answer(GIVEN_AT);
      consent.remind(LATER);

      // Act
      await repository.save(consent);

      // Assert
      expect((await repository.findByIdentity('TestIdentity')).toSnapshot()).toEqual({
        identity: 'TestIdentity',
        research: { version: 1, givenAt: GIVEN_AT, withdrawnAt: null },
        commercialLicence: { version: 1, givenAt: GIVEN_AT, withdrawnAt: null },
        researchId: 'TestResearchId',
        retiredResearchIds: [],
        answeredAt: GIVEN_AT,
        remindedAt: LATER,
      });
    });

    it('should find who has a retired research id, once each', async () => {
      // Arrange
      const repository = await create();
      const given = ResearchConsent.unanswered('TestGivenIdentity');
      given.giveResearch(1, 'TestGivenResearchId', CURRENT, GIVEN_AT);
      const withdrawn = ResearchConsent.unanswered('TestWithdrawnIdentity');
      for (const researchId of ['TestFirstResearchId', 'TestSecondResearchId']) {
        withdrawn.giveResearch(1, researchId, CURRENT, GIVEN_AT);
        withdrawn.withdrawResearch(LATER);
      }
      await repository.save(given);
      await repository.save(withdrawn);

      // Act
      const identities = await repository.findIdentitiesWithRetiredResearchIds();

      // Assert
      expect(identities).toEqual(['TestWithdrawnIdentity']);
    });

    it('should keep the retired research id of a withdrawn consent until it is forgotten', async () => {
      // Arrange
      const repository = await create();
      const consent = ResearchConsent.unanswered('TestIdentity');
      consent.giveResearch(1, 'TestResearchId', CURRENT, GIVEN_AT);
      await repository.save(consent);
      const withdrawing = await repository.findByIdentity('TestIdentity');
      withdrawing.withdrawResearch(LATER);
      await repository.save(withdrawing);

      // Act
      const withdrawn = await repository.findByIdentity('TestIdentity');

      // Assert
      expect(withdrawn.toSnapshot()).toMatchObject({
        research: { version: 1, givenAt: GIVEN_AT, withdrawnAt: LATER },
        researchId: null,
        retiredResearchIds: [{ researchId: 'TestResearchId', retiredAt: LATER }],
      });
      withdrawn.forgetRetiredResearchId('TestResearchId');
      await repository.save(withdrawn);
      expect(
        (await repository.findByIdentity('TestIdentity')).toSnapshot().retiredResearchIds,
      ).toEqual([]);
    });

    it('should pass the research ids of a device to the account that takes it over', async () => {
      // Arrange
      const repository = await create();
      const device = ResearchConsent.unanswered('TestIdentity');
      device.giveResearch(1, 'TestResearchId', CURRENT, GIVEN_AT);
      device.withdrawResearch(GIVEN_AT);
      device.giveResearch(1, 'TestSecondResearchId', CURRENT, GIVEN_AT);
      device.answer(GIVEN_AT);
      await repository.save(device);
      const account = await repository.findByIdentity('TestOtherIdentity');
      const ofTheDevice = await repository.findByIdentity('TestIdentity');

      // Act
      account.takeOver(ofTheDevice, LATER);
      await repository.save(account);
      await repository.save(ofTheDevice);

      // Assert
      expect((await repository.findByIdentity('TestOtherIdentity')).toSnapshot()).toMatchObject({
        researchId: 'TestSecondResearchId',
        retiredResearchIds: [{ researchId: 'TestResearchId', retiredAt: GIVEN_AT }],
        answeredAt: GIVEN_AT,
      });
      expect((await repository.findByIdentity('TestIdentity')).toSnapshot()).toEqual(
        ResearchConsent.unanswered('TestIdentity').toSnapshot(),
      );
    });

    it('should keep what each identity answered apart', async () => {
      // Arrange
      const repository = await create();
      const consent = ResearchConsent.unanswered('TestIdentity');
      consent.answer(GIVEN_AT);

      // Act
      await repository.save(consent);

      // Assert
      expect((await repository.findByIdentity('TestOtherIdentity')).isAnswered).toBe(false);
    });
  });
}
