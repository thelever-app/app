import { describe, expect, it } from 'vitest';
import { InMemoryFeedbackRepository } from '../../../adapters/in-memory/in-memory-feedback-repository.ts';
import { RatingMissingError } from '../../../domain/errors/rating-missing.error.ts';
import { UnknownImprovementError } from '../../../domain/errors/unknown-improvement.error.ts';
import {
  EraseFeedbackDataUseCase,
  ExportFeedbackDataUseCase,
} from '../../use-cases/feedback-personal-data.use-case.ts';
import {
  type GiveFeedbackInput,
  GiveFeedbackUseCase,
} from '../../use-cases/give-feedback.use-case.ts';

const GIVEN: GiveFeedbackInput = {
  identity: 'uid-ana',
  rating: 4,
  improvements: ['dilemmas'],
  comment: 'Más dilemas picantes',
  moment: 'game-end',
  language: 'es',
  ambience: 'spicy',
  webVersion: 'abc1234',
};

function setUp() {
  const feedback = new InMemoryFeedbackRepository();
  let next = 0;
  return {
    feedback,
    give: new GiveFeedbackUseCase(
      feedback,
      { generate: () => `feedback-${++next}` },
      { now: () => new Date('2026-12-17T20:00:00Z') },
    ),
    exportData: new ExportFeedbackDataUseCase(feedback),
    eraseData: new EraseFeedbackDataUseCase(feedback),
  };
}

describe('GiveFeedbackUseCase', () => {
  it('should keep the feedback of the player, with when and where it was given', async () => {
    // Arrange
    const { give, feedback } = setUp();

    // Act
    await give.execute(GIVEN);

    // Assert
    expect((await feedback.ofIdentity('uid-ana')).map((kept) => kept.toSnapshot())).toEqual([
      {
        id: 'feedback-1',
        identity: 'uid-ana',
        givenAt: new Date('2026-12-17T20:00:00Z'),
        rating: 4,
        improvements: ['dilemmas'],
        comment: 'Más dilemas picantes',
        moment: 'game-end',
        language: 'es',
        ambience: 'spicy',
        webVersion: 'abc1234',
      },
    ]);
  });

  it('should keep nothing of feedback without a rating', async () => {
    // Arrange
    const { give, feedback } = setUp();

    // Act
    const giving = give.execute({ ...GIVEN, rating: null });

    // Assert
    await expect(giving).rejects.toThrow(RatingMissingError);
    expect(await feedback.ofIdentity('uid-ana')).toEqual([]);
  });

  it('should keep nothing of feedback with an improvement that is not one of the list', async () => {
    // Arrange
    const { give, feedback } = setUp();

    // Act
    const giving = give.execute({ ...GIVEN, improvements: ['everything'] });

    // Assert
    await expect(giving).rejects.toThrow(UnknownImprovementError);
    expect(await feedback.ofIdentity('uid-ana')).toEqual([]);
  });
});

describe('ExportFeedbackDataUseCase', () => {
  it('should give the feedback of the player, oldest first', async () => {
    // Arrange
    const { give, exportData } = setUp();
    await give.execute(GIVEN);

    // Act
    const data = await exportData.execute('uid-ana');

    // Assert
    expect(data).toEqual([
      {
        givenAt: '2026-12-17T20:00:00.000Z',
        rating: 4,
        improvements: ['dilemmas'],
        comment: 'Más dilemas picantes',
        moment: 'game-end',
        language: 'es',
        ambience: 'spicy',
        webVersion: 'abc1234',
      },
    ]);
  });

  it('should give nothing for a player who never gave feedback', async () => {
    // Arrange
    const { exportData } = setUp();

    // Act & Assert
    expect(await exportData.execute('uid-ana')).toBeUndefined();
  });
});

describe('EraseFeedbackDataUseCase', () => {
  it('should erase every feedback of the player', async () => {
    // Arrange
    const { give, eraseData, exportData } = setUp();
    await give.execute(GIVEN);
    await give.execute({ ...GIVEN, moment: 'settings', ambience: null });

    // Act
    await eraseData.execute('uid-ana');

    // Assert
    expect(await exportData.execute('uid-ana')).toBeUndefined();
  });
});
