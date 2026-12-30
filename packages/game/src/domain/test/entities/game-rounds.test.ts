import { describe, expect, it } from 'vitest';
import { Game, type GameSettings, type PlayedDilemma } from '../../entities/game.ts';
import { Player } from '../../entities/player.ts';
import { AnswerIncompleteError } from '../../errors/answer-incomplete.error.ts';
import { DecisionPhaseNotStartedError } from '../../errors/decision-phase-not-started.error.ts';
import { DecisionPhaseOverError } from '../../errors/decision-phase-over.error.ts';
import { DilemmaAlreadyReportedError } from '../../errors/dilemma-already-reported.error.ts';
import { DilemmaNotInRoundError } from '../../errors/dilemma-not-in-round.error.ts';
import { DilemmaNotReportedAsOffensiveError } from '../../errors/dilemma-not-reported-as-offensive.error.ts';
import { DilemmaSkippedError } from '../../errors/dilemma-skipped.error.ts';
import { GameRoundsOverError } from '../../errors/game-rounds-over.error.ts';
import { DuplicateVotePredictionError } from '../../errors/duplicate-vote-prediction.error.ts';
import { PlayerLeftGameError } from '../../errors/player-left-game.error.ts';
import { PlayerNotPredictableError } from '../../errors/player-not-predictable.error.ts';
import { PredictionsNotAllowedError } from '../../errors/predictions-not-allowed.error.ts';
import { VoteMissingError } from '../../errors/vote-missing.error.ts';
import { AnsweredCountChangedEvent } from '../../events/answered-count-changed.event.ts';
import { DilemmaRevealedEvent } from '../../events/dilemma-revealed.event.ts';
import { PlayerJoinedLateEvent } from '../../events/player-joined-late.event.ts';
import { ProgressUpdatedEvent } from '../../events/progress-updated.event.ts';
import { ReadyToMoveOnChangedEvent } from '../../events/ready-to-move-on-changed.event.ts';
import { RoundStartedEvent } from '../../events/round-started.event.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { FixedIdGenerator } from '../support/fixed-id-generator.ts';
import { FixedRandomness } from '../support/fixed-randomness.ts';
import { KeepOrderRandomness } from '../support/keep-order-randomness.ts';

const OPTIONS = ['TestPull', 'TestWait', 'TestRun'];
const SEAL = {
  gameConsentVersion: 'TestGameConsentVersion',
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};
const AT = new Date('2026-11-09T10:00:00Z');
const SECOND = 1000;
const NOMINAL: GameSettings = {
  ambience: 'classic',
  variant: 'nominal',
  dilemmaLanguage: 'es',
  timePerDilemmaSeconds: 60,
};
const ANONYMOUS: GameSettings = { ...NOMINAL, variant: 'anonymous' };
const EVERYONE = ['Ana', 'Luis', 'Marta'];

function after(ms: number): Date {
  return new Date(AT.getTime() + ms);
}

/**
 * Ana, Luis and Marta play three dilemmas; the second one has the gap and the third one was added
 * by Luis.
 */
function gameOfThree(settings: GameSettings = NOMINAL, randomness = new KeepOrderRandomness()) {
  const players = EVERYONE.map((nickname) =>
    Player.create(
      {
        underEighteen: false,
        nickname,
        identity: `Test${nickname}Identity`,
        avatar: new AvatarVO('face-01', 'hair-01', 'mustard'),
      },
      new FixedIdGenerator(nickname),
    ),
  );
  const dilemmas: PlayedDilemma[] = ['TestDilemma1', 'TestDilemma2', 'TestDilemma3'].map(
    (dilemmaId, index) => ({
      dilemmaId,
      version: 1,
      optionIds: OPTIONS,
      hasGap: index === 1,
      fixedOrder: false,
      origin: index === 2 ? 'new' : 'random',
      chosenBy: index === 2 ? 'Luis' : null,
      private: index === 2,
    }),
  );
  const game = Game.create(
    { roomId: 'TestRoomId', dilemmas, settings },
    new FixedIdGenerator('TestGameId'),
  );
  game.start(players, AT, randomness);
  game.pullEvents();
  return game;
}

/**
 * The complete answer of a player: the vote with every prediction, or with Ready in an anonymous
 * room; without a vote for the person in the gap.
 */
function complete(game: Game, playerId: string, vote = 'TestPull') {
  const dilemmaId = game.round?.dilemmaId as string;
  return {
    vote: game.personInTheGap(dilemmaId) === playerId ? null : vote,
    ready: true,
    votePredictions: game
      .playersToPredictBy(playerId, dilemmaId)
      .map((other) => ({ playerId: other, vote: 'TestPull' })),
  };
}

/** Everyone answers the dilemma of the round, which reveals it; the rest of the arguments say how. */
function everyoneAnswers(game: Game, votes: Record<string, string> = {}, at = AT): void {
  const dilemmaId = game.round?.dilemmaId as string;
  for (const playerId of EVERYONE) {
    game.answer(playerId, dilemmaId, complete(game, playerId, votes[playerId]), SEAL, at);
  }
  game.revealIfEveryoneAnswered(EVERYONE, AT);
}

describe('Game, by rounds', () => {
  describe('start', () => {
    it('should start the first round, in its decision phase, with the time per dilemma', () => {
      // Act
      const game = gameOfThree();

      // Assert
      expect(game.round).toEqual({
        position: 0,
        dilemmaId: 'TestDilemma1',
        phase: 'decision',
        startedAt: AT,
        endsAt: after(60 * SECOND),
        revealedBy: null,
        revealedAt: null,
        revealedEarlyBy: null,
        movedOnBy: null,
      });
      expect(game.isInDecisionPhase).toBe(true);
    });

    it('should give each player the options of each dilemma in an order of their own', () => {
      // Act
      // Two numbers for each option order.
      const game = gameOfThree(NOMINAL, new FixedRandomness(0, 0, 0, 0, 0, 0, 1, 0));

      // Assert
      const orders = EVERYONE.map((playerId) => game.optionOrderOf(playerId, 'TestDilemma1'));
      for (const order of orders) expect([...order].sort()).toEqual([...OPTIONS].sort());
      expect(new Set(orders.map((order) => order.join())).size).toBeGreaterThan(1);
    });

    it('should give every player the options of a dilemma with a fixed order in the order of the catalog', () => {
      // Arrange
      const players = EVERYONE.map((nickname) =>
        Player.create(
          {
            underEighteen: false,
            nickname,
            identity: `Test${nickname}Identity`,
            avatar: new AvatarVO('face-01', 'hair-01', 'mustard'),
          },
          new FixedIdGenerator(nickname),
        ),
      );
      const game = Game.create(
        {
          roomId: 'TestRoomId',
          dilemmas: [
            {
              dilemmaId: 'TestFixedDilemma',
              version: 1,
              optionIds: OPTIONS,
              hasGap: false,
              fixedOrder: true,
              origin: 'random',
              chosenBy: null,
              private: false,
            },
          ],
          settings: NOMINAL,
        },
        new FixedIdGenerator('TestGameId'),
      );

      // Act
      game.start(players, AT, new FixedRandomness(1, 0, 2, 1, 0, 0));

      // Assert
      for (const playerId of EVERYONE) {
        expect(game.optionOrderOf(playerId, 'TestFixedDilemma')).toEqual(OPTIONS);
      }
    });

    it('should give every player all the others to predict in a nominal room', () => {
      // Act
      const game = gameOfThree();

      // Assert
      expect(game.playersToPredictBy('Ana', 'TestDilemma1')).toEqual(['Luis', 'Marta']);
    });

    it('should give nobody to predict in an anonymous room', () => {
      // Act
      const game = gameOfThree(ANONYMOUS);

      // Assert
      expect(game.playersToPredictBy('Ana', 'TestDilemma1')).toEqual([]);
    });

    it('should choose the same person in the gap for everyone, only for the dilemmas with it', () => {
      // Act
      const game = gameOfThree();

      // Assert
      expect(game.personInTheGap('TestDilemma1')).toBeNull();
      expect(EVERYONE).toContain(game.personInTheGap('TestDilemma2'));
    });
  });

  describe('answer, in a nominal room', () => {
    it('should not count as answered with only the vote', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.answer('Luis', 'TestDilemma1', { vote: 'TestPull' }, SEAL, AT);

      // Assert
      expect(game.hasAnswered('Luis')).toBe(false);
      expect(game.pullEvents()).toEqual([]);
    });

    it('should count as answered once the vote comes with every prediction, and tell the others', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT);

      // Assert
      expect(game.hasAnswered('Luis')).toBe(true);
      expect(game.progressOf('Luis')).toBe(1);
      expect(game.pullEvents()).toEqual([
        new ProgressUpdatedEvent('TestGameId', 'Luis', 1, game.version),
      ]);
    });

    it('should keep the predictions when the player changes the vote, and still count as answered', () => {
      // Arrange
      const game = gameOfThree();
      const answer = complete(game, 'Luis');
      game.answer('Luis', 'TestDilemma1', answer, SEAL, AT);

      // Act
      game.answer('Luis', 'TestDilemma1', { ...answer, vote: 'TestWait' }, SEAL, after(SECOND));

      // Assert
      const [kept] = game.answersOf('Luis');
      expect(kept?.vote).toBe('TestWait');
      expect(kept?.votePredictions).toEqual(answer.votePredictions);
      expect(game.hasAnswered('Luis')).toBe(true);
    });

    it('should not let a complete answer lose its predictions', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT);

      // Act & Assert
      expect(() => game.answer('Luis', 'TestDilemma1', { vote: 'TestWait' }, SEAL, AT)).toThrow(
        AnswerIncompleteError,
      );
    });

    it('should only take the dilemma of the round', () => {
      // Arrange
      const game = gameOfThree();

      // Act & Assert
      expect(() => game.answer('Luis', 'TestDilemma2', complete(game, 'Luis'), SEAL, AT)).toThrow(
        DilemmaNotInRoundError,
      );
    });

    it('should not take predictions without a vote', () => {
      // Arrange
      const game = gameOfThree();

      // Act & Assert
      expect(() =>
        game.answer(
          'Luis',
          'TestDilemma1',
          { vote: '', votePredictions: [{ playerId: 'Ana', vote: 'TestPull' }] },
          SEAL,
          AT,
        ),
      ).toThrow(VoteMissingError);
    });

    it('should throw an error for a vote prediction about oneself or repeated', () => {
      // Arrange
      const game = gameOfThree();
      const draft = (votePredictions: { playerId: string; vote: string }[]) => ({
        vote: 'TestPull',
        votePredictions,
      });

      // Act & Assert
      expect(() =>
        game.answer(
          'Luis',
          'TestDilemma1',
          draft([{ playerId: 'Luis', vote: 'TestPull' }]),
          SEAL,
          AT,
        ),
      ).toThrow(PlayerNotPredictableError);
      expect(() =>
        game.answer(
          'Luis',
          'TestDilemma1',
          draft([
            { playerId: 'Ana', vote: 'TestPull' },
            { playerId: 'Ana', vote: 'TestWait' },
          ]),
          SEAL,
          AT,
        ),
      ).toThrow(DuplicateVotePredictionError);
    });

    it('should record the order of the options the player saw', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, after(SECOND));
      const voter = EVERYONE.find(
        (playerId) => playerId !== game.personInTheGap('TestDilemma2'),
      ) as string;

      // Act
      game.answer(voter, 'TestDilemma2', complete(game, voter), SEAL, after(2 * SECOND));

      // Assert
      const [, answer] = game.answersOf(voter);
      expect(answer?.optionOrder).toEqual(game.optionOrderOf(voter, 'TestDilemma2'));
    });
  });

  describe('answer, with someone disconnected in a nominal room', () => {
    /** Luis votes and predicts Ana alone: Marta is the one away. */
    const withoutMarta = {
      vote: 'TestPull',
      votePredictions: [{ playerId: 'Ana', vote: 'TestWait' }],
    };

    it('should count as answered who predicted every connected player, and tell the others', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', withoutMarta, SEAL, AT);
      game.pullEvents();

      // Act
      game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Assert
      expect(game.hasAnswered('Luis')).toBe(true);
      expect(game.pullEvents()).toEqual([
        new ProgressUpdatedEvent('TestGameId', 'Luis', 1, game.version),
      ]);
    });

    it('should wait for the one away to answer, though nobody has to predict them', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', withoutMarta, SEAL, AT);
      game.answer(
        'Ana',
        'TestDilemma1',
        { vote: 'TestWait', votePredictions: [{ playerId: 'Luis', vote: 'TestPull' }] },
        SEAL,
        AT,
      );

      // Act
      const revealed = game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Assert
      expect(revealed).toBe(false);
      expect(game.hasAnswered('Ana')).toBe(true);
      expect(game.hasAnswered('Luis')).toBe(true);
      expect(game.isInDecisionPhase).toBe(true);
    });

    it('should keep as answered who did so while someone was away, once they come back', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', withoutMarta, SEAL, AT);
      game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Act
      game.revealIfEveryoneAnswered(EVERYONE, after(SECOND));

      // Assert
      expect(game.hasAnswered('Luis')).toBe(true);
      expect(game.round?.phase).toBe('decision');
    });

    it('should let who answered while someone was away change the vote without predicting them', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', withoutMarta, SEAL, AT);
      game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Act
      game.answer(
        'Luis',
        'TestDilemma1',
        { ...withoutMarta, vote: 'TestRun' },
        SEAL,
        after(SECOND),
      );

      // Assert
      expect(game.answersOf('Luis')[0]?.vote).toBe('TestRun');
      expect(game.hasAnswered('Luis')).toBe(true);
    });

    it('should still not let who answered lose the predictions made', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', withoutMarta, SEAL, AT);
      game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Act & Assert
      expect(() => game.answer('Luis', 'TestDilemma1', { vote: 'TestWait' }, SEAL, AT)).toThrow(
        AnswerIncompleteError,
      );
    });

    it('should score a prediction about the one away who had voted', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Marta', 'TestDilemma1', complete(game, 'Marta'), SEAL, AT);
      game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT);
      game.answer('Ana', 'TestDilemma1', complete(game, 'Ana'), SEAL, AT);

      // Act
      game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Assert
      const aboutMarta = game
        .revealOf(0)
        .votePredictions.find(
          ({ playerId, aboutId }) => playerId === 'Luis' && aboutId === 'Marta',
        );
      expect(aboutMarta?.right).toBe(true);
    });
  });

  describe('keepSomeoneInTheGap', () => {
    /** The second round, whose dilemma has the gap, and who took it in the draw. */
    function onTheRoundWithTheGap(): { game: Game; person: string } {
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, AT);
      game.pullEvents();
      return { game, person: game.personInTheGap('TestDilemma2') as string };
    }

    it('should draw the gap of the round that starts again among who is connected when its person is away', () => {
      // Arrange
      const { game, person } = onTheRoundWithTheGap();
      const there = EVERYONE.filter((playerId) => playerId !== person);
      const version = game.version;

      // Act
      game.keepSomeoneInTheGap(there, new KeepOrderRandomness());

      // Assert
      expect(there).toContain(game.personInTheGap('TestDilemma2'));
      expect(game.version).toBeGreaterThan(version);
    });

    it('should keep the person in the gap who is connected', () => {
      // Arrange
      const { game, person } = onTheRoundWithTheGap();

      // Act
      game.keepSomeoneInTheGap(EVERYONE, new KeepOrderRandomness());

      // Assert
      expect(game.personInTheGap('TestDilemma2')).toBe(person);
    });

    it('should keep the person in the gap with nobody else connected to take it', () => {
      // Arrange
      const { game, person } = onTheRoundWithTheGap();

      // Act
      game.keepSomeoneInTheGap([], new KeepOrderRandomness());

      // Assert
      expect(game.personInTheGap('TestDilemma2')).toBe(person);
    });

    it('should change nothing in a round without the gap', () => {
      // Arrange
      const game = gameOfThree();
      const person = game.personInTheGap('TestDilemma2');
      const version = game.version;

      // Act
      game.keepSomeoneInTheGap(
        EVERYONE.filter((playerId) => playerId !== person),
        new KeepOrderRandomness(),
      );

      // Assert
      expect(game.personInTheGap('TestDilemma2')).toBe(person);
      expect(game.version).toBe(version);
    });
  });

  describe('answer, in an anonymous room', () => {
    it('should not take predictions', () => {
      // Arrange
      const game = gameOfThree(ANONYMOUS);

      // Act & Assert
      expect(() =>
        game.answer(
          'Luis',
          'TestDilemma1',
          { vote: 'TestPull', votePredictions: [{ playerId: 'Ana', vote: 'TestPull' }] },
          SEAL,
          AT,
        ),
      ).toThrow(PredictionsNotAllowedError);
    });

    it('should tell how many have answered, never who', () => {
      // Arrange
      const game = gameOfThree(ANONYMOUS);

      // Act
      game.answer('Luis', 'TestDilemma1', { vote: 'TestPull', ready: true }, SEAL, AT);

      // Assert
      expect(game.answeredCount).toBe(1);
      expect(game.pullEvents()).toEqual([
        new AnsweredCountChangedEvent('TestGameId', 1, game.version),
      ]);
    });
  });

  describe('response time', () => {
    it('should record the time from the start of the round to the first complete answer', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', { vote: 'TestPull' }, SEAL, after(10 * SECOND));

      // Act
      game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, after(40 * SECOND));
      game.answer(
        'Luis',
        'TestDilemma1',
        complete(game, 'Luis', 'TestWait'),
        SEAL,
        after(50 * SECOND),
      );

      // Assert
      expect(game.answersOf('Luis').map(({ responseTimeMs }) => responseTimeMs)).toEqual([
        40 * SECOND,
      ]);
    });

    it('should record no time below zero when the round started by a clock a little ahead', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, after(-0.2 * SECOND));

      // Assert
      expect(game.answersOf('Luis').map(({ responseTimeMs }) => responseTimeMs)).toEqual([0]);
    });
  });

  describe('recordReport and skip', () => {
    it('should keep one report of the dilemma of the round by player, and whether as offensive', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.recordReport('Luis', 'TestDilemma1', true);

      // Assert
      expect(game.reportsOf('Luis')).toEqual([{ dilemmaId: 'TestDilemma1', offensive: true }]);
      expect(() => game.recordReport('Luis', 'TestDilemma1', false)).toThrow(
        DilemmaAlreadyReportedError,
      );
    });

    it('should skip a dilemma reported as offensive as "did not vote", answered for the round', () => {
      // Arrange
      const game = gameOfThree();
      game.recordReport('Luis', 'TestDilemma1', true);

      // Act
      game.skip('Luis', 'TestDilemma1');

      // Assert
      expect(game.didNotVoteOf('Luis')).toEqual([
        { dilemmaId: 'TestDilemma1', reason: 'reported' },
      ]);
      expect(game.hasAnswered('Luis')).toBe(true);
      expect(() => game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT)).toThrow(
        DilemmaSkippedError,
      );
    });

    it('should keep the report of the dilemma of the round in its reveal too, without letting it be skipped', () => {
      // Arrange
      const game = gameOfThree();
      game.reveal('time', AT);

      // Act
      game.recordReport('Luis', 'TestDilemma1', true);

      // Assert
      expect(game.reportsOf('Luis')).toEqual([{ dilemmaId: 'TestDilemma1', offensive: true }]);
      expect(() => game.skip('Luis', 'TestDilemma1')).toThrow(DecisionPhaseOverError);
    });

    it('should only take a report of the dilemma of the round', () => {
      // Arrange
      const game = gameOfThree();

      // Act & Assert
      expect(() => game.recordReport('Luis', 'TestDilemma2', false)).toThrow(
        DilemmaNotInRoundError,
      );
    });

    it('should only skip a dilemma the player reported as offensive', () => {
      // Arrange
      const game = gameOfThree();
      game.recordReport('Luis', 'TestDilemma1', false);

      // Act & Assert
      expect(() => game.skip('Luis', 'TestDilemma1')).toThrow(DilemmaNotReportedAsOffensiveError);
    });
  });

  describe('reveal', () => {
    it('should reveal by itself once every player who has not left has answered', () => {
      // Arrange
      const game = gameOfThree();
      for (const playerId of EVERYONE) {
        game.answer(playerId, 'TestDilemma1', complete(game, playerId), SEAL, AT);
      }
      game.pullEvents();

      // Act
      const revealed = game.revealIfEveryoneAnswered(EVERYONE, AT);

      // Assert
      expect(revealed).toBe(true);
      expect(game.round?.phase).toBe('reveal');
      expect(game.round?.revealedBy).toBe('everyone');
      expect(game.pullEvents()).toEqual([new DilemmaRevealedEvent('TestGameId', 0, game.version)]);
    });

    it('should wait for a disconnected player who has not answered, so a drop of the network takes no vote', () => {
      // Arrange
      const game = gameOfThree();
      for (const playerId of ['Ana', 'Luis']) {
        game.answer(playerId, 'TestDilemma1', complete(game, playerId), SEAL, AT);
      }

      // Act
      const revealed = game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Assert
      expect(revealed).toBe(false);
      expect(game.isInDecisionPhase).toBe(true);
      expect(game.didNotVoteOf('Marta')).toEqual([]);
    });

    it('should not wait for a disconnected player who already answered', () => {
      // Arrange
      const game = gameOfThree();
      for (const playerId of EVERYONE) {
        game.answer(playerId, 'TestDilemma1', complete(game, playerId), SEAL, AT);
      }

      // Act
      const revealed = game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);

      // Assert
      expect(revealed).toBe(true);
    });

    it('should not reveal while a connected player has not answered, nor with nobody connected', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Ana', 'TestDilemma1', complete(game, 'Ana'), SEAL, AT);

      // Act & Assert
      expect(game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT)).toBe(false);
      expect(game.revealIfEveryoneAnswered([], AT)).toBe(false);
      expect(game.isInDecisionPhase).toBe(true);
    });

    it('should not wait for a player who left, and wait again for one who comes back', () => {
      // Arrange
      const game = gameOfThree();
      for (const playerId of ['Ana', 'Luis']) {
        game.answer(playerId, 'TestDilemma1', complete(game, playerId), SEAL, AT);
      }
      game.leave('Marta');
      game.rejoin('Marta');

      // Act & Assert
      expect(game.revealIfEveryoneAnswered(EVERYONE, AT)).toBe(false);
      game.leave('Marta');
      expect(game.revealIfEveryoneAnswered(EVERYONE, AT)).toBe(true);
    });

    it('should reveal when the time for the dilemma runs out, and only once', () => {
      // Arrange
      const game = gameOfThree();

      // Act & Assert
      expect(game.runOutRound(after(59 * SECOND))).toBe(false);
      expect(game.runOutRound(after(60 * SECOND))).toBe(true);
      expect(game.round?.revealedBy).toBe('time');
      expect(game.runOutRound(after(61 * SECOND))).toBe(false);
    });

    it('should reveal early when any player asks, and keep who did', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      const revealed = game.revealEarly('Luis', AT);

      // Assert
      expect(revealed).toBe(true);
      expect(game.round?.revealedBy).toBe('early');
      expect(game.round?.revealedEarlyBy).toBe('Luis');
      expect(game.didNotVoteOf('Ana')).toEqual([
        { dilemmaId: 'TestDilemma1', reason: 'not-answered' },
      ]);
    });

    it('should reveal once when two players reveal early at the same time', () => {
      // Arrange
      const game = gameOfThree();
      game.revealEarly('Ana', AT);
      game.pullEvents();

      // Act
      const again = game.revealEarly('Luis', after(SECOND));

      // Assert
      expect(again).toBe(false);
      expect(game.round?.revealedEarlyBy).toBe('Ana');
      expect(game.pullEvents()).toEqual([]);
    });

    it('should reveal by time, naming nobody, when its time ran out before revealing early', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      const revealed = game.revealEarly('Luis', after(60 * SECOND));

      // Assert
      expect(revealed).toBe(true);
      expect(game.round?.revealedBy).toBe('time');
      expect(game.round?.revealedEarlyBy).toBeNull();
    });

    it('should not let a player who left the game reveal it early', () => {
      // Arrange
      const game = gameOfThree();
      game.leave('Marta');

      // Act & Assert
      expect(() => game.revealEarly('Marta', AT)).toThrow(PlayerLeftGameError);
      expect(game.isInDecisionPhase).toBe(true);
    });

    it('should count the vote of an incomplete answer and score only the predictions made', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Ana', 'TestDilemma1', { vote: 'TestPull' }, SEAL, AT);
      game.answer(
        'Marta',
        'TestDilemma1',
        { vote: 'TestPull', votePredictions: [{ playerId: 'Ana', vote: 'TestPull' }] },
        SEAL,
        AT,
      );

      // Act
      game.reveal('time', AT);

      // Assert
      expect(game.didNotVoteOf('Marta')).toEqual([]);
      expect(game.pointsOf('Marta')).toEqual([{ dilemmaId: 'TestDilemma1', points: 10 }]);
      expect(game.pointsOf('Ana')).toEqual([{ dilemmaId: 'TestDilemma1', points: null }]);
    });

    it('should not take any answer once the dilemma is revealed', () => {
      // Arrange
      const game = gameOfThree();
      game.reveal('time', AT);

      // Act & Assert
      expect(() => game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT)).toThrow(
        DecisionPhaseOverError,
      );
    });
  });

  describe('moveOn', () => {
    it('should start the next round with its own time and who moved on', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.pullEvents();

      // Act
      const moved = game.moveOn('Marta', 0, after(30 * SECOND));

      // Assert
      expect(moved).toBe(true);
      expect(game.round).toEqual({
        position: 1,
        dilemmaId: 'TestDilemma2',
        phase: 'decision',
        startedAt: after(30 * SECOND),
        endsAt: after(90 * SECOND),
        revealedBy: null,
        revealedAt: null,
        revealedEarlyBy: null,
        movedOnBy: 'Marta',
      });
      expect(game.pullEvents()).toEqual([
        new RoundStartedEvent('TestGameId', 1, 'Marta', game.version),
      ]);
    });

    it('should move on only once when two players ask from the same round', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, AT);

      // Act
      const moved = game.moveOn('Luis', 0, AT);

      // Assert
      expect(moved).toBe(false);
      expect(game.round?.position).toBe(1);
      expect(game.round?.movedOnBy).toBe('Ana');
    });

    it('should not move on during the decision phase of the round', () => {
      // Arrange
      const game = gameOfThree();

      // Act & Assert
      expect(game.moveOn('Ana', 0, AT)).toBe(false);
      expect(game.round?.position).toBe(0);
    });

    it('should move on from the last round to the game results, keeping the last round', () => {
      // Arrange
      const game = gameOfThree();
      for (const position of [0, 1]) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }
      everyoneAnswers(game);

      // Act
      const moved = game.moveOn('Ana', 2, AT);

      // Assert
      expect(moved).toBe(true);
      expect(game.stage).toEqual({ kind: 'results', movedOnBy: 'Ana', step: 0 });
      expect(game.round?.position).toBe(2);
    });

    it('should forget who was ready to move on from the round it leaves', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.getReadyToMoveOn('Luis', 0, EVERYONE, AT);

      // Act
      game.moveOn('Ana', 0, AT);

      // Assert
      expect(game.playersReadyToMoveOn).toEqual([]);
    });
  });

  describe('getReadyToMoveOn', () => {
    it('should keep who is ready and not move on while someone connected is not', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.pullEvents();

      // Act
      const movedAna = game.getReadyToMoveOn('Ana', 0, EVERYONE, AT);
      const movedLuis = game.getReadyToMoveOn('Luis', 0, EVERYONE, AT);

      // Assert
      expect([movedAna, movedLuis]).toEqual([false, false]);
      expect(game.round?.position).toBe(0);
      expect(game.playersReadyToMoveOn).toEqual(['Ana', 'Luis']);
      expect(game.pullEvents()).toEqual([
        new ReadyToMoveOnChangedEvent('TestGameId', game.version - 1),
        new ReadyToMoveOnChangedEvent('TestGameId', game.version),
      ]);
    });

    it('should move everyone on, without anyone who moved them, once the last one is ready', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.getReadyToMoveOn('Ana', 0, EVERYONE, AT);
      game.getReadyToMoveOn('Luis', 0, EVERYONE, AT);
      game.pullEvents();

      // Act
      const moved = game.getReadyToMoveOn('Marta', 0, EVERYONE, after(30 * SECOND));

      // Assert
      expect(moved).toBe(true);
      expect(game.round).toMatchObject({ position: 1, movedOnBy: null });
      expect(game.playersReadyToMoveOn).toEqual([]);
      expect(game.timeSpentOn('TestDilemma1')).toBe(30 * SECOND);
      expect(game.pullEvents()).toEqual([
        new RoundStartedEvent('TestGameId', 1, null, game.version),
      ]);
    });

    it('should not wait for who is disconnected or left the game', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.leave('Marta');

      // Act
      const moved = game.getReadyToMoveOn('Ana', 0, ['Ana', 'Marta'], AT);

      // Assert
      expect(moved).toBe(true);
      expect(game.round?.position).toBe(1);
    });

    it('should change nothing for a player already ready', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.getReadyToMoveOn('Ana', 0, EVERYONE, AT);
      const version = game.version;
      game.pullEvents();

      // Act
      const moved = game.getReadyToMoveOn('Ana', 0, EVERYONE, AT);

      // Assert
      expect(moved).toBe(false);
      expect(game.version).toBe(version);
      expect(game.pullEvents()).toEqual([]);
    });

    it.each([
      { case: 'the decision phase', position: 0, answered: false },
      { case: 'a round the game left', position: 1, answered: true },
    ])('should take nobody as ready from $case', ({ position, answered }) => {
      // Arrange
      const game = gameOfThree();
      if (answered) everyoneAnswers(game);

      // Act
      const moved = game.getReadyToMoveOn('Ana', position, EVERYONE, AT);

      // Assert
      expect(moved).toBe(false);
      expect(game.playersReadyToMoveOn).toEqual([]);
    });

    it('should move everyone from the last round to the game results without anyone who moved them', () => {
      // Arrange
      const game = gameOfThree();
      for (const position of [0, 1]) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }
      everyoneAnswers(game);

      // Act
      for (const player of EVERYONE) game.getReadyToMoveOn(player, 2, EVERYONE, AT);

      // Assert
      expect(game.stage).toEqual({ kind: 'results', movedOnBy: null, step: 0 });
    });

    it('should throw an error for a player who left the game', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.leave('Luis');

      // Act & Assert
      expect(() => game.getReadyToMoveOn('Luis', 0, EVERYONE, AT)).toThrow(PlayerLeftGameError);
    });
  });

  describe('moveOnIfEveryoneIsReady', () => {
    it('should move everyone on once who was not ready disconnects', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.getReadyToMoveOn('Ana', 0, EVERYONE, AT);
      game.getReadyToMoveOn('Luis', 0, EVERYONE, AT);

      // Act
      const moved = game.moveOnIfEveryoneIsReady(['Ana', 'Luis'], AT);

      // Assert
      expect(moved).toBe(true);
      expect(game.round?.position).toBe(1);
    });

    it.each([
      { case: 'nobody is ready', ready: [], connected: EVERYONE },
      { case: 'nobody is connected', ready: ['Ana'], connected: [] },
    ])('should not move on when $case', ({ ready, connected }) => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      for (const player of ready) game.getReadyToMoveOn(player, 0, EVERYONE, AT);

      // Act
      const moved = game.moveOnIfEveryoneIsReady(connected, AT);

      // Assert
      expect(moved).toBe(false);
      expect(game.round?.position).toBe(0);
    });

    it('should not move on in the decision phase', () => {
      // Act & Assert
      expect(gameOfThree().moveOnIfEveryoneIsReady([], AT)).toBe(false);
    });
  });

  describe('a player who left', () => {
    it('should not answer, report, skip or move on until they come back', () => {
      // Arrange
      const game = gameOfThree();
      game.leave('Luis');

      // Act & Assert
      expect(() => game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT)).toThrow(
        PlayerLeftGameError,
      );
      expect(() => game.recordReport('Luis', 'TestDilemma1', true)).toThrow(PlayerLeftGameError);
      game.rejoin('Luis');
      expect(() =>
        game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT),
      ).not.toThrow();
    });

    it('should not count among those who answered while away', () => {
      // Arrange
      const game = gameOfThree(ANONYMOUS);
      game.answer('Luis', 'TestDilemma1', { vote: 'TestPull', ready: true }, SEAL, AT);

      // Act
      game.leave('Luis');

      // Assert
      expect(game.answeredCount).toBe(0);
      game.rejoin('Luis');
      expect(game.answeredCount).toBe(1);
    });
  });

  describe('joinLate', () => {
    it('should take the player into the round in progress, with "did not vote" for the dilemmas already revealed', () => {
      // Arrange
      const game = gameOfThree();
      for (const position of [0, 1]) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }
      game.pullEvents();
      const version = game.version;

      // Act
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Assert
      expect(game.playerIds).toEqual([...EVERYONE, 'Pedro']);
      expect(game.version).toBe(version + 1);
      expect(game.pullEvents()).toEqual([
        new PlayerJoinedLateEvent('TestGameId', 'Pedro', version + 1),
      ]);
      expect(game.didNotVoteOf('Pedro')).toEqual([
        { dilemmaId: 'TestDilemma1', reason: 'joined-late' },
        { dilemmaId: 'TestDilemma2', reason: 'joined-late' },
      ]);
      expect(game.optionOrderOf('Pedro', 'TestDilemma3')).toEqual(OPTIONS);
      game.answer('Pedro', 'TestDilemma3', { vote: 'TestRun' }, SEAL, AT);
      expect(game.hasAnswered('Pedro')).toBe(true);
    });

    it('should record the dilemma of a round in its reveal as "did not vote", and leave its reveal as it was', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      const reveal = game.revealOf(0);

      // Act
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Assert
      expect(game.didNotVoteOf('Pedro')).toEqual([
        { dilemmaId: 'TestDilemma1', reason: 'joined-late' },
      ]);
      expect(game.revealOf(0)).toEqual(reveal);
      expect(reveal.voteCount + reveal.didNotVoteCount).toBe(EVERYONE.length);
    });

    it('should record as not answered a round the late player did not answer before its reveal', () => {
      // Arrange
      const game = gameOfThree(ANONYMOUS);
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Act: the others answer and the host reveals it, without waiting for Pedro.
      everyoneAnswers(game);
      game.reveal('time', AT);

      // Assert
      expect(game.didNotVoteOf('Pedro')).toEqual([
        { dilemmaId: 'TestDilemma1', reason: 'not-answered' },
      ]);
      expect(game.revealOf(0).didNotVoteCount).toBe(1);
    });

    it('should do nothing for a player who is already in the game', () => {
      // Arrange
      const game = gameOfThree();
      const snapshot = game.toSnapshot();

      // Act
      game.joinLate('Luis', new KeepOrderRandomness());

      // Assert
      expect(game.toSnapshot()).toEqual(snapshot);
    });

    it('should leave a late player out of the predictions of the round they join, so their vote completes their answer', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Ana', 'TestDilemma1', complete(game, 'Ana'), SEAL, AT);

      // Act
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Assert
      expect(game.playersToPredictBy('Pedro', 'TestDilemma1')).toEqual([]);
      expect(game.playersToPredictBy('Luis', 'TestDilemma1')).toEqual(['Ana', 'Marta']);
      expect(game.hasAnswered('Ana')).toBe(true);
      expect(() =>
        game.answer(
          'Luis',
          'TestDilemma1',
          { vote: 'TestPull', votePredictions: [{ playerId: 'Pedro', vote: 'TestPull' }] },
          SEAL,
          AT,
        ),
      ).toThrow(PlayerNotPredictableError);
      game.answer('Pedro', 'TestDilemma1', { vote: 'TestWait' }, SEAL, AT);
      expect(game.hasAnswered('Pedro')).toBe(true);
    });

    it('should take a late player into the predictions from the next round, both ways', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Assert
      expect(game.playersToPredictBy('Pedro', 'TestDilemma3')).toEqual(['Ana', 'Luis', 'Marta']);
      expect(game.playersToPredictBy('Luis', 'TestDilemma3')).toEqual(['Ana', 'Marta', 'Pedro']);
    });

    it('should score a late player only from the next round, and rank them', () => {
      // Arrange
      const game = gameOfThree();
      game.joinLate('Pedro', new KeepOrderRandomness());
      const all = [...EVERYONE, 'Pedro'];

      // Act
      for (let position = 0; position < 3; position += 1) {
        const dilemmaId = game.round?.dilemmaId as string;
        for (const playerId of all) {
          game.answer(playerId, dilemmaId, complete(game, playerId), SEAL, AT);
        }
        game.revealIfEveryoneAnswered(all, AT);
        game.moveOn('Ana', position, AT);
      }

      // Assert
      expect(game.pointsOf('Pedro').map(({ dilemmaId }) => dilemmaId)).toEqual([
        'TestDilemma2',
        'TestDilemma3',
      ]);
      expect(game.results()?.ranking.map(({ playerId }) => playerId)).toContain('Pedro');
    });

    it('should draw again the person in the gap of the rounds not started, the late player among them', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Assert
      expect(game.personInTheGap('TestDilemma2')).toBe('Pedro');
    });

    it('should draw again the person in the gap of the rounds not started without who left', () => {
      // Arrange
      const game = gameOfThree();
      game.leave('Ana');

      // Act
      game.joinLate('Pedro', new FixedRandomness());

      // Assert
      expect(game.personInTheGap('TestDilemma2')).not.toBe('Ana');
    });

    it('should keep the person in the gap of the round in progress', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, AT);
      const personInTheGap = game.personInTheGap('TestDilemma2');

      // Act
      game.joinLate('Pedro', new KeepOrderRandomness());

      // Assert
      expect(game.personInTheGap('TestDilemma2')).toBe(personInTheGap);
    });

    it('should throw an error before the game starts', () => {
      // Arrange
      const game = Game.create(
        {
          roomId: 'TestRoomId',
          dilemmas: [
            {
              dilemmaId: 'TestDilemma1',
              version: 1,
              optionIds: OPTIONS,
              hasGap: false,
              fixedOrder: false,
              origin: 'random',
              chosenBy: null,
              private: false,
            },
          ],
          settings: NOMINAL,
        },
        new FixedIdGenerator('TestGameId'),
      );

      // Act & Assert
      expect(() => game.joinLate('Pedro', new KeepOrderRandomness())).toThrow(
        DecisionPhaseNotStartedError,
      );
    });
  });

  describe('stop', () => {
    it('should stop the game in its rounds, which then takes no more answers, reveals or steps', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.stop('Ana', AT);

      // Assert
      expect(game.stage.kind).toBe('stopped');
      expect(game.isInDecisionPhase).toBe(false);
      expect(() => game.answer('Ana', 'TestDilemma1', complete(game, 'Ana'), SEAL, AT)).toThrow(
        DecisionPhaseOverError,
      );
      expect(game.runOutRound(after(61 * SECOND))).toBe(false);
      expect(game.moveOn('Ana', 0, AT)).toBe(false);
    });

    it('should have no results nor ranking', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.stop('Ana', AT);

      // Assert
      expect(game.results()).toBeNull();
      expect(game.ranking()).toBeNull();
    });

    it('should keep the answers given before it stopped', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Luis', 'TestDilemma1', complete(game, 'Luis'), SEAL, AT);

      // Act
      game.stop('Ana', AT);

      // Assert
      expect(game.answersOf('Luis')).toHaveLength(1);
    });

    it('should tell only the dilemmas revealed before it stopped', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, AT);

      // Act
      game.stop('Ana', AT);

      // Assert
      expect(game.revealedDilemmaIds).toEqual(['TestDilemma1']);
    });

    it('should tell the dilemma of a round in its reveal as revealed', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);

      // Act
      game.stop('Ana', AT);

      // Assert
      expect(game.revealedDilemmaIds).toEqual(['TestDilemma1']);
    });

    it('should be rebuilt stopped', () => {
      // Arrange
      const game = gameOfThree();
      game.stop('Ana', AT);

      // Act
      const restored = Game.restore(game.toSnapshot());

      // Assert
      expect(restored.toSnapshot()).toEqual(game.toSnapshot());
      expect(restored.stage.kind).toBe('stopped');
    });

    it('should throw an error once the rounds are over', () => {
      // Arrange
      const game = gameOfThree();
      for (let position = 0; position < 3; position += 1) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }

      // Act & Assert
      expect(() => game.stop('Ana', AT)).toThrow(GameRoundsOverError);
    });
  });

  describe('when it was played', () => {
    it('should keep when it started, whatever round it is in', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);

      // Act
      game.moveOn('Ana', 0, after(90 * SECOND));

      // Assert
      expect(game.startedAt).toEqual(AT);
      expect(game.endedAt).toBeNull();
    });

    it('should not have started before its first round', () => {
      // Act
      const game = Game.create(
        { roomId: 'TestRoomId', dilemmas: gameOfThree().dilemmas, settings: NOMINAL },
        new FixedIdGenerator('TestGameId'),
      );

      // Assert
      expect(game.startedAt).toBeNull();
    });

    it('should keep when it ended, once the group leaves its results', () => {
      // Arrange
      const game = gameOfThree();
      for (let position = 0; position < 3; position += 1) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }
      const inTheResults = game.endedAt;

      // Act
      for (let step = 3; game.stage.kind === 'results'; step += 1) {
        game.moveOn('Ana', step, after(300 * SECOND));
      }

      // Assert
      expect(inTheResults).toBeNull();
      expect(game.stage.kind).toBe('ended');
      expect(game.endedAt).toEqual(after(300 * SECOND));
    });

    it('should keep when the host stopped it as when it ended', () => {
      // Arrange
      const game = gameOfThree();

      // Act
      game.stop('Ana', after(20 * SECOND));

      // Assert
      expect(game.endedAt).toEqual(after(20 * SECOND));
    });

    it('should be rebuilt with when it started and ended', () => {
      // Arrange
      const game = gameOfThree();
      game.stop('Ana', after(20 * SECOND));

      // Act
      const restored = Game.restore(game.toSnapshot());

      // Assert
      expect(restored.startedAt).toEqual(AT);
      expect(restored.endedAt).toEqual(after(20 * SECOND));
    });
  });

  describe('revealedByOf', () => {
    it('should keep what revealed each dilemma once the group is in another round', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, AT);
      game.runOutRound(after(61 * SECOND));
      game.moveOn('Ana', 1, after(70 * SECOND));

      // Act
      game.revealEarly('Luis', after(80 * SECOND));

      // Assert
      expect(game.revealedByOf('TestDilemma1')).toBe('everyone');
      expect(game.revealedByOf('TestDilemma2')).toBe('time');
      expect(game.revealedByOf('TestDilemma3')).toBe('early');
    });

    it('should be null for a dilemma not revealed', () => {
      // Act
      const game = gameOfThree();

      // Assert
      expect(game.revealedByOf('TestDilemma1')).toBeNull();
    });

    it('should be rebuilt with what revealed each dilemma', () => {
      // Arrange
      const game = gameOfThree();
      everyoneAnswers(game);
      game.moveOn('Ana', 0, AT);

      // Act
      const restored = Game.restore(game.toSnapshot());

      // Assert
      expect(restored.revealedByOf('TestDilemma1')).toBe('everyone');
      expect(restored.toSnapshot()).toEqual(game.toSnapshot());
    });
  });

  describe('revealOf', () => {
    it('should show the distribution, the votes and which predictions were right', () => {
      // Arrange
      const game = gameOfThree();
      const answer = (playerId: string, vote: string) =>
        game.answer(playerId, 'TestDilemma1', complete(game, playerId, vote), SEAL, AT);
      answer('Ana', 'TestPull');
      answer('Luis', 'TestWait');
      answer('Marta', 'TestPull');
      game.revealIfEveryoneAnswered(EVERYONE, AT);

      // Act
      const reveal = game.revealOf(0);

      // Assert
      expect(reveal.distribution).toEqual([
        { optionId: 'TestPull', count: 2 },
        { optionId: 'TestWait', count: 1 },
        { optionId: 'TestRun', count: 0 },
      ]);
      expect(reveal.didNotVoteCount).toBe(0);
      expect(reveal.tooFewVotes).toBe(false);
      expect(reveal.votes).toEqual([
        { playerId: 'Ana', vote: 'TestPull' },
        { playerId: 'Luis', vote: 'TestWait' },
        { playerId: 'Marta', vote: 'TestPull' },
      ]);
      expect(reveal.votePredictions).toContainEqual({
        playerId: 'Ana',
        aboutId: 'Luis',
        vote: 'TestPull',
        right: false,
      });
    });

    it('should show who did not vote, and only the predictions of who voted', () => {
      // Arrange
      const game = gameOfThree();
      game.answer('Ana', 'TestDilemma1', complete(game, 'Ana'), SEAL, AT);
      game.answer('Luis', 'TestDilemma1', { vote: 'TestPull' }, SEAL, AT);
      game.reveal('time', AT);

      // Act
      const reveal = game.revealOf(0);

      // Assert
      expect(reveal.votes).toContainEqual({ playerId: 'Marta', vote: null });
      expect(reveal.voteCount).toBe(2);
      expect(reveal.didNotVoteCount).toBe(1);
      expect(new Set(reveal.votePredictions.map(({ playerId }) => playerId))).toEqual(
        new Set(['Ana']),
      );
    });

    it('should show who added the dilemma and the person in the gap', () => {
      // Arrange
      const game = gameOfThree();
      for (const position of [0, 1]) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }
      everyoneAnswers(game);

      // Act & Assert
      expect(game.revealOf(2).chosenBy).toBe('Luis');
      expect(game.revealOf(1).personInTheGap).toBe(game.personInTheGap('TestDilemma2'));
    });

    it('should show whether the dilemma is the private dilemma of who put it', () => {
      // Arrange
      const game = gameOfThree();
      for (const position of [0, 1]) {
        everyoneAnswers(game);
        game.moveOn('Ana', position, AT);
      }
      everyoneAnswers(game);

      // Act & Assert
      expect(game.revealOf(2).private).toBe(true);
      expect(game.revealOf(0).private).toBe(false);
    });

    it('should show only the distribution in an anonymous room, and hide it with fewer than 3 votes', () => {
      // Arrange
      const game = gameOfThree(ANONYMOUS);
      game.answer('Luis', 'TestDilemma1', { vote: 'TestPull' }, SEAL, AT);
      game.answer('Marta', 'TestDilemma1', { vote: 'TestWait' }, SEAL, AT);
      game.reveal('time', AT);

      // Act
      const reveal = game.revealOf(0);

      // Assert
      expect(reveal.tooFewVotes).toBe(true);
      expect(reveal.distribution).toBeNull();
      expect(reveal.votes).toEqual([]);
      expect(reveal.votePredictions).toEqual([]);
      expect(reveal.chosenBy).toBeNull();
      expect(reveal.didNotVoteCount).toBe(1);
    });
  });

  describe('restore', () => {
    it('should rebuild a game with its round, predictions, skipped dilemmas and points', () => {
      // Arrange
      const game = gameOfThree();
      game.recordReport('Luis', 'TestDilemma1', true);
      game.skip('Luis', 'TestDilemma1');
      game.answer('Ana', 'TestDilemma1', complete(game, 'Ana'), SEAL, AT);
      game.leave('Marta');
      game.revealIfEveryoneAnswered(['Ana', 'Luis'], AT);
      game.joinLate('Pedro', new KeepOrderRandomness());
      game.moveOn('Luis', 0, after(2 * SECOND));

      // Act
      const restored = Game.restore(game.toSnapshot());

      // Assert
      expect(restored.toSnapshot()).toEqual(game.toSnapshot());
    });
  });
});

describe('Game.dilemmaPlays', () => {
  /** The game moves on to the round at that position, everyone answering the rounds before. */
  function playUntil(game: Game, position: number): void {
    while ((game.round?.position ?? 0) < position) {
      everyoneAnswers(game);
      game.moveOn('Ana', game.round!.position, AT);
    }
  }

  it('should give nothing of a dilemma not revealed yet', () => {
    // Arrange
    const game = gameOfThree();

    // Act & Assert
    expect(game.dilemmaPlays).toEqual([]);
  });

  it('should give each public dilemma revealed too, without a vote of the person in the gap', () => {
    // Arrange
    const game = gameOfThree();
    playUntil(game, 2);

    // Act
    const plays = game.dilemmaPlays;

    // Assert
    expect(plays).toEqual([
      { dilemmaId: 'TestDilemma1', version: 1, positions: [0, 0, 0], reactions: [] },
      { dilemmaId: 'TestDilemma2', version: 1, positions: [0, 0], reactions: [] },
    ]);
  });

  it('should give the position of each vote and the emoji of each reaction of a dilemma revealed, without who', () => {
    // Arrange
    const game = gameOfThree();
    playUntil(game, 2);
    everyoneAnswers(game, { Ana: 'TestRun', Luis: 'TestPull', Marta: 'TestRun' });
    game.react('Luis', 2, { kind: 'dilemma' }, '😮', SEAL);
    game.react('Ana', 2, { kind: 'vote', playerId: 'Luis' }, '❤️', SEAL);

    // Act
    const plays = game.dilemmaPlays;

    // Assert
    expect(plays.at(-1)).toEqual({
      dilemmaId: 'TestDilemma3',
      version: 1,
      positions: [2, 0, 2],
      reactions: ['😮', '❤️'],
    });
  });
});
