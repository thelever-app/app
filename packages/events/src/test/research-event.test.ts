import { describe, expect, it } from 'vitest';
import { dayAndPartOf, ResearchEvent, SCHEMA_VERSION, type VoteCast } from '../index.ts';

const ANA = '6f0b8a52-3c0e-4c55-9a43-0d3f7f1f0a01';
const LUIS = '6f0b8a52-3c0e-4c55-9a43-0d3f7f1f0a02';
const GAME = '6f0b8a52-3c0e-4c55-9a43-0d3f7f1f0a03';

const VOTE: VoteCast = {
  kind: 'vote-cast',
  schemaVersion: SCHEMA_VERSION,
  date: '2026-12-31',
  partOfDay: 'evening',
  researchId: ANA,
  consent: { whenPlaying: null, onEntering: 1 },
  game: GAME,
  dilemma: { id: 'TestDilemma', version: 1 },
  position: 0,
  vote: { given: true, option: 1 },
  optionOrder: [1, 0],
  responseMs: 4200,
  language: 'es',
};
describe('ResearchEvent', () => {
  it('should take a vote, and a dilemma not voted with its reason', () => {
    // Arrange
    const notVoted = { ...VOTE, vote: { given: false, reason: 'not-answered' }, responseMs: null };

    // Act & Assert
    expect(ResearchEvent.parse(VOTE)).toEqual(VOTE);
    expect(ResearchEvent.parse(notVoted)).toEqual(notVoted);
  });

  it('should take a prediction about another player of the dataset', () => {
    // Arrange
    const { schemaVersion, date, partOfDay, researchId, consent, game, dilemma, position } = VOTE;
    const prediction = {
      ...{ schemaVersion, date, partOfDay, researchId, consent, game, dilemma, position },
      kind: 'prediction-made',
      prediction: { of: 'vote', about: LUIS, option: 0 },
    };

    // Act & Assert
    expect(ResearchEvent.parse(prediction)).toEqual(prediction);
  });

  it.each(['nickname', 'avatar', 'identity', 'email', 'ip', 'region', 'roomId', 'at'])(
    'should refuse an event that carries %s',
    (field) => {
      // Act & Assert
      expect(ResearchEvent.safeParse({ ...VOTE, [field]: 'Test' }).success).toBe(false);
    },
  );

  it('should refuse the time in the date', () => {
    // Act & Assert
    expect(ResearchEvent.safeParse({ ...VOTE, date: '2026-12-31T21:04:00Z' }).success).toBe(false);
  });

  it('should refuse an id that is not a random one, as those of the app', () => {
    // Act & Assert
    expect(ResearchEvent.safeParse({ ...VOTE, researchId: 'TestIdentity' }).success).toBe(false);
    expect(ResearchEvent.safeParse({ ...VOTE, game: 'TestGameId' }).success).toBe(false);
  });

  it('should refuse what a player did without the consent it entered with', () => {
    // Arrange
    const withoutConsent = { ...VOTE, consent: { whenPlaying: 1, onEntering: null } };

    // Act & Assert
    expect(ResearchEvent.safeParse(withoutConsent).success).toBe(false);
  });
});

describe('dayAndPartOf', () => {
  it.each([
    ['2026-12-31T05:59:59Z', 'night'],
    ['2026-12-31T06:00:00Z', 'morning'],
    ['2026-12-31T12:00:00Z', 'afternoon'],
    ['2026-12-31T18:00:00Z', 'evening'],
  ])('should tell that %s is in the %s', (at, partOfDay) => {
    // Act & Assert
    expect(dayAndPartOf(new Date(at))).toEqual({ date: '2026-12-31', partOfDay });
  });
});
