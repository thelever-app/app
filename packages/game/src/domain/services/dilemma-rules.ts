import { DistributionPredictionNotAllowedError } from '../errors/distribution-prediction-not-allowed.error.ts';
import { DuplicateVotePredictionError } from '../errors/duplicate-vote-prediction.error.ts';
import { InvalidDistributionPredictionError } from '../errors/invalid-distribution-prediction.error.ts';
import { OptionNotInDilemmaError } from '../errors/option-not-in-dilemma.error.ts';
import { PersonInTheGapVotesError } from '../errors/person-in-the-gap-votes.error.ts';
import { PlayerNotPredictableError } from '../errors/player-not-predictable.error.ts';
import { PredictionsNotAllowedError } from '../errors/predictions-not-allowed.error.ts';
import { VoteMissingError } from '../errors/vote-missing.error.ts';
import type { Randomness } from '../ports/randomness.port.ts';
import type { AnswerVO, VotePrediction } from '../vos/answer.vo.ts';
import type { DilemmaVO } from '../vos/dilemma.vo.ts';
import {
  DistributionPredictionVO,
  type PredictedShare,
} from '../vos/distribution-prediction.vo.ts';
import type { RoomVariant } from '../vos/room-settings.vo.ts';
import { VoteVO } from '../vos/vote.vo.ts';
import { MINIMUM_VOTES_TO_SHOW } from '../vos/votes-to-show.ts';
import { anonymousGameResults } from './anonymous-game-results.ts';
import { gameResults, type GameResults, type ResultsPlayer } from './game-results.ts';
import { shuffle } from './random-choice.ts';
import { scoreDistributionPrediction } from './score-distribution-prediction.ts';
import { scoreVotePredictions } from './score-vote-predictions.ts';

/**
 * The rules of one dilemma that every way to play shares: what an answer must hold, when it is
 * complete, what the predictions score and what its reveal shows. Who plays it, and when, is up to
 * the game that holds the dilemma.
 */

/** The options of the dilemma in the order a player sees them: their own, but for a fixed order. */
export function optionOrderFor(dilemma: DilemmaVO, randomness: Randomness): readonly string[] {
  return dilemma.fixedOrder ? dilemma.optionIds : shuffle(dilemma.optionIds, randomness);
}

/** The vote of an answer, an option of the dilemma; none for the person in the gap, who must not vote. */
export function checkedVote(
  dilemma: DilemmaVO,
  isPersonInTheGap: boolean,
  vote: string | null,
): string | null {
  if (isPersonInTheGap) {
    if (vote !== null) throw new PersonInTheGapVotesError(dilemma.dilemmaId);
    return null;
  }
  if (vote === null) throw new VoteMissingError();
  const value = new VoteVO(vote).value;
  if (!dilemma.hasOption(value)) throw new OptionNotInDilemmaError(value, dilemma.dilemmaId);
  return value;
}

/**
 * In an anonymous game, the distribution prediction of an answer: the one the player sends, which
 * covers the options of the dilemma; else the one they had; else the even split, in the order the
 * player sees the options. None in a nominal game.
 */
export function distributionPredictionFor({
  variant,
  dilemma,
  optionOrder,
  shares,
  previous,
}: {
  readonly variant: RoomVariant;
  readonly dilemma: DilemmaVO;
  readonly optionOrder: readonly string[];
  readonly shares: readonly PredictedShare[] | undefined;
  readonly previous: AnswerVO | undefined;
}): readonly PredictedShare[] | null {
  if (variant !== 'anonymous') {
    if (shares !== undefined) throw new DistributionPredictionNotAllowedError();
    return null;
  }
  if (shares === undefined) {
    return (previous?.distributionPrediction ?? DistributionPredictionVO.even(optionOrder)).shares;
  }
  const prediction = new DistributionPredictionVO(shares);
  if (!prediction.coversExactly(dilemma.optionIds)) {
    throw new InvalidDistributionPredictionError('has a share for each option of the dilemma');
  }
  return prediction.shares;
}

/**
 * In a nominal game, one vote prediction at most for each player to predict, each an option of the
 * dilemma; none in an anonymous game.
 */
export function ensurePredictionsFit({
  variant,
  dilemma,
  playersToPredict,
  votePredictions,
}: {
  readonly variant: RoomVariant;
  readonly dilemma: DilemmaVO;
  readonly playersToPredict: readonly string[];
  readonly votePredictions: readonly VotePrediction[];
}): void {
  if (variant === 'anonymous') {
    if (votePredictions.length > 0) throw new PredictionsNotAllowedError();
    return;
  }
  const seen = new Set<string>();
  for (const { playerId, vote } of votePredictions) {
    if (!playersToPredict.includes(playerId)) throw new PlayerNotPredictableError(playerId);
    if (seen.has(playerId)) throw new DuplicateVotePredictionError(playerId);
    seen.add(playerId);
    if (!dilemma.hasOption(vote.trim())) {
      throw new OptionNotInDilemmaError(vote, dilemma.dilemmaId);
    }
  }
}

/** Ready in an anonymous game; every prediction in a nominal one. The vote is checked on answering. */
export function isCompleteAnswer({
  variant,
  answer,
  playersToPredict,
}: {
  readonly variant: RoomVariant;
  readonly answer: AnswerVO;
  readonly playersToPredict: readonly string[];
}): boolean {
  if (variant === 'anonymous') return answer.ready;
  const predicted = new Set(answer.votePredictions.map((prediction) => prediction.playerId));
  return playersToPredict.every((other) => predicted.has(other));
}

/** The vote of each player who voted the dilemma. */
export function votesOf(answers: ReadonlyMap<string, AnswerVO>): Map<string, string> {
  return new Map(
    [...answers].flatMap(([playerId, answer]) =>
      answer.vote === null ? [] : [[playerId, answer.vote] as const],
    ),
  );
}

/**
 * What the predictions of each player scored in the dilemma. In a nominal game, the vote predictions
 * of each predictor, the person in the gap's too: each right one scores more the fewer voters chose
 * that option; null for who made none. In an anonymous one, the distribution prediction of each one
 * who answered, against how many chose each option; with too few votes nobody scores, because the
 * points would tell the distribution.
 */
export function dilemmaPoints({
  variant,
  dilemma,
  predictorIds,
  answers,
}: {
  readonly variant: RoomVariant;
  readonly dilemma: DilemmaVO;
  /** In a nominal game, who plays the dilemma fully. */
  readonly predictorIds: readonly string[];
  /** The answer of each player who answered it. */
  readonly answers: ReadonlyMap<string, AnswerVO>;
}): Map<string, number | null> {
  if (variant === 'nominal') {
    return scoreVotePredictions({
      predictorIds,
      votes: votesOf(answers),
      predictionsOf: (playerId) => answers.get(playerId)?.votePredictions ?? [],
    });
  }
  const voters = [...answers.values()].filter((answer) => answer.vote !== null);
  if (voters.length < MINIMUM_VOTES_TO_SHOW) return new Map();
  const distribution = dilemma.optionIds.map((optionId) => ({
    optionId,
    count: voters.filter((answer) => answer.vote === optionId).length,
  }));
  return new Map(
    [...answers].flatMap(([playerId, answer]) => {
      // An answer kept from before the prediction existed counts as a vote, with nothing to score.
      const prediction = answer.distributionPrediction;
      return prediction
        ? [[playerId, scoreDistributionPrediction(prediction, distribution)] as const]
        : [];
    }),
  );
}

/**
 * What the reveal of a dilemma shows but the reactions. In an anonymous game only the distribution
 * and the count of who did not vote; the rest is empty.
 */
export interface DilemmaRevealed {
  readonly position: number;
  readonly dilemmaId: string;
  /** How many chose each option, in the order of the dilemma; null when too few voted to show it. */
  readonly distribution: readonly { readonly optionId: string; readonly count: number }[] | null;
  readonly tooFewVotes: boolean;
  /** How many of those asked voted it, also in an anonymous game. */
  readonly voteCount: number;
  /** How many of those asked did not vote it. */
  readonly didNotVoteCount: number;
  /** What each player voted, null for who did not vote; never the person in the gap. */
  readonly votes: readonly { readonly playerId: string; readonly vote: string | null }[];
  /** Each vote prediction made, the person in the gap's too, and whether it was right. */
  readonly votePredictions: readonly {
    readonly playerId: string;
    readonly aboutId: string;
    readonly vote: string;
    readonly right: boolean;
  }[];
  readonly personInTheGap: string | null;
  /**
   * In a nominal game, how many of the votes they predict the person in the gap got right; null
   * without a gap and in an anonymous game, where their points are theirs alone.
   */
  readonly personInTheGapHits: { readonly right: number; readonly of: number } | null;
  /** In a nominal game, who put it in its round: its creator if it is private. */
  readonly chosenBy: string | null;
}

/**
 * The reveal of the dilemma: its distribution, too few votes to show it in an anonymous game, and,
 * in a nominal one, who voted what and each prediction, right or not.
 */
export function revealDilemma({
  position,
  dilemma,
  variant,
  personInTheGap,
  askedIds,
  answers,
  chosenBy,
}: {
  readonly position: number;
  readonly dilemma: DilemmaVO;
  readonly variant: RoomVariant;
  readonly personInTheGap: string | null;
  /** Who was asked to vote it, in the order of the game: never the person in the gap. */
  readonly askedIds: readonly string[];
  /** The answer of each player who answered it. */
  readonly answers: ReadonlyMap<string, AnswerVO>;
  readonly chosenBy: string | null;
}): DilemmaRevealed {
  const nominal = variant === 'nominal';
  const voteOf = (playerId: string) => answers.get(playerId)?.vote ?? null;
  const voters = askedIds.filter((playerId) => voteOf(playerId) !== null);
  const tooFewVotes = !nominal && voters.length < MINIMUM_VOTES_TO_SHOW;
  const predictors = personInTheGap === null ? voters : [...voters, personInTheGap];
  const votePredictions = predictors.flatMap((playerId) =>
    (answers.get(playerId)?.votePredictions ?? []).map(({ playerId: aboutId, vote }) => ({
      playerId,
      aboutId,
      vote,
      right: voteOf(aboutId) === vote,
    })),
  );

  return {
    position,
    dilemmaId: dilemma.dilemmaId,
    distribution: tooFewVotes
      ? null
      : dilemma.optionIds.map((optionId) => ({
          optionId,
          count: voters.filter((playerId) => voteOf(playerId) === optionId).length,
        })),
    tooFewVotes,
    voteCount: voters.length,
    didNotVoteCount: askedIds.length - voters.length,
    votes: nominal ? askedIds.map((playerId) => ({ playerId, vote: voteOf(playerId) })) : [],
    votePredictions: nominal ? votePredictions : [],
    personInTheGap,
    // Of the votes there were, as anyone's own hits: none if they did not answer, or nobody voted.
    personInTheGapHits:
      nominal &&
      personInTheGap !== null &&
      answers.get(personInTheGap) !== undefined &&
      voters.length > 0
        ? {
            right: votePredictions.filter(
              ({ playerId, aboutId, right }) =>
                playerId === personInTheGap && right && voters.includes(aboutId),
            ).length,
            of: voters.length,
          }
        : null,
    chosenBy: nominal ? chosenBy : null,
  };
}

/** What the results need of each dilemma of the game. */
export interface ResultsOfDilemma {
  readonly dilemmaId: string;
  readonly personInTheGap: string | null;
  /** The answer of each player who answered it. */
  readonly answers: ReadonlyMap<string, AnswerVO>;
  /** What each player scored in it. */
  readonly points: ReadonlyMap<string, number | null>;
  /** In a nominal game, who reacted to whose vote; none where nobody reacts. */
  readonly voteReactions: readonly { readonly playerId: string; readonly aboutId: string }[];
}

/**
 * The results of a game among the players who count in them: its titles, the ranking and, in a
 * nominal game, who knows each player best. The titles of an anonymous game come from no vote; El
 * Rayo needs the times kept, so a game that keeps none has no El Rayo, as one where nobody reacts
 * has no Imán de reacciones.
 */
export function resultsOf({
  variant,
  players,
  dilemmas,
  averagePerPrediction = false,
}: {
  readonly variant: RoomVariant;
  readonly players: readonly ResultsPlayer[];
  readonly dilemmas: readonly ResultsOfDilemma[];
  /** Whether each one predicted only some of the others in each dilemma, as gameResults takes it. */
  readonly averagePerPrediction?: boolean;
}): GameResults {
  if (variant === 'anonymous') {
    return anonymousGameResults({
      players,
      dilemmas: dilemmas.map(({ dilemmaId, personInTheGap, answers, points }) => ({
        dilemmaId,
        personInTheGap,
        voterIds: new Set(votesOf(answers).keys()),
        points: new Map(
          [...answers.keys()].flatMap((playerId) => {
            const scored = points.get(playerId);
            return typeof scored === 'number' ? [[playerId, scored] as const] : [];
          }),
        ),
        responseTimesMs: new Map(
          [...answers].flatMap(([playerId, answer]) =>
            answer.responseTimeMs === null ? [] : [[playerId, answer.responseTimeMs] as const],
          ),
        ),
      })),
    });
  }
  return gameResults({
    players,
    averagePerPrediction,
    dilemmas: dilemmas.map(({ personInTheGap, answers, voteReactions }) => ({
      personInTheGap,
      votes: votesOf(answers),
      predictions: [...answers].flatMap(([playerId, answer]) =>
        answer.votePredictions.map((prediction) => ({
          playerId,
          aboutId: prediction.playerId,
          vote: prediction.vote,
        })),
      ),
      voteReactions,
    })),
  });
}
