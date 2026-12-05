import { describe, expect, it } from 'vitest';
import {
  didNotAnswerOf,
  guessesOf,
  leaguePlayOf,
  leagueRevealOf,
  stepOf,
  toPredictOf,
} from '../../src/league/league-view.ts';
import { league, reveal, today } from './league-fixtures.ts';

describe('the league on opening it', () => {
  it('should show the reveal of the day before first, until the member has seen it', () => {
    // Arrange
    const withYesterday = league({ previous: reveal() });

    // Act
    const first = stepOf(withYesterday, false);
    const then = stepOf(withYesterday, true);

    // Assert
    expect(first).toMatchObject({ kind: 'reveal', reveal: { day: '2026-12-02' } });
    expect(then.kind).toBe('play');
  });

  it('should show who is missing once answered, and the reveal of today once it closed', () => {
    // Arrange
    const answer = { vote: 'lie', votePredictions: [] };

    // Act
    const answered = stepOf(league({ today: today({ yourAnswer: answer }) }), false);
    const closed = stepOf(
      league({ today: today({ yourAnswer: answer, reveal: reveal({ day: '2026-12-03' }) }) }),
      false,
    );

    // Assert
    expect(answered.kind).toBe('answered');
    expect(closed).toMatchObject({ kind: 'reveal', reveal: { day: '2026-12-03' } });
  });
});

describe('the predictions of the day', () => {
  it('should be of every other member who plays, never of an inactive one', () => {
    // Arrange
    const withInactive = league({
      members: [...league().members.slice(0, 2), { ...league().members[2]!, inactive: true }],
    });

    // Act
    const toPredict = toPredictOf(withInactive);

    // Assert
    expect(toPredict).toEqual(['ana']);
  });

  it('should show who has answered today, as a game of one dilemma', () => {
    // Arrange
    const answeredByAna = league({
      today: today({ answered: ['ana'], missing: ['luis', 'marta'] }),
    });

    // Act
    const play = leaguePlayOf(answeredByAna, answeredByAna.today!);

    // Assert
    expect(play.whoAnswered).toBe(true);
    expect(play.players.map(({ playerId, answered }) => [playerId, answered])).toEqual([
      ['ana', true],
      ['luis', false],
      ['marta', false],
    ]);
    expect(play.playersToPredict).toEqual(['ana', 'marta']);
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

  it('should say who did not answer, among those still in the league', () => {
    // Act
    const missing = didNotAnswerOf(league(), reveal());

    // Assert
    expect(missing).toEqual(['marta']);
  });
});
