import { describe, expect, it } from 'vitest';
import {
  didNotAnswerOf,
  guessesOf,
  leaguePlayOf,
  leagueRevealOf,
  lockedOf,
  cardOf,
  nextOf,
  stepOf,
  toPredictOf,
} from '../../src/league/league-view.ts';
import { league, member, reveal, today } from './league-fixtures.ts';

describe('the league on opening it', () => {
  it('should open on its home unless a daily dilemma is chosen', () => {
    // Arrange
    const withYesterday = league({ previous: [reveal()] });

    // Act
    const home = stepOf(withYesterday, { dilemma: undefined, yesterday: false });

    // Assert
    expect(home).toEqual({ kind: 'home' });
  });

  it('should play the daily dilemma chosen, or show its reveal so far once answered', () => {
    // Arrange
    const answer = { vote: 'lie', votePredictions: [] };
    const sofar = reveal({ day: '2026-12-03', final: false });
    const both = league({
      dailyDilemmas: ['classic', 'spicy'],
      today: [today({ yourAnswer: answer, reveal: sofar }), today({ ambience: 'spicy' })],
    });

    // Act
    const classic = stepOf(both, { dilemma: 'classic', yesterday: false });
    const spicy = stepOf(both, { dilemma: 'spicy', yesterday: false });

    // Assert
    expect(classic).toMatchObject({
      kind: 'reveal',
      reveal: { day: '2026-12-03', final: false },
      today: { ambience: 'classic' },
    });
    expect(spicy).toMatchObject({ kind: 'play', today: { ambience: 'spicy' } });
  });

  it('should show the reveal of the day before of the daily dilemma chosen', () => {
    // Arrange
    const both = league({
      dailyDilemmas: ['classic', 'spicy'],
      previous: [reveal(), reveal({ ambience: 'spicy' })],
    });

    // Act
    const spicy = stepOf(both, { dilemma: 'spicy', yesterday: true });

    // Assert
    expect(spicy).toMatchObject({
      kind: 'reveal',
      reveal: { ambience: 'spicy' },
      today: undefined,
    });
  });

  it('should go back to its home when what was chosen is not there', () => {
    // Arrange
    const classicOnly = league();

    // Act
    const spicy = stepOf(classicOnly, { dilemma: 'spicy', yesterday: false });
    const yesterday = stepOf(classicOnly, { dilemma: 'classic', yesterday: true });

    // Assert
    expect(spicy).toEqual({ kind: 'home' });
    expect(yesterday).toEqual({ kind: 'home' });
  });

  it('should lead from a reveal to the other daily dilemma of today while it is to answer', () => {
    // Arrange
    const answer = { vote: 'lie', votePredictions: [] };
    const sofar = reveal({ day: '2026-12-03', final: false });
    const one = today({ yourAnswer: answer, reveal: sofar });
    const pending = league({
      dailyDilemmas: ['classic', 'spicy'],
      today: [one, today({ ambience: 'spicy' })],
    });
    const done = league({
      dailyDilemmas: ['classic', 'spicy'],
      today: [one, today({ ambience: 'spicy', yourAnswer: answer, reveal: sofar })],
    });

    // Act
    const next = nextOf(pending, one);
    const none = nextOf(done, one);

    // Assert
    expect(next).toBe('spicy');
    expect(none).toBeUndefined();
  });
});

describe('a daily dilemma on the home of the league', () => {
  it('should be to answer, to predict who came in after, or to see its reveal', () => {
    // Arrange
    const answer = { vote: 'lie', votePredictions: [] };
    const sofar = reveal({ day: '2026-12-03', final: false });

    // Act
    const toAnswer = cardOf(today());
    const toPredict = cardOf(today({ yourAnswer: answer, reveal: sofar, toPredict: ['pablo'] }));
    const toSee = cardOf(today({ yourAnswer: answer, reveal: sofar }));

    // Assert
    expect([toAnswer, toPredict, toSee]).toEqual(['answer', 'predict', 'reveal']);
  });

  it('should lead to its reveal once closed, also for whoever did not answer', () => {
    // Act
    const closed = cardOf(today({ reveal: reveal({ day: '2026-12-03', final: true }) }));

    // Assert
    expect(closed).toBe('reveal');
  });
});

describe('the predictions of the day', () => {
  it('should be of every other member who plays, never of an inactive one', () => {
    // Arrange
    const withInactive = league({
      members: [...league().members.slice(0, 2), { ...league().members[2]!, inactive: true }],
    });

    // Act
    const toPredict = toPredictOf(withInactive, today());

    // Assert
    expect(toPredict).toEqual(['ana']);
  });

  it('should leave out who rests, unless they had already answered the dilemma', () => {
    // Arrange
    const withResting = league({
      members: [...league().members, member('pablo', 'Pablo', { resting: true })],
    });

    // Act
    const unanswered = toPredictOf(withResting, today());
    const answered = toPredictOf(withResting, today({ answered: ['pablo'] }));

    // Assert
    expect(unanswered).toEqual(['ana', 'marta']);
    expect(answered).toEqual(['ana', 'marta', 'pablo']);
  });

  it('should know who has answered today, as a game of one dilemma', () => {
    // Arrange
    const answeredByAna = league({
      today: [today({ answered: ['ana'], missing: ['luis', 'marta'] })],
    });

    // Act
    const play = leaguePlayOf(answeredByAna, answeredByAna.today[0]!);

    // Assert
    expect(play.players.map(({ playerId, answered }) => [playerId, answered])).toEqual([
      ['ana', true],
      ['luis', false],
      ['marta', false],
    ]);
    expect(play.playersToPredict).toEqual(['ana', 'marta']);
  });

  it('should be only of who came in after, predicting them later', () => {
    // Arrange
    const withPablo = league({
      members: [...league().members, member('pablo', 'Pablo')],
      today: [today({ answered: ['luis', 'pablo'], toPredict: ['pablo'] })],
    });
    const {
      today: [day],
    } = withPablo;

    // Act
    const play = leaguePlayOf(withPablo, day!, day!.toPredict);

    // Assert
    expect(play.playersToPredict).toEqual(['pablo']);
    expect(lockedOf(day!)).toEqual(['pablo']);
  });
});

describe('the reveal of a day', () => {
  it('should count the right guesses about who left the league, as its points count them', () => {
    // Arrange: Ana voted and Luis guessed her; then Ana left the league.
    const withoutAna = league({
      members: league().members.filter(({ memberId }) => memberId !== 'ana'),
    });

    // Act
    const shown = leagueRevealOf(withoutAna, reveal());

    // Assert
    expect(shown.yourPoints).toBe(100);
    expect(shown.votePredictions).toContainEqual({
      playerId: 'luis',
      aboutId: 'ana',
      vote: 'lie',
      right: true,
    });
  });

  it('should say whom each member guessed, most points first', () => {
    // Act
    const guesses = guessesOf(league(), reveal());

    // Assert
    expect(guesses).toEqual([
      { memberId: 'luis', right: ['ana'], points: 100 },
      { memberId: 'ana', right: [], points: 0 },
    ]);
  });

  it('should say who did not answer, among those still in the league, once the day closed', () => {
    // Act
    const missing = didNotAnswerOf(league(), reveal());
    const sofar = didNotAnswerOf(league(), reveal({ final: false }));

    // Assert
    expect(missing).toEqual(['marta']);
    expect(sofar).toEqual([]);
  });

  it('should not say that who rests did not answer', () => {
    // Arrange
    const withResting = league({
      members: [...league().members.slice(0, 2), member('marta', 'Marta', { resting: true })],
    });

    // Act
    const missing = didNotAnswerOf(withResting, reveal());

    // Assert
    expect(missing).toEqual([]);
  });
});
