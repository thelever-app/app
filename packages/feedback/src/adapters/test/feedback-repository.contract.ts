import { describe, expect, it } from 'vitest';
import type { FeedbackRepository } from '../../application/ports/feedback-repository.port.ts';
import { Feedback, type FeedbackSnapshot } from '../../domain/entities/feedback.ts';

const AT_THE_END: FeedbackSnapshot = {
  id: '00000000-0000-4000-8000-000000000001',
  identity: 'TestIdentity1',
  givenAt: new Date('2026-12-17T20:00:00Z'),
  rating: 4,
  improvements: ['dilemmas', 'other'],
  comment: 'Que se pueda jugar con más gente',
  moment: 'game-end',
  language: 'es',
  ambience: 'classic',
  webVersion: 'abc1234',
};

const FROM_SETTINGS: FeedbackSnapshot = {
  id: '00000000-0000-4000-8000-000000000002',
  identity: 'TestIdentity1',
  givenAt: new Date('2026-12-17T19:00:00Z'),
  rating: 5,
  improvements: [],
  comment: null,
  moment: 'settings',
  language: 'en',
  ambience: null,
  webVersion: null,
};

/** What every FeedbackRepository must do, in memory or in PostgreSQL (ADR 0002). */
export function describeFeedbackRepositoryContract(
  name: string,
  create: () => Promise<FeedbackRepository>,
): void {
  describe(`${name} (FeedbackRepository contract)`, () => {
    it('should give back the feedback of an identity as it was saved, oldest first', async () => {
      // Arrange
      const repository = await create();
      await repository.save(Feedback.fromSnapshot(AT_THE_END));
      await repository.save(Feedback.fromSnapshot(FROM_SETTINGS));
      await repository.save(
        Feedback.fromSnapshot({
          ...AT_THE_END,
          id: '00000000-0000-4000-8000-000000000003',
          identity: 'TestIdentity2',
        }),
      );

      // Act
      const kept = await repository.ofIdentity('TestIdentity1');

      // Assert
      expect(kept.map((feedback) => feedback.toSnapshot())).toEqual([FROM_SETTINGS, AT_THE_END]);
    });

    it('should erase every feedback of an identity, and only of it', async () => {
      // Arrange
      const repository = await create();
      await repository.save(Feedback.fromSnapshot(AT_THE_END));
      await repository.save(Feedback.fromSnapshot(FROM_SETTINGS));
      await repository.save(
        Feedback.fromSnapshot({
          ...AT_THE_END,
          id: '00000000-0000-4000-8000-000000000003',
          identity: 'TestIdentity2',
        }),
      );

      // Act
      await repository.erase('TestIdentity1');

      // Assert
      expect(await repository.ofIdentity('TestIdentity1')).toEqual([]);
      expect(await repository.ofIdentity('TestIdentity2')).toHaveLength(1);
    });
  });
}
