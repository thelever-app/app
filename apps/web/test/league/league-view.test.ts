import { describe, expect, it } from 'vitest';
import {
  didNotAnswerOf,
  guessesOf,
  leaguePlayOf,
  leagueRevealOf,
  lockedOf,
  stepOf,
  tabsOf,
  toPredictOf,
} from '../../src/league/league-view.ts';
import { AVATAR, league, reveal, today } from './league-fixtures.ts';

describe('the league on opening it', () => {
  it('should show the reveal of the day before first, until the member has seen it', () => {
    // Arrange
    const withYesterday = league({ previous: [reveal()] });

    // Act
    const first = stepOf(withYesterday, false, undefined);
    const then = stepOf(withYesterday, true, undefined);

    // Assert
    expect(first).toMatchObject({
      kind: 'reveal',
      reveal: { day: '2026-12-02' },
      today: undefined,
    });
    expect(then.kind).toBe('play');
  });

  it('should show the reveal of today so far once answered', () => {
    // Arrange
    const answer = { vote: 'lie', votePredictions: [] };
    const sofar = reveal({ day: '2026-12-03', final: false });

    // Act
    const answered = stepOf(
      league({ previous: [reveal()], today: [today({ yourAnswer: answer, reveal: sofar })] }),
      false,
      undefined,
    );

    // Assert
    expect(answered).toMatchObject({ kind: 'reveal', reveal: { day: '2026-12-03', final: false } });
  });

  it('should open on the daily dilemma still to answer, or on the one chosen', () => {
    // Arrange
    const answer = { vote: 'lie', votePredictions: [] };
    const both = league({
      dailyDilemmas: ['classic', 'spicy'],
      today: [
        today({ yourAnswer: answer, reveal: reveal({ day: '2026-12-03', final: false }) }),
        today({ ambience: 'spicy' }),
      ],
    });

    // Act
    const first = stepOf(both, false, undefined);
    const chosen = stepOf(both, false, 'classic');

    // Assert
    expect(first).toMatchObject({ kind: 'play', today: { ambience: 'spicy' } });
    expect(chosen).toMatchObject({ kind: 'reveal', today: { ambience: 'classic' } });
    expect(tabsOf(both, chosen)).toEqual([
      { ambience: 'classic', toAnswer: false },
      { ambience: 'spicy', toAnswer: true },
    ]);
  });

  it('should have no tabs with one daily dilemma, but the reveal of each one of the day before', () => {
    // Arrange
    const one = league({ previous: [reveal()] });
    const both = league({
      dailyDilemmas: ['classic', 'spicy'],
      previous: [reveal(), reveal({ ambience: 'spicy' })],
    });

    // Act
    const tabsOfOne = tabsOf(one, stepOf(one, false, undefined));
    const tabsOfBoth = tabsOf(both, stepOf(both, false, 'spicy'));

    // Assert
    expect(tabsOfOne).toEqual([{ ambience: 'classic', toAnswer: false }]);
    expect(tabsOfBoth).toEqual([
      { ambience: 'classic', toAnswer: false },
      { ambience: 'spicy', toAnswer: false },
    ]);
    expect(stepOf(both, false, 'spicy')).toMatchObject({ reveal: { ambience: 'spicy' } });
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
      today: [today({ answered: ['ana'], missing: ['luis', 'marta'] })],
    });

    // Act
    const play = leaguePlayOf(answeredByAna, answeredByAna.today[0]!);

    // Assert
    expect(play.whoAnswered).toBe(true);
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
      members: [
        ...league().members,
        { memberId: 'pablo', nickname: 'Pablo', avatar: AVATAR, inactive: false },
      ],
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
});
