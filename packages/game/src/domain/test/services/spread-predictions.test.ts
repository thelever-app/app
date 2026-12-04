import { describe, expect, it } from 'vitest';
import { spreadPredictions } from '../../services/spread-predictions.ts';

const EIGHT = ['ana', 'luis', 'marta', 'pablo', 'sara', 'hugo', 'lola', 'iker'];
const FIVE_DILEMMAS = ['d1', 'd2', 'd3', 'd4', 'd5'].map((dilemmaId) => ({
  dilemmaId,
  personInTheGap: null,
}));

describe('spreading the predictions of a sent game', () => {
  it('gives each member 3 others to predict in each dilemma', () => {
    const spread = spreadPredictions({ memberIds: EIGHT, dilemmas: FIVE_DILEMMAS, perDilemma: 3 });

    for (const memberId of EIGHT) {
      for (const { dilemmaId } of FIVE_DILEMMAS) {
        const predicted = spread.of(memberId, dilemmaId);
        expect(predicted).toHaveLength(3);
        expect(predicted).not.toContain(memberId);
      }
    }
  });

  it('has each member predict each other member 2 or 3 times across the game', () => {
    const spread = spreadPredictions({ memberIds: EIGHT, dilemmas: FIVE_DILEMMAS, perDilemma: 3 });

    for (const memberId of EIGHT) {
      const times = new Map<string, number>();
      for (const { dilemmaId } of FIVE_DILEMMAS) {
        for (const other of spread.of(memberId, dilemmaId)) {
          times.set(other, (times.get(other) ?? 0) + 1);
        }
      }
      expect([...times.keys()].sort()).toEqual(EIGHT.filter((id) => id !== memberId).sort());
      expect([...times.values()].every((count) => count === 2 || count === 3)).toBe(true);
    }
  });

  it('has every member predicted about as often as the rest', () => {
    const spread = spreadPredictions({ memberIds: EIGHT, dilemmas: FIVE_DILEMMAS, perDilemma: 3 });

    const received = new Map<string, number>();
    for (const memberId of EIGHT) {
      for (const { dilemmaId } of FIVE_DILEMMAS) {
        for (const other of spread.of(memberId, dilemmaId)) {
          received.set(other, (received.get(other) ?? 0) + 1);
        }
      }
    }
    const counts = [...received.values()];
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it('never has anyone predict the person in the gap of a dilemma, who predicts 3 too', () => {
    const dilemmas = [{ dilemmaId: 'd1', personInTheGap: 'marta' }];

    const spread = spreadPredictions({ memberIds: EIGHT, dilemmas, perDilemma: 3 });

    for (const memberId of EIGHT) {
      expect(spread.of(memberId, 'd1')).not.toContain('marta');
    }
    expect(spread.of('marta', 'd1')).toHaveLength(3);
  });

  it('gives everyone else when there are not more than 3 to predict', () => {
    const spread = spreadPredictions({
      memberIds: ['ana', 'luis', 'marta', 'pablo'],
      dilemmas: [{ dilemmaId: 'd1', personInTheGap: 'pablo' }],
      perDilemma: 3,
    });

    expect(spread.of('ana', 'd1')).toEqual(['luis', 'marta']);
  });

  it('is the same each time for the same members and dilemmas', () => {
    const first = spreadPredictions({ memberIds: EIGHT, dilemmas: FIVE_DILEMMAS, perDilemma: 3 });
    const second = spreadPredictions({ memberIds: EIGHT, dilemmas: FIVE_DILEMMAS, perDilemma: 3 });

    for (const memberId of EIGHT) {
      for (const { dilemmaId } of FIVE_DILEMMAS) {
        expect(second.of(memberId, dilemmaId)).toEqual(first.of(memberId, dilemmaId));
      }
    }
  });
});
