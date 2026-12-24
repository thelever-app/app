import { describe, expect, it } from 'vitest';
import { LeagueDay } from '../../entities/league-day.ts';
import { AlreadyAnsweredTheDayError } from '../../errors/already-answered-the-day.error.ts';
import { DilemmaAlreadyReportedError } from '../../errors/dilemma-already-reported.error.ts';
import { LeagueDayClosedError } from '../../errors/league-day-closed.error.ts';
import { LeagueDayNotAnsweredError } from '../../errors/league-day-not-answered.error.ts';
import { OptionNotInDilemmaError } from '../../errors/option-not-in-dilemma.error.ts';
import { PlayerNotPredictableError } from '../../errors/player-not-predictable.error.ts';
import { PredictionsMissingError } from '../../errors/predictions-missing.error.ts';

const MORNING = new Date('2026-12-10T09:00:00Z');
const EVENING = new Date('2026-12-10T20:00:00Z');
/** Midnight in Madrid between the 10th and the 11th. */
const MIDNIGHT = new Date('2026-12-10T23:00:00Z');
const PLAYING = ['ana', 'luis', 'marta'];

function opened(): LeagueDay {
  return LeagueDay.open({
    leagueId: 'league-1',
    day: '2026-12-10',
    timeZone: 'Europe/Madrid',
    ambience: 'classic',
    dilemma: { dilemmaId: 'truth', version: 1, optionIds: ['a', 'b'] },
  });
}

function predict(
  day: LeagueDay,
  memberId: string,
  predictions: Record<string, string>,
  playing: readonly string[],
  at = EVENING,
): void {
  day.predict({
    memberId,
    votePredictions: Object.entries(predictions).map(([playerId, predicted]) => ({
      playerId,
      vote: predicted,
    })),
    playingMemberIds: playing,
    at,
  });
}

function answer(
  day: LeagueDay,
  memberId: string,
  vote: string,
  predictions: Record<string, string>,
  at = MORNING,
  playing = PLAYING,
): void {
  day.answer({
    memberId,
    vote,
    votePredictions: Object.entries(predictions).map(([playerId, predicted]) => ({
      playerId,
      vote: predicted,
    })),
    playingMemberIds: playing,
    at,
  });
}

describe('the day of a league', () => {
  describe('being answered', () => {
    it('takes the vote of the day and a prediction for each other member who plays', () => {
      const day = opened();

      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      expect(day.answeredMemberIds).toEqual(['luis']);
    });

    it('needs a prediction for each other member who plays', () => {
      expect(() => answer(opened(), 'luis', 'a', { ana: 'b' })).toThrow(PredictionsMissingError);
    });

    it('takes no prediction about someone who does not play', () => {
      expect(() => answer(opened(), 'luis', 'a', { ana: 'b', marta: 'a', pablo: 'a' })).toThrow(
        PlayerNotPredictableError,
      );
    });

    it('takes only options of the dilemma', () => {
      expect(() => answer(opened(), 'luis', 'c', { ana: 'b', marta: 'a' })).toThrow(
        OptionNotInDilemmaError,
      );
      expect(() => answer(opened(), 'luis', 'a', { ana: 'c', marta: 'a' })).toThrow(
        OptionNotInDilemmaError,
      );
    });

    it('cannot be answered twice: the vote of the day is final', () => {
      const day = opened();
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      expect(() => answer(day, 'luis', 'b', { ana: 'b', marta: 'a' })).toThrow(
        AlreadyAnsweredTheDayError,
      );
    });

    it('cannot be answered once its midnight has come', () => {
      expect(() => answer(opened(), 'luis', 'a', { ana: 'b', marta: 'a' }, MIDNIGHT)).toThrow(
        LeagueDayClosedError,
      );
    });
  });

  it('is the one of the ambience of its dilemma', () => {
    expect(opened().ambience).toBe('classic');
  });

  describe('closing', () => {
    it('stays open when every member who plays has answered, as the league may grow', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });
      answer(day, 'marta', 'a', { ana: 'a', luis: 'a' });

      expect(day.isClosedAt(EVENING)).toBe(false);
    });

    it('closes at the midnight of its time zone', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });

      expect(day.isClosedAt(new Date(MIDNIGHT.getTime() - 1))).toBe(false);
      expect(day.isClosedAt(MIDNIGHT)).toBe(true);
    });

    it('gives each member the points of the predictions they got right', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
      answer(day, 'luis', 'a', { ana: 'b', marta: 'b' });
      answer(day, 'marta', 'a', { ana: 'a', luis: 'a' });

      day.close(EVENING, PLAYING, PLAYING);

      // Two of three voted a and one b: right about a voter of a is 40, about the one of b, 70.
      expect(day.points).toEqual(
        new Map([
          ['ana', 80],
          ['luis', 70],
          ['marta', 40],
        ]),
      );
    });

    it('counts nothing about whoever did not answer', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });

      day.close(MIDNIGHT, PLAYING, PLAYING);

      expect(day.points).toEqual(new Map([['ana', 0]]));
    });

    it('keeps who played and did not answer, until its answers are forgotten', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });

      day.close(MIDNIGHT, [...PLAYING, 'pablo'], PLAYING);
      const shown = day.revealFor('ana')?.didNotAnswer;
      day.forgetMember('marta');
      const withoutMarta = day.toSnapshot().didNotAnswer;
      day.forgetAnswers();

      expect(shown).toEqual(['luis', 'marta']);
      expect(withoutMarta).toEqual(['luis']);
      expect(day.toSnapshot().didNotAnswer).toEqual([]);
    });

    it('keeps what the titles of the week count, never a vote', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
      answer(day, 'luis', 'a', { ana: 'b', marta: 'b' });
      answer(day, 'marta', 'a', { ana: 'a', luis: 'a' });

      day.close(EVENING, PLAYING, PLAYING);

      expect(day.tally).toEqual({
        votes: [
          { memberId: 'ana', minority: true, majority: false },
          { memberId: 'luis', minority: false, majority: true },
          { memberId: 'marta', minority: false, majority: true },
        ],
        hits: [
          { memberId: 'ana', aboutId: 'luis', right: true, points: 40 },
          { memberId: 'ana', aboutId: 'marta', right: true, points: 40 },
          { memberId: 'luis', aboutId: 'ana', right: true, points: 70 },
          { memberId: 'luis', aboutId: 'marta', right: false, points: 0 },
          { memberId: 'marta', aboutId: 'ana', right: false, points: 0 },
          { memberId: 'marta', aboutId: 'luis', right: true, points: 40 },
        ],
      });
    });

    it('counts for the titles only the predictions about who answered and was in the league', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
      answer(day, 'luis', 'a', { ana: 'b', marta: 'b' });

      day.close(MIDNIGHT, ['ana', 'marta'], ['ana', 'marta']);

      expect(day.tally).toEqual({
        votes: [{ memberId: 'ana', minority: false, majority: false }],
        hits: [],
      });
    });

    it('makes nobody the majority of a day only one answered', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });

      day.close(MIDNIGHT, PLAYING, PLAYING);

      expect(day.tally?.votes).toEqual([{ memberId: 'ana', minority: false, majority: false }]);
    });

    it('has nothing for the titles while open', () => {
      expect(opened().tally).toBeNull();
    });

    it('leaves out whoever is not in the league when it closes, but keeps their answer', () => {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
      answer(day, 'luis', 'a', { ana: 'b', marta: 'b' });

      day.close(MIDNIGHT, ['ana', 'marta'], ['ana', 'marta']);

      expect(day.points).toEqual(new Map([['ana', 0]]));
      expect(day.answeredMemberIds).toEqual(['ana', 'luis']);
    });
  });

  describe('predicting who joins later', () => {
    const WITH_PABLO = [...PLAYING, 'pablo'];

    it('lets a member who answered predict who joined after', () => {
      const day = opened();
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      predict(day, 'luis', { pablo: 'b' }, WITH_PABLO);

      expect(day.answerOf('luis')?.votePredictions).toEqual([
        { playerId: 'ana', vote: 'b' },
        { playerId: 'marta', vote: 'a' },
        { playerId: 'pablo', vote: 'b' },
      ]);
    });

    it('says who each member still has to predict', () => {
      const day = opened();
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      expect(day.stillToPredictBy('luis', WITH_PABLO)).toEqual(['pablo']);
      expect(day.stillToPredictBy('ana', WITH_PABLO)).toEqual([]);
      predict(day, 'luis', { pablo: 'b' }, WITH_PABLO);
      expect(day.stillToPredictBy('luis', WITH_PABLO)).toEqual([]);
    });

    it('needs the member to have answered first', () => {
      expect(() => predict(opened(), 'luis', { pablo: 'b' }, WITH_PABLO)).toThrow(
        LeagueDayNotAnsweredError,
      );
    });

    it('never changes a prediction already made', () => {
      const day = opened();
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      expect(() => predict(day, 'luis', { ana: 'a' }, WITH_PABLO)).toThrow(
        PlayerNotPredictableError,
      );
    });

    it('takes only members who play and options of the dilemma', () => {
      const day = opened();
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      expect(() => predict(day, 'luis', { sara: 'a' }, WITH_PABLO)).toThrow(
        PlayerNotPredictableError,
      );
      expect(() => predict(day, 'luis', { pablo: 'c' }, WITH_PABLO)).toThrow(
        OptionNotInDilemmaError,
      );
    });

    it('cannot be done once its midnight has come', () => {
      const day = opened();
      answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

      expect(() => predict(day, 'luis', { pablo: 'b' }, WITH_PABLO, MIDNIGHT)).toThrow(
        LeagueDayClosedError,
      );
    });
  });

  describe('its reveal for a member', () => {
    const WITH_PABLO = [...PLAYING, 'pablo'];

    function played(): LeagueDay {
      const day = opened();
      answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
      answer(day, 'luis', 'a', { ana: 'b', marta: 'b' });
      answer(day, 'pablo', 'a', { ana: 'b', luis: 'a', marta: 'a' }, EVENING, WITH_PABLO);
      return day;
    }

    it('is nothing before the member answers, while it is open', () => {
      expect(played().revealFor('marta')).toBeNull();
    });

    it('shows only the votes of the member and of those they predicted, with the points so far', () => {
      expect(played().revealFor('luis')).toEqual({
        final: false,
        votes: [
          { memberId: 'ana', vote: 'b' },
          { memberId: 'luis', vote: 'a' },
        ],
        votePredictions: [
          { memberId: 'ana', playerId: 'luis', vote: 'a' },
          { memberId: 'luis', playerId: 'ana', vote: 'b' },
        ],
        // One of two voted each option: each right prediction is worth 55.
        points: [
          { memberId: 'ana', points: 55 },
          { memberId: 'luis', points: 55 },
        ],
        didNotAnswer: [],
      });
    });

    it('fills in once the member predicts who joined later', () => {
      const day = played();

      predict(day, 'luis', { pablo: 'a' }, WITH_PABLO);

      // Two of three voted a and one b: right about a voter of a is 40, about the one of b, 70.
      expect(day.revealFor('luis')?.points).toEqual([
        { memberId: 'ana', points: 40 },
        { memberId: 'luis', points: 110 },
        { memberId: 'pablo', points: 110 },
      ]);
    });

    it('shows everything with the final points once it closes, also to who did not answer', () => {
      const day = played();
      day.close(MIDNIGHT, WITH_PABLO, WITH_PABLO);

      const reveal = day.revealFor('marta');

      expect(reveal?.final).toBe(true);
      expect(reveal?.votes.map(({ memberId }) => memberId)).toEqual(['ana', 'luis', 'pablo']);
      expect(reveal?.points).toEqual([
        { memberId: 'ana', points: 40 },
        { memberId: 'luis', points: 70 },
        { memberId: 'pablo', points: 110 },
      ]);
    });
  });

  it('forgets the answer of whoever leaves the league while it is open', () => {
    const day = opened();
    answer(day, 'luis', 'a', { ana: 'b', marta: 'a' });

    day.forget('luis');

    expect(day.answeredMemberIds).toEqual([]);
  });

  it('forgets its answers and keeps its points', () => {
    const day = opened();
    answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
    day.close(MIDNIGHT, PLAYING, PLAYING);

    day.forgetAnswers();

    expect(day.answeredMemberIds).toEqual([]);
    expect(day.points).toEqual(new Map([['ana', 0]]));
    expect(day.tally?.votes).toEqual([{ memberId: 'ana', minority: false, majority: false }]);
  });

  it('forgets what the titles count of a member whose player deleted their data', () => {
    const day = opened();
    answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
    answer(day, 'luis', 'a', { ana: 'b', marta: 'b' });
    day.close(MIDNIGHT, PLAYING, PLAYING);

    day.forgetMember('luis');

    expect(day.tally).toEqual({
      votes: [{ memberId: 'ana', minority: false, majority: false }],
      hits: [],
    });
  });

  it('keeps everything through its snapshot', () => {
    const day = opened();
    answer(day, 'ana', 'b', { luis: 'a', marta: 'a' });
    day.close(MIDNIGHT, PLAYING, PLAYING);

    expect(LeagueDay.fromSnapshot(day.toSnapshot()).toSnapshot()).toEqual(day.toSnapshot());
  });

  it('remembers who reported its dilemma, once each, and forgets it with its answers', () => {
    const day = opened();

    day.report('luis');

    expect(day.reportedBy('luis')).toBe(true);
    expect(day.reportedBy('ana')).toBe(false);
    expect(() => day.report('luis')).toThrow(DilemmaAlreadyReportedError);
    expect(LeagueDay.fromSnapshot(day.toSnapshot()).reportedBy('luis')).toBe(true);
    day.forgetMember('luis');
    expect(day.reportedBy('luis')).toBe(false);
    day.report('ana');
    day.forgetAnswers();
    expect(day.toSnapshot().reportedBy).toEqual([]);
  });
});
