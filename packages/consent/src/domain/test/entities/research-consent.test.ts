import { describe, expect, it } from 'vitest';
import { ResearchConsent } from '../../entities/research-consent.ts';
import { LicenceNeedsResearchError } from '../../errors/licence-needs-research.error.ts';
import { NotCurrentVersionError } from '../../errors/not-current-version.error.ts';
import type { DatasetConsentVersions } from '../../vos/dataset-consent.vo.ts';

const NOW = new Date('2026-12-30T10:00:00Z');
const LATER = new Date('2026-12-31T10:00:00Z');
const CURRENT: DatasetConsentVersions = { research: 2, 'commercial-licence': 1 };

function withResearch(): ResearchConsent {
  const consent = ResearchConsent.unanswered('uid-ana');
  consent.giveResearch(2, 'research-id-1', CURRENT, NOW);
  return consent;
}

describe('ResearchConsent', () => {
  describe('unanswered', () => {
    it('should have nothing given, nothing answered and no research id', () => {
      // Act & Assert
      expect(ResearchConsent.unanswered('uid-ana').toSnapshot()).toEqual({
        identity: 'uid-ana',
        research: null,
        commercialLicence: null,
        researchId: null,
        retiredResearchIds: [],
        answeredAt: null,
        remindedAt: null,
      });
    });
  });

  describe('answer', () => {
    it('should keep when the question was answered, even with nothing given', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');

      // Act
      consent.answer(NOW);

      // Assert
      expect(consent.isAnswered).toBe(true);
      expect(consent.toSnapshot().answeredAt).toEqual(NOW);
      expect(consent.versionOf('research')).toBeUndefined();
    });

    it('should keep the first time it was answered', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');
      consent.answer(NOW);

      // Act
      consent.answer(LATER);

      // Assert
      expect(consent.toSnapshot().answeredAt).toEqual(NOW);
    });
  });

  describe('giveResearch', () => {
    it('should keep the version given, when, and the research id its records will carry', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');

      // Act
      consent.giveResearch(2, 'research-id-1', CURRENT, NOW);

      // Assert
      expect(consent.versionOf('research')).toBe(2);
      expect(consent.researchId).toBe('research-id-1');
      expect(consent.toSnapshot().research).toEqual({
        version: 2,
        givenAt: NOW,
        withdrawnAt: null,
      });
    });

    it('should give no commercial licence consent with it', () => {
      // Act & Assert
      expect(withResearch().versionOf('commercial-licence')).toBeUndefined();
    });

    it('should reject a version that is not the current one', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');

      // Act & Assert
      expect(() => consent.giveResearch(1, 'research-id-1', CURRENT, NOW)).toThrow(
        NotCurrentVersionError,
      );
    });

    it('should keep the first time and the first research id when it is given twice', () => {
      // Arrange
      const consent = withResearch();

      // Act
      consent.giveResearch(2, 'research-id-2', CURRENT, LATER);

      // Assert
      expect(consent.researchId).toBe('research-id-1');
      expect(consent.toSnapshot().research).toEqual({
        version: 2,
        givenAt: NOW,
        withdrawnAt: null,
      });
    });
  });

  describe('giveCommercialLicence', () => {
    it('should keep its own version and when, apart from the research consent', () => {
      // Arrange
      const consent = withResearch();

      // Act
      consent.giveCommercialLicence(1, CURRENT, LATER);

      // Assert
      expect(consent.versionOf('commercial-licence')).toBe(1);
      expect(consent.toSnapshot().commercialLicence).toEqual({
        version: 1,
        givenAt: LATER,
        withdrawnAt: null,
      });
    });

    it('should not be given without the research consent', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');

      // Act & Assert
      expect(() => consent.giveCommercialLicence(1, CURRENT, NOW)).toThrow(
        LicenceNeedsResearchError,
      );
      expect(consent.versionOf('commercial-licence')).toBeUndefined();
    });

    it('should reject a version that is not the current one', () => {
      // Arrange
      const consent = withResearch();

      // Act & Assert
      expect(() => consent.giveCommercialLicence(2, CURRENT, NOW)).toThrow(NotCurrentVersionError);
    });
  });

  describe('withdrawResearch', () => {
    it('should keep what was given with when it was withdrawn, and retire its research id', () => {
      // Arrange
      const consent = withResearch();

      // Act
      consent.withdrawResearch(LATER);

      // Assert
      expect(consent.versionOf('research')).toBeUndefined();
      expect(consent.researchId).toBeUndefined();
      expect(consent.toSnapshot()).toMatchObject({
        research: { version: 2, givenAt: NOW, withdrawnAt: LATER },
        researchId: null,
        retiredResearchIds: [{ researchId: 'research-id-1', retiredAt: LATER }],
      });
    });

    it('should withdraw the commercial licence consent too', () => {
      // Arrange
      const consent = withResearch();
      consent.giveCommercialLicence(1, CURRENT, NOW);

      // Act
      consent.withdrawResearch(LATER);

      // Assert
      expect(consent.versionOf('commercial-licence')).toBeUndefined();
      expect(consent.toSnapshot().commercialLicence).toEqual({
        version: 1,
        givenAt: NOW,
        withdrawnAt: LATER,
      });
    });

    it('should change nothing when it was never given', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');

      // Act
      consent.withdrawResearch(NOW);

      // Assert
      expect(consent.toSnapshot()).toEqual(ResearchConsent.unanswered('uid-ana').toSnapshot());
    });

    it('should keep the first time when it is withdrawn twice', () => {
      // Arrange
      const consent = withResearch();
      consent.withdrawResearch(NOW);

      // Act
      consent.withdrawResearch(LATER);

      // Assert
      expect(consent.toSnapshot().research?.withdrawnAt).toEqual(NOW);
      expect(consent.toSnapshot().retiredResearchIds).toHaveLength(1);
    });

    it('should start with another research id when it is given again', () => {
      // Arrange
      const consent = withResearch();
      consent.withdrawResearch(NOW);

      // Act
      consent.giveResearch(2, 'research-id-2', CURRENT, LATER);

      // Assert
      expect(consent.researchId).toBe('research-id-2');
      expect(consent.toSnapshot().research).toEqual({
        version: 2,
        givenAt: LATER,
        withdrawnAt: null,
      });
      expect(consent.toSnapshot().retiredResearchIds).toEqual([
        { researchId: 'research-id-1', retiredAt: NOW },
      ]);
    });

    it('should not bring back the commercial licence consent when it is given again', () => {
      // Arrange
      const consent = withResearch();
      consent.giveCommercialLicence(1, CURRENT, NOW);
      consent.withdrawResearch(NOW);

      // Act
      consent.giveResearch(2, 'research-id-2', CURRENT, LATER);

      // Assert
      expect(consent.versionOf('commercial-licence')).toBeUndefined();
    });
  });

  describe('withdrawCommercialLicence', () => {
    it('should leave the research consent as it was', () => {
      // Arrange
      const consent = withResearch();
      consent.giveCommercialLicence(1, CURRENT, NOW);

      // Act
      consent.withdrawCommercialLicence(LATER);

      // Assert
      expect(consent.versionOf('commercial-licence')).toBeUndefined();
      expect(consent.versionOf('research')).toBe(2);
      expect(consent.researchId).toBe('research-id-1');
    });
  });

  describe('forgetRetiredResearchId', () => {
    it('should drop the research id whose records have been deleted', () => {
      // Arrange
      const consent = withResearch();
      consent.withdrawResearch(NOW);

      // Act
      consent.forgetRetiredResearchId('research-id-1');

      // Assert
      expect(consent.toSnapshot().retiredResearchIds).toEqual([]);
    });
  });

  describe('isReminderDue', () => {
    it('should be due while the research consent is not given and it was never reminded', () => {
      // Act & Assert
      expect(ResearchConsent.unanswered('uid-ana').isReminderDue).toBe(true);
    });

    it('should not be due once reminded, whatever was answered', () => {
      // Arrange
      const consent = ResearchConsent.unanswered('uid-ana');

      // Act
      consent.remind(NOW);
      consent.remind(LATER);

      // Assert
      expect(consent.isReminderDue).toBe(false);
      expect(consent.toSnapshot().remindedAt).toEqual(NOW);
    });

    it('should not be due for who has given the research consent', () => {
      // Act & Assert
      expect(withResearch().isReminderDue).toBe(false);
    });
  });

  describe('copyFor', () => {
    it('should give the new identity the consents that stand, as they were given, with a research id of its own', () => {
      // Arrange
      const account = withResearch();
      account.giveCommercialLicence(1, CURRENT, NOW);
      account.answer(NOW);
      account.remind(NOW);

      // Act
      const device = account.copyFor('uid-phone', 'research-id-2');

      // Assert
      expect(device.toSnapshot()).toEqual({
        identity: 'uid-phone',
        research: { version: 2, givenAt: NOW, withdrawnAt: null },
        commercialLicence: { version: 1, givenAt: NOW, withdrawnAt: null },
        researchId: 'research-id-2',
        retiredResearchIds: [],
        answeredAt: NOW,
        remindedAt: NOW,
      });
      expect(account.researchId).toBe('research-id-1');
    });

    it('should give it no consent that was withdrawn, nor a research id, but the question answered', () => {
      // Arrange
      const account = withResearch();
      account.answer(NOW);
      account.withdrawResearch(LATER);

      // Act
      const device = account.copyFor('uid-phone', 'research-id-2');

      // Assert
      expect(device.toSnapshot()).toEqual({
        identity: 'uid-phone',
        research: null,
        commercialLicence: null,
        researchId: null,
        retiredResearchIds: [],
        answeredAt: NOW,
        remindedAt: null,
      });
    });

    it('should leave who was never asked still to ask', () => {
      // Arrange
      const account = ResearchConsent.unanswered('uid-account');

      // Act
      const device = account.copyFor('uid-phone', 'research-id-2');

      // Assert
      expect(device.toSnapshot()).toEqual(ResearchConsent.unanswered('uid-phone').toSnapshot());
    });
  });

  describe('takeOver', () => {
    it('should go on with everything of the device when the account was never asked', () => {
      // Arrange
      const device = withResearch();
      device.giveCommercialLicence(1, CURRENT, NOW);
      device.answer(NOW);
      device.remind(NOW);
      const account = ResearchConsent.unanswered('uid-account');

      // Act
      account.takeOver(device, LATER);

      // Assert
      expect(account.toSnapshot()).toEqual({
        identity: 'uid-account',
        research: { version: 2, givenAt: NOW, withdrawnAt: null },
        commercialLicence: { version: 1, givenAt: NOW, withdrawnAt: null },
        researchId: 'research-id-1',
        retiredResearchIds: [],
        answeredAt: NOW,
        remindedAt: NOW,
      });
      expect(device.toSnapshot()).toEqual(ResearchConsent.unanswered('uid-ana').toSnapshot());
    });

    it('should keep what the account answered, and retire the research id of the device', () => {
      // Arrange
      const device = withResearch();
      device.answer(NOW);
      const account = ResearchConsent.unanswered('uid-account');
      account.answer(NOW);

      // Act
      account.takeOver(device, LATER);

      // Assert
      expect(account.toSnapshot()).toMatchObject({
        research: null,
        researchId: null,
        retiredResearchIds: [{ researchId: 'research-id-1', retiredAt: LATER }],
        answeredAt: NOW,
      });
      expect(device.toSnapshot()).toMatchObject({
        research: { version: 2, givenAt: NOW, withdrawnAt: LATER },
        researchId: null,
        retiredResearchIds: [],
      });
    });

    it('should keep the retired research ids of the device until their records are deleted', () => {
      // Arrange
      const device = withResearch();
      device.withdrawResearch(NOW);
      const account = ResearchConsent.unanswered('uid-account');
      account.giveResearch(2, 'research-id-2', CURRENT, NOW);
      account.answer(NOW);

      // Act
      account.takeOver(device, LATER);

      // Assert
      expect(account.toSnapshot()).toMatchObject({
        researchId: 'research-id-2',
        retiredResearchIds: [{ researchId: 'research-id-1', retiredAt: NOW }],
      });
      expect(device.toSnapshot().retiredResearchIds).toEqual([]);
    });

    it('should not show the reminder again to who saw it on the device', () => {
      // Arrange
      const device = ResearchConsent.unanswered('uid-ana');
      device.remind(NOW);
      const account = ResearchConsent.unanswered('uid-account');
      account.answer(NOW);

      // Act
      account.takeOver(device, LATER);

      // Assert
      expect(account.isReminderDue).toBe(false);
    });
  });

  describe('fromSnapshot', () => {
    it('should come back as it was kept', () => {
      // Arrange
      const consent = withResearch();
      consent.giveCommercialLicence(1, CURRENT, NOW);
      consent.answer(NOW);
      consent.remind(LATER);

      // Act
      const restored = ResearchConsent.fromSnapshot(consent.toSnapshot());

      // Assert
      expect(restored.toSnapshot()).toEqual(consent.toSnapshot());
    });
  });
});
