import type { AmbienceOrCustom } from '../vos/ambience.vo.ts';
import { AnswerIncompleteError } from '../errors/answer-incomplete.error.ts';
import { DecisionPhaseAlreadyStartedError } from '../errors/decision-phase-already-started.error.ts';
import { DecisionPhaseNotStartedError } from '../errors/decision-phase-not-started.error.ts';
import { DecisionPhaseOverError } from '../errors/decision-phase-over.error.ts';
import { DilemmaAlreadyReportedError } from '../errors/dilemma-already-reported.error.ts';
import { DilemmaNotInGameError } from '../errors/dilemma-not-in-game.error.ts';
import { DilemmaNotInRoundError } from '../errors/dilemma-not-in-round.error.ts';
import { DilemmaNotReportedAsOffensiveError } from '../errors/dilemma-not-reported-as-offensive.error.ts';
import { DilemmaNotRevealedError } from '../errors/dilemma-not-revealed.error.ts';
import { DilemmaSkippedError } from '../errors/dilemma-skipped.error.ts';
import { GameRoundsOverError } from '../errors/game-rounds-over.error.ts';
import { DistributionPredictionNotAllowedError } from '../errors/distribution-prediction-not-allowed.error.ts';
import { DilemmasMissingError } from '../errors/dilemmas-missing.error.ts';
import { DuplicateDilemmaError } from '../errors/duplicate-dilemma.error.ts';
import { DuplicateVotePredictionError } from '../errors/duplicate-vote-prediction.error.ts';
import { InvalidDistributionPredictionError } from '../errors/invalid-distribution-prediction.error.ts';
import { NoVoteToReactToError } from '../errors/no-vote-to-react-to.error.ts';
import { OptionNotInDilemmaError } from '../errors/option-not-in-dilemma.error.ts';
import { PlayerLeftGameError } from '../errors/player-left-game.error.ts';
import { PlayerNotInGameError } from '../errors/player-not-in-game.error.ts';
import { PersonInTheGapVotesError } from '../errors/person-in-the-gap-votes.error.ts';
import { PlayerNotPredictableError } from '../errors/player-not-predictable.error.ts';
import { PlayersMissingError } from '../errors/players-missing.error.ts';
import { PredictionsNotAllowedError } from '../errors/predictions-not-allowed.error.ts';
import { VoteMissingError } from '../errors/vote-missing.error.ts';
import { AnsweredCountChangedEvent } from '../events/answered-count-changed.event.ts';
import { DilemmaRevealedEvent } from '../events/dilemma-revealed.event.ts';
import { GameStageChangedEvent } from '../events/game-stage-changed.event.ts';
import type { DomainEvent } from '../events/domain-event.ts';
import { PlayerJoinedLateEvent } from '../events/player-joined-late.event.ts';
import { ProgressUpdatedEvent } from '../events/progress-updated.event.ts';
import { ReactionsChangedEvent } from '../events/reactions-changed.event.ts';
import { ReadyToMoveOnChangedEvent } from '../events/ready-to-move-on-changed.event.ts';
import { RoundStartedEvent } from '../events/round-started.event.ts';
import type { IdGenerator } from '../ports/id-generator.port.ts';
import type { Randomness } from '../ports/randomness.port.ts';
import type { DilemmaOrigin } from '../vos/round.vo.ts';
import { anonymousGameResults } from '../services/anonymous-game-results.ts';
import { gameResults, type GameResults } from '../services/game-results.ts';
import { mostDivisiveDilemma } from '../services/most-divisive-dilemma.ts';
import { mostUnanimousDilemma } from '../services/most-unanimous-dilemma.ts';
import { peopleInTheGap } from '../services/people-in-the-gap.ts';
import type { RankedPlayer } from '../services/rank-by-points.ts';
import { shuffle } from '../services/random-choice.ts';
import { scoreDistributionPrediction } from '../services/score-distribution-prediction.ts';
import { scoreVotePredictions } from '../services/score-vote-predictions.ts';
import { AnswerVO, type AnswerProps, type Seal, type VotePrediction } from '../vos/answer.vo.ts';
import { DilemmaVO } from '../vos/dilemma.vo.ts';
import { EmojiVO } from '../vos/emoji.vo.ts';
import {
  DistributionPredictionVO,
  type PredictedShare,
} from '../vos/distribution-prediction.vo.ts';
import { IdVO } from '../vos/id.vo.ts';
import { VoteVO } from '../vos/vote.vo.ts';
import { MINIMUM_VOTES_TO_SHOW } from '../vos/votes-to-show.ts';
import type {
  DilemmaLanguage,
  RoomVariant,
  TimePerDilemmaSeconds,
} from '../vos/room-settings.vo.ts';
import type { Player } from './player.ts';

/**
 * A dilemma of the game: its id, the version played, the ids of its options, whether it has the gap
 * and whether its options keep the order of the catalog.
 */
export interface GameDilemma {
  readonly dilemmaId: string;
  readonly version: number;
  readonly optionIds: readonly string[];
  readonly hasGap: boolean;
  readonly fixedOrder: boolean;
}

/** A dilemma as the game plays it: what the catalog gives, where its round took it from and who chose it. */
export interface PlayedDilemma extends GameDilemma {
  readonly origin: DilemmaOrigin;
  /** The player who chose it in the lobby, for a round of the players; null for the others. */
  readonly chosenBy: string | null;
}

/** What the game copies from its room when it starts, and keeps even if the room changes. */
export interface GameSettings {
  /** The ambience whose configuration the room had when the game started, or custom. */
  readonly ambience: AmbienceOrCustom;
  readonly variant: RoomVariant;
  readonly dilemmaLanguage: DilemmaLanguage;
  readonly timePerDilemmaSeconds: TimePerDilemmaSeconds;
}

/** Each round answers its dilemma in the decision phase, then shows it in the reveal. */
export type RoundPhase = 'decision' | 'reveal';

/**
 * The rounds, one after another; then the game results, screen by screen; then the end of the
 * game, where nothing is played any more.
 */
/** Stopped: the host restarted it in its rounds, so it has no results and no end. */
export type GameStage = 'rounds' | 'results' | 'ended' | 'stopped';

/** What revealed the dilemma of a round: everyone answered, its time ran out, or the host. */
export type RevealedBy = 'everyone' | 'time' | 'host';

/** The round in progress: one dilemma, played by everyone at the same time. */
export interface Round {
  /** The position of its dilemma in the game, from 0. */
  readonly position: number;
  readonly dilemmaId: string;
  readonly phase: RoundPhase;
  readonly startedAt: Date;
  /** When its time per dilemma runs out. */
  readonly endsAt: Date;
  /** Null until the dilemma is revealed. */
  readonly revealedBy: RevealedBy | null;
  /** When the dilemma was revealed; null until then. */
  readonly revealedAt: Date | null;
  /** Who moved on to this round from the reveal of the previous one; null for the first. */
  readonly movedOnBy: string | null;
}

/**
 * Why a dilemma is recorded as "did not vote": unanswered when it was revealed, skipped by reporting
 * it, or already revealed when the player joined the game.
 */
export type DidNotVoteReason = 'not-answered' | 'reported' | 'joined-late';

/**
 * What a player answers of a dilemma, complete or not yet: the vote and the predictions made so far.
 * The person in the gap has no vote.
 */
export interface AnswerDraft {
  readonly vote: string | null;
  readonly votePredictions?: readonly VotePrediction[];
  /** In an anonymous room, the distribution prediction so far; without it, the one the player had or the even split. */
  readonly distributionPrediction?: readonly PredictedShare[];
  /** In an anonymous room, the player pressed Ready: once given, it stays. */
  readonly ready?: boolean;
  /** The language the player read the dilemma in; without it, the one they read it in before. */
  readonly language?: string;
}

export { MINIMUM_VOTES_TO_SHOW };

/** What a reaction is to: the dilemma itself, or, in a nominal room, the vote of a player, one's own too. */
export type ReactionTarget =
  { readonly kind: 'dilemma' } | { readonly kind: 'vote'; readonly playerId: string };

/** A reaction in the reveal of a dilemma: to the dilemma, without whom it is about, or to their vote. */
export interface Reaction {
  readonly dilemmaId: string;
  readonly playerId: string;
  /** Whose vote it is a reaction to; null for one to the dilemma. */
  readonly aboutId: string | null;
  readonly emoji: string;
  readonly seal: Seal;
}

/** Where the game is: its rounds, its results and which of their screens, or its end. */
export interface GameStageState {
  readonly kind: GameStage;
  /** Who moved everyone there; null for the rounds. */
  readonly movedOnBy: string | null;
  /** In the results, the screen everyone is on, from 0; null otherwise. */
  readonly step: number | null;
}

/**
 * What the reveal of a dilemma shows. In an anonymous room only the distribution and the count of
 * who did not vote; the rest is empty.
 */
export interface DilemmaReveal {
  readonly position: number;
  readonly dilemmaId: string;
  /** How many chose each option, in the order of the dilemma; null when too few voted to show it. */
  readonly distribution: readonly { readonly optionId: string; readonly count: number }[] | null;
  readonly tooFewVotes: boolean;
  /** How many of those asked voted it, also in an anonymous room. */
  readonly voteCount: number;
  /** How many of those asked did not vote it; who joined once it was revealed was not asked. */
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
   * In a nominal room, how many of the votes they predict the person in the gap got right; null
   * without a gap and in an anonymous room, where their points are theirs alone.
   */
  readonly personInTheGapHits: { readonly right: number; readonly of: number } | null;
  readonly chosenBy: string | null;
  /**
   * Each emoji the dilemma got, the most first, and who reacted with it; in an anonymous room,
   * only how many.
   */
  readonly dilemmaReactions: readonly {
    readonly emoji: string;
    readonly count: number;
    readonly playerIds: readonly string[];
  }[];
  /** In a nominal room, each reaction to a vote. */
  readonly voteReactions: readonly {
    readonly playerId: string;
    readonly aboutId: string;
    readonly emoji: string;
  }[];
}

export interface GameSnapshot {
  readonly id: string;
  readonly roomId: string;
  readonly dilemmas: readonly PlayedDilemma[];
  readonly settings: GameSettings;
  readonly version: number;
  readonly round: Omit<Round, 'dilemmaId'> | null;
  readonly stage: GameStageState;
  /** Who is ready to move on from the reveal or the screen of the results everyone is on. */
  readonly readyToMoveOn: readonly string[];
  readonly reactions: readonly Reaction[];
  /** How long the group spent on the reveal of each dilemma it moved on from. */
  readonly timesSpent: readonly { readonly dilemmaId: string; readonly ms: number }[];
  readonly peopleInTheGap: readonly { readonly dilemmaId: string; readonly playerId: string }[];
  readonly players: readonly {
    readonly id: string;
    readonly left: boolean;
    /** The position of the round in which the player joined the game once started; null from the start. */
    readonly joinedAtPosition: number | null;
    /** The options of each dilemma in the order the player sees them. */
    readonly optionOrders: readonly {
      readonly dilemmaId: string;
      readonly optionOrder: readonly string[];
    }[];
    readonly answers: readonly ({ readonly dilemmaId: string } & AnswerProps)[];
    readonly didNotVote: readonly {
      readonly dilemmaId: string;
      readonly reason: DidNotVoteReason;
    }[];
    /** What the predictions of the player scored in each dilemma revealed; null for none made. */
    readonly points: readonly { readonly dilemmaId: string; readonly points: number | null }[];
    /** The dilemmas the player reported, and whether as offensive, which lets them skip it. */
    readonly reports: readonly { readonly dilemmaId: string; readonly offensive: boolean }[];
    /**
     * The dilemmas the player answered for good: complete, or with a prediction for each player
     * then connected. Who answered does not stop counting as answered when someone comes back.
     */
    readonly answered: readonly string[];
  }[];
}

interface PlayerState {
  readonly optionOrders: Map<string, readonly string[]>;
  readonly answers: Map<string, AnswerVO>;
  readonly didNotVote: Map<string, DidNotVoteReason>;
  readonly points: Map<string, number | null>;
  /** Whether each dilemma the player reported was offensive. */
  readonly reports: Map<string, boolean>;
  /** The dilemmas the player answered for good, also those that missed the predictions of who was away. */
  readonly answered: Set<string>;
  left: boolean;
  /** The position of the round in which the player joined the game once started; null from the start. */
  readonly joinedAtPosition: number | null;
}

interface RoundState {
  readonly position: number;
  phase: RoundPhase;
  readonly startedAt: Date;
  readonly endsAt: Date;
  revealedBy: RevealedBy | null;
  revealedAt: Date | null;
  readonly movedOnBy: string | null;
}

const MS_PER_SECOND = 1000;

export class Game {
  readonly #id: IdVO;
  readonly #roomId: IdVO;
  readonly #dilemmas: readonly DilemmaVO[];
  readonly #origins: ReadonlyMap<
    string,
    { readonly origin: DilemmaOrigin; readonly chosenBy: string | null }
  >;
  readonly #settings: GameSettings;
  #round: RoundState | null = null;
  #stage: GameStage = 'rounds';
  /**
   * The host who moved everyone on to the stage, or stopped the game; null for the rounds and when
   * everyone was ready.
   */
  #stageMovedOnBy: string | null = null;
  /** Who is ready to move on from the reveal or the screen of the results everyone is on. */
  #readyToMoveOn = new Set<string>();
  /** The screen of the results everyone is on. */
  #stageStep = 0;
  /** In the order they were made, a new one taking the place of the one it replaces. */
  #reactions: Reaction[] = [];
  readonly #timesSpent = new Map<string, number>();
  /** Goes up with every change, so the clients can drop what is older than what they hold. */
  #version = 0;
  #peopleInTheGap = new Map<string, string>();
  /** In the order of the players of the game. */
  readonly #players = new Map<string, PlayerState>();
  #events: DomainEvent[] = [];

  private constructor(
    id: string,
    roomId: string,
    dilemmas: readonly PlayedDilemma[],
    settings: GameSettings,
  ) {
    if (dilemmas.length === 0) throw new DilemmasMissingError();
    const ids = dilemmas.map(({ dilemmaId }) => dilemmaId);
    const repeated = ids.find((dilemmaId, index) => ids.indexOf(dilemmaId) !== index);
    if (repeated !== undefined) throw new DuplicateDilemmaError(repeated);

    this.#id = new IdVO(id);
    this.#roomId = new IdVO(roomId);
    this.#dilemmas = dilemmas.map(
      ({ dilemmaId, version, optionIds, hasGap, fixedOrder }) =>
        new DilemmaVO(dilemmaId, version, optionIds, hasGap, fixedOrder),
    );
    this.#origins = new Map(
      dilemmas.map(({ dilemmaId, origin, chosenBy }) => [dilemmaId, { origin, chosenBy }]),
    );
    this.#settings = { ...settings };
  }

  static create(
    {
      roomId,
      dilemmas,
      settings,
    }: {
      readonly roomId: string;
      readonly dilemmas: readonly PlayedDilemma[];
      readonly settings: GameSettings;
    },
    idGenerator: IdGenerator,
  ): Game {
    return new Game(idGenerator.generate(), roomId, dilemmas, settings);
  }

  get id(): string {
    return this.#id.value;
  }

  get roomId(): string {
    return this.#roomId.value;
  }

  /** In the order every player gets them. */
  get dilemmas(): readonly PlayedDilemma[] {
    return this.#dilemmas.map(({ dilemmaId, version, optionIds, hasGap, fixedOrder }) => {
      const { origin, chosenBy } = this.#origins.get(dilemmaId) as {
        origin: DilemmaOrigin;
        chosenBy: string | null;
      };
      return { dilemmaId, version, optionIds, hasGap, fixedOrder, origin, chosenBy };
    });
  }

  get settings(): GameSettings {
    return { ...this.#settings };
  }

  get playerIds(): readonly string[] {
    return [...this.#players.keys()];
  }

  /** The round in progress; null before the game starts. */
  get round(): Round | null {
    if (!this.#round) return null;
    return {
      ...this.#round,
      dilemmaId: this.#roundDilemma().dilemmaId,
      startedAt: new Date(this.#round.startedAt),
      endsAt: new Date(this.#round.endsAt),
      revealedAt: this.#round.revealedAt && new Date(this.#round.revealedAt),
    };
  }

  /** The phase of the round in progress; null before the game starts. */
  get phase(): RoundPhase | null {
    return this.#round?.phase ?? null;
  }

  get isInDecisionPhase(): boolean {
    return this.#stage === 'rounds' && this.#round?.phase === 'decision';
  }

  /** The dilemmas the group has seen revealed, in their order: every one once the rounds are over. */
  get revealedDilemmaIds(): readonly string[] {
    const round = this.#round;
    if (!round) return [];
    const revealed =
      this.#stage === 'rounds' || this.#stage === 'stopped'
        ? round.position + (round.phase === 'reveal' ? 1 : 0)
        : this.#dilemmas.length;
    return this.#dilemmas.slice(0, revealed).map(({ dilemmaId }) => dilemmaId);
  }

  /**
   * The host stops the game in its rounds to restart it: it keeps the answers given, takes no more
   * answers, reveals or steps, and has no results. It keeps who stopped it.
   */
  stop(playerId: string): void {
    if (!this.#round) throw new DecisionPhaseNotStartedError();
    if (this.#stage !== 'rounds') throw new GameRoundsOverError(this.id);
    this.#stage = 'stopped';
    this.#stageMovedOnBy = playerId;
    this.#readyToMoveOn.clear();
    this.#version += 1;
  }

  get version(): number {
    return this.#version;
  }

  /** Where the game is: its rounds, its results and which screen, or its end, and who moved everyone there. */
  get stage(): GameStageState {
    return {
      kind: this.#stage,
      movedOnBy: this.#stageMovedOnBy,
      step: this.#stage === 'results' ? this.#stageStep : null,
    };
  }

  /**
   * The game starts with its first round. Everyone gets the dilemmas in the same order; each player
   * gets the options of each dilemma in an order of their own, but for those with a fixed order;
   * each dilemma with the gap gets its person.
   */
  start(players: readonly Player[], at: Date, randomness: Randomness): void {
    if (this.#round !== null) throw new DecisionPhaseAlreadyStartedError();
    if (players.length === 0) throw new PlayersMissingError();

    const playerIds = players.map(({ id }) => id);
    for (const playerId of playerIds) {
      this.#players.set(playerId, this.#newPlayerState(randomness, null));
    }
    this.#peopleInTheGap = peopleInTheGap(
      this.#dilemmas.filter(({ hasGap }) => hasGap).map(({ dilemmaId }) => dilemmaId),
      playerIds,
      randomness,
    );
    this.#round = this.#roundAt(0, at, null);
    this.#version += 1;
  }

  /**
   * The player answers the dilemma of the round, or changes their answer, until it is revealed. A
   * complete answer is the vote with the distribution prediction and Ready in an anonymous room,
   * and the vote with every prediction in a nominal one; the person in the gap does not vote, and
   * answers with the predictions alone. Once complete, the player has answered the round. The seal
   * is the one in force now, also when the player changes an answer.
   */
  answer(playerId: string, dilemmaId: string, draft: AnswerDraft, seal: Seal, at: Date): void {
    const dilemma = this.#decisionDilemma(dilemmaId);
    const state = this.#activeStateOf(playerId);
    const vote = this.#voteOf(playerId, dilemma, draft.vote);
    if (state.didNotVote.has(dilemmaId)) throw new DilemmaSkippedError(dilemmaId);
    const votePredictions = draft.votePredictions ?? [];
    this.#ensurePredictionsFit(
      dilemma,
      this.playersToPredictBy(playerId, dilemmaId),
      votePredictions,
    );

    const previous = state.answers.get(dilemmaId);
    const wasAnswered = this.#countsAsAnswered(playerId, dilemmaId);
    const anonymous = this.#settings.variant === 'anonymous';
    let answer = new AnswerVO({
      vote,
      votePredictions,
      distributionPrediction: this.#distributionPredictionOf(
        dilemma,
        playerId,
        draft.distributionPrediction,
        previous,
      ),
      ready: anonymous && (draft.ready === true || previous?.ready === true),
      optionOrder: this.optionOrderOf(playerId, dilemmaId),
      responseTimeMs: previous?.responseTimeMs ?? null,
      language: draft.language ?? previous?.language ?? null,
      seal,
    });
    const isComplete = this.#isComplete(playerId, dilemmaId, answer);
    // Who answered keeps counting as answered while they keep every prediction they made.
    const keepsPredictions = (previous?.votePredictions ?? []).every((made) =>
      answer.votePredictions.some((kept) => kept.playerId === made.playerId),
    );
    if (wasAnswered && !isComplete && !keepsPredictions) {
      throw new AnswerIncompleteError(dilemmaId);
    }

    if (isComplete && !wasAnswered) answer = this.#completed(answer, at);
    state.answers.set(dilemmaId, answer);
    this.#version += 1;
    if (isComplete && !wasAnswered) {
      state.answered.add(dilemmaId);
      this.#afterAnswered(playerId);
    }
  }

  /** Who objects to product analytics completes an answer with no time kept. */
  #completed(answer: AnswerVO, at: Date): AnswerVO {
    if (answer.seal.objectsToAnalytics) return answer;
    return answer.completedIn(at.getTime() - (this.#round as RoundState).startedAt.getTime());
  }

  /**
   * In a nominal room, who predicted every connected player counts as answered: nobody has to
   * predict who is away. It never takes back an answer, also when the one away comes back.
   */
  #answerWithoutWhoIsAway(connected: ReadonlySet<string>, at: Date): void {
    if (this.#settings.variant !== 'nominal') return;
    const { dilemmaId } = this.#roundDilemma();
    for (const playerId of this.#activePlayerIds()) {
      const state = this.#stateOf(playerId);
      const answer = state.answers.get(dilemmaId);
      if (answer === undefined || this.#countsAsAnswered(playerId, dilemmaId)) continue;
      const predicted = new Set(answer.votePredictions.map((prediction) => prediction.playerId));
      const toPredict = this.playersToPredictBy(playerId, dilemmaId);
      if (!toPredict.every((other) => predicted.has(other) || !connected.has(other))) continue;
      state.answers.set(dilemmaId, this.#completed(answer, at));
      state.answered.add(dilemmaId);
      this.#version += 1;
      this.#afterAnswered(playerId);
    }
  }

  /**
   * The player reported the dilemma of the round, once. Reported as offensive, they may skip it;
   * the report itself is for Moderation.
   */
  recordReport(playerId: string, dilemmaId: string, offensive: boolean): void {
    // In its decision or in its reveal: only in the decision can it then be skipped.
    this.#roundDilemmaNamed(dilemmaId);
    const state = this.#activeStateOf(playerId);
    if (state.reports.has(dilemmaId)) throw new DilemmaAlreadyReportedError(dilemmaId);

    state.reports.set(dilemmaId, offensive);
    this.#version += 1;
  }

  /** The dilemmas the player reported, in the order of the dilemmas. */
  reportsOf(
    playerId: string,
  ): readonly { readonly dilemmaId: string; readonly offensive: boolean }[] {
    const { reports } = this.#stateOf(playerId);
    return this.#dilemmas.flatMap(({ dilemmaId }) => {
      const offensive = reports.get(dilemmaId);
      return offensive === undefined ? [] : [{ dilemmaId, offensive }];
    });
  }

  /**
   * The player skips the dilemma of the round, which they reported as offensive: it is recorded as
   * "did not vote", for good, and the round does not wait for them.
   */
  skip(playerId: string, dilemmaId: string): void {
    this.#decisionDilemma(dilemmaId);
    const state = this.#activeStateOf(playerId);
    if (state.didNotVote.has(dilemmaId)) return;
    if (state.reports.get(dilemmaId) !== true) {
      throw new DilemmaNotReportedAsOffensiveError(dilemmaId);
    }

    const wasAnswered = this.hasAnswered(playerId);
    state.answers.delete(dilemmaId);
    state.didNotVote.set(dilemmaId, 'reported');
    this.#version += 1;
    if (!wasAnswered) this.#afterAnswered(playerId);
  }

  /**
   * Reveals the dilemma of the round once every player who has not left has answered it, also who
   * is disconnected: a drop of the network takes nobody's vote away, and the host reveals it early
   * when the group does not want to wait. Who is connected tells only whom nobody has to predict.
   * Whether it revealed it.
   */
  revealIfEveryoneAnswered(connectedPlayerIds: readonly string[], at: Date): boolean {
    if (!this.isInDecisionPhase) return false;
    this.#answerWithoutWhoIsAway(new Set(connectedPlayerIds), at);
    const playing = this.#activePlayerIds();
    if (playing.length === 0 || !playing.every((playerId) => this.hasAnswered(playerId))) {
      return false;
    }
    this.reveal('everyone', at);
    return true;
  }

  /**
   * Once the time for the dilemma of the round is over, reveals it. It does nothing before, nor
   * once revealed, so anyone may call it whenever they find the time over. Whether it revealed it.
   */
  runOutRound(at: Date): boolean {
    if (!this.#round || !this.isInDecisionPhase) return false;
    if (at.getTime() < this.#round.endsAt.getTime()) return false;
    this.reveal('time', at);
    return true;
  }

  /**
   * The decision phase of the round ends: whoever has no vote for its dilemma is recorded as "did
   * not vote", but for the person in the gap, who has none to give; nobody can answer it any more
   * and the predictions made are scored. Who may ask for it is up to the room.
   */
  reveal(by: RevealedBy, at: Date): void {
    const { dilemmaId } = this.#decisionDilemma(this.#roundDilemma().dilemmaId);
    const person = this.#peopleInTheGap.get(dilemmaId);
    for (const [playerId, state] of this.#players) {
      if (playerId === person) continue;
      if (!state.answers.has(dilemmaId) && !state.didNotVote.has(dilemmaId)) {
        state.didNotVote.set(dilemmaId, 'not-answered');
      }
    }
    if (this.#settings.variant === 'nominal') this.#score(dilemmaId);
    else this.#scoreDistribution(this.#roundDilemma());
    const round = this.#round as RoundState;
    round.phase = 'reveal';
    round.revealedBy = by;
    round.revealedAt = new Date(at);
    this.#version += 1;
    this.#events.push(new DilemmaRevealedEvent(this.id, round.position, this.#version));
  }

  /**
   * The host takes everyone on without waiting for them to be ready: from the reveal of the round at
   * that position to the next round; from the last one, to the first screen of the game results;
   * from each screen of the results, at the positions after the last round, to the next one; and
   * from the last, to the end of the game. Asked from where the game no longer is, it does nothing,
   * so two who move on at once move one step. Whether it moved on.
   */
  moveOn(playerId: string, fromPosition: number, at: Date): boolean {
    this.#activeStateOf(playerId);
    if (this.#movingOnFrom() !== fromPosition) return false;
    this.#moveEveryoneOn(playerId, at);
    return true;
  }

  /**
   * At the start of a round whose dilemma has the gap: if its person is away, the gap of this round
   * and of the ones after it is drawn again among who is connected and plays the round fully, with
   * the same draw as for a player who joins late. Once someone answered the round it changes
   * nothing, nor without anyone connected to take it.
   */
  keepSomeoneInTheGap(connectedPlayerIds: readonly string[], randomness: Randomness): void {
    if (!this.isInDecisionPhase) return;
    const { position } = this.#round as RoundState;
    const { dilemmaId } = this.#roundDilemma();
    const person = this.#peopleInTheGap.get(dilemmaId);
    const connected = new Set(connectedPlayerIds);
    if (person === undefined || connected.has(person)) return;
    if ([...this.#players.values()].some(({ answers }) => answers.has(dilemmaId))) return;
    const there = this.#activePlayerIds().filter(
      (playerId) => connected.has(playerId) && this.#playsFully(playerId, position),
    );
    if (there.length === 0) return;

    const alreadyChosen = this.#dilemmas
      .slice(0, position)
      .flatMap(({ dilemmaId: before }) => this.#peopleInTheGap.get(before) ?? []);
    const drawn = peopleInTheGap(
      this.#dilemmas
        .slice(position)
        .filter(({ hasGap }) => hasGap)
        .map(({ dilemmaId: withGap }) => withGap),
      there,
      randomness,
      alreadyChosen,
    );
    for (const [withGap, playerId] of drawn) this.#peopleInTheGap.set(withGap, playerId);
    this.#version += 1;
  }

  /** Who is ready to move on from where the group is, in the order they got ready. */
  get playersReadyToMoveOn(): readonly string[] {
    return [...this.#readyToMoveOn];
  }

  /**
   * From the reveal of the round at that position, or from the screen of the results at that
   * position, the player is ready to move on. Once every player who is connected and has not left
   * is, everyone moves on, as the host would take them, without anyone who took them. Asked from
   * where the game no longer is, it does nothing. Whether everyone moved on.
   */
  getReadyToMoveOn(
    playerId: string,
    fromPosition: number,
    connectedPlayerIds: readonly string[],
    at: Date,
  ): boolean {
    this.#activeStateOf(playerId);
    if (this.#movingOnFrom() !== fromPosition || this.#readyToMoveOn.has(playerId)) return false;
    this.#readyToMoveOn.add(playerId);
    if (this.moveOnIfEveryoneIsReady(connectedPlayerIds, at)) return true;
    this.#version += 1;
    this.#events.push(new ReadyToMoveOnChangedEvent(this.id, this.#version));
    return false;
  }

  /**
   * Moves everyone on once every player who is connected and has not left is ready to move on, so
   * the group does not wait for who disconnects or leaves. With nobody connected it waits. Whether
   * everyone moved on.
   */
  moveOnIfEveryoneIsReady(connectedPlayerIds: readonly string[], at: Date): boolean {
    if (this.#movingOnFrom() === null) return false;
    const connected = new Set(connectedPlayerIds);
    const present = this.#activePlayerIds().filter((playerId) => connected.has(playerId));
    if (present.length === 0 || !present.every((playerId) => this.#readyToMoveOn.has(playerId))) {
      return false;
    }
    this.#moveEveryoneOn(null, at);
    return true;
  }

  /**
   * Where the group may move on from: the position of the round in its reveal or, in the results,
   * the number of rounds plus the screen everyone is on. Null anywhere else.
   */
  #movingOnFrom(): number | null {
    const round = this.#round;
    if (!round) return null;
    if (this.#stage === 'results') return this.#dilemmas.length + this.#stageStep;
    return this.#stage === 'rounds' && round.phase === 'reveal' ? round.position : null;
  }

  /**
   * Everyone moves on one step, by the host who took them or, with null, because everyone was
   * ready. Leaving a reveal records the time the group spent on it.
   */
  #moveEveryoneOn(movedOnBy: string | null, at: Date): void {
    const round = this.#round as RoundState;
    this.#readyToMoveOn.clear();
    if (this.#stage === 'results') {
      if (this.#stageStep < this.#resultsScreens() - 1) {
        this.#moveOnTo('results', movedOnBy, this.#stageStep + 1);
      } else {
        this.#moveOnTo('ended', movedOnBy);
      }
      return;
    }
    if (round.revealedAt && !this.#someoneObjectsToAnalyticsIn(this.#roundDilemma().dilemmaId)) {
      // The instance that moves on may run a few milliseconds behind the one that revealed.
      this.#timesSpent.set(
        this.#roundDilemma().dilemmaId,
        Math.max(0, at.getTime() - round.revealedAt.getTime()),
      );
    }
    if (round.position === this.#dilemmas.length - 1) {
      this.#moveOnTo('results', movedOnBy);
      return;
    }
    const next = this.#roundAt(round.position + 1, at, movedOnBy);
    this.#round = next;
    this.#version += 1;
    this.#events.push(new RoundStartedEvent(this.id, next.position, movedOnBy, this.#version));
  }

  /**
   * In the reveal of the round at that position, the player reacts with one emoji to its dilemma,
   * or, in a nominal room, to the vote of a player, their own too; a new reaction to the same
   * thing takes the place of the one before. Outside that reveal it does nothing, so a reaction
   * that arrives once the group moved on is lost. Whether it took it.
   */
  react(
    playerId: string,
    position: number,
    target: ReactionTarget,
    emoji: string,
    seal: Seal,
  ): boolean {
    this.#activeStateOf(playerId);
    const { value } = new EmojiVO(emoji);
    const round = this.#round;
    if (this.#stage !== 'rounds' || round?.position !== position || round.phase !== 'reveal') {
      return false;
    }
    const { dilemmaId } = this.#roundDilemma();
    const aboutId = target.kind === 'vote' ? target.playerId : null;
    if (aboutId !== null) {
      const vote = this.#players.get(aboutId)?.answers.get(dilemmaId)?.vote ?? null;
      if (this.#settings.variant === 'anonymous' || vote === null) {
        throw new NoVoteToReactToError(aboutId, dilemmaId);
      }
    }

    this.#reactions = [
      ...this.#reactions.filter(
        (reaction) =>
          !(
            reaction.dilemmaId === dilemmaId &&
            reaction.playerId === playerId &&
            reaction.aboutId === aboutId
          ),
      ),
      { dilemmaId, playerId, aboutId, emoji: value, seal: { ...seal } },
    ];
    this.#version += 1;
    this.#events.push(new ReactionsChangedEvent(this.id, position, this.#version));
    return true;
  }

  /** Every reaction kept, in the order they were made. Who may see them is up to the caller. */
  reactions(): readonly Reaction[] {
    return this.#reactions.map((reaction) => ({ ...reaction, seal: { ...reaction.seal } }));
  }

  /** The reactions of the player in the reveal at that position: to the dilemma, and to each vote. */
  reactionOf(
    playerId: string,
    position: number,
  ): {
    readonly dilemma: string | null;
    readonly votes: readonly { readonly aboutId: string; readonly emoji: string }[];
  } {
    const dilemmaId = this.#dilemmas[position]?.dilemmaId;
    const own = this.#reactions.filter(
      (reaction) => reaction.dilemmaId === dilemmaId && reaction.playerId === playerId,
    );
    return {
      dilemma: own.find(({ aboutId }) => aboutId === null)?.emoji ?? null,
      votes: own.flatMap(({ aboutId, emoji }) => (aboutId === null ? [] : [{ aboutId, emoji }])),
    };
  }

  /** How long the group spent on the reveal of the dilemma; null until it moved on from it. */
  timeSpentOn(dilemmaId: string): number | null {
    this.#dilemmaOf(dilemmaId);
    return this.#timesSpent.get(dilemmaId) ?? null;
  }

  /**
   * Whoever is behind the player withdrew the game consent or deleted their data: nothing of
   * theirs stays in the game, nor what the others predicted or reacted about them (glossary,
   * «Consentimiento del juego»), and no round waits for them any more.
   */
  forget(playerId: string): void {
    const state = this.#players.get(playerId);
    if (!state) return;
    state.left = true;
    state.answers.clear();
    state.didNotVote.clear();
    state.points.clear();
    state.reports.clear();
    state.answered.clear();
    for (const [otherId, other] of this.#players) {
      if (otherId === playerId) continue;
      for (const [dilemmaId, answer] of other.answers) {
        other.answers.set(dilemmaId, answer.withoutPredictionsAbout(playerId));
      }
    }
    this.#reactions = this.#reactions.filter(
      (reaction) => reaction.playerId !== playerId && reaction.aboutId !== playerId,
    );
    this.#readyToMoveOn.delete(playerId);
    this.#version += 1;
  }

  /** The player leaves on purpose: they keep their answers, and no round waits for them any more. */
  leave(playerId: string): void {
    const state = this.#stateOf(playerId);
    // Once the rounds are over, the results stay as they ended them: who leaves still counts in
    // them, so no screen of the results changes under everyone. The room keeps that they left.
    if (state.left || this.#stage !== 'rounds') return;
    state.left = true;
    this.#version += 1;
  }

  /**
   * A player of the room who was not in the game joins it in the round in progress: the dilemmas
   * already revealed are recorded as "did not vote". In a nominal room they only vote in that round,
   * whose predictions the others have made; from the next one they play fully. The person in the
   * gap of the rounds not started is drawn again with them. A player already in the game stays as
   * they are.
   */
  joinLate(playerId: string, randomness: Randomness): void {
    const round = this.#round;
    if (!round) throw new DecisionPhaseNotStartedError();
    if (this.#players.has(playerId)) return;

    const state = this.#newPlayerState(randomness, round.position);
    const revealed = round.phase === 'reveal' ? round.position + 1 : round.position;
    for (const { dilemmaId } of this.#dilemmas.slice(0, revealed)) {
      state.didNotVote.set(dilemmaId, 'joined-late');
    }
    this.#players.set(playerId, state);
    this.#drawPeopleInTheGapAfter(round.position, randomness);
    this.#version += 1;
    this.#events.push(new PlayerJoinedLateEvent(this.id, playerId, this.#version));
  }

  /** A player who had left comes back to the game where it is. */
  rejoin(playerId: string): void {
    const state = this.#stateOf(playerId);
    if (!state.left) return;
    state.left = false;
    this.#version += 1;
  }

  hasLeft(playerId: string): boolean {
    return this.#stateOf(playerId).left;
  }

  /** How many dilemmas the player has completed or skipped. It never goes down. */
  progressOf(playerId: string): number {
    const state = this.#stateOf(playerId);
    return this.#dilemmas.filter(
      ({ dilemmaId }) =>
        state.didNotVote.get(dilemmaId) === 'reported' ||
        this.#countsAsAnswered(playerId, dilemmaId),
    ).length;
  }

  /** Whether the player has completed or skipped the dilemma of the round. */
  hasAnswered(playerId: string): boolean {
    if (!this.#round) return false;
    const { dilemmaId } = this.#roundDilemma();
    return (
      this.#stateOf(playerId).didNotVote.get(dilemmaId) === 'reported' ||
      this.#countsAsAnswered(playerId, dilemmaId)
    );
  }

  /** How many players still in the game have answered the dilemma of the round: all an anonymous room tells. */
  get answeredCount(): number {
    return this.#activePlayerIds().filter((playerId) => this.hasAnswered(playerId)).length;
  }

  /** The options of the dilemma in the order the player sees them. */
  optionOrderOf(playerId: string, dilemmaId: string): readonly string[] {
    this.#dilemmaOf(dilemmaId);
    return [...(this.#stateOf(playerId).optionOrders.get(dilemmaId) as readonly string[])];
  }

  /**
   * The players whose vote the player predicts in the dilemma: in a nominal room, all the others
   * who play its round fully but the person in the gap, whom nobody predicts; none in an anonymous
   * one, nor in the round a player joined late.
   */
  playersToPredictBy(playerId: string, dilemmaId: string): readonly string[] {
    this.#dilemmaOf(dilemmaId);
    const position = this.#positionOf(dilemmaId);
    if (this.#settings.variant === 'anonymous' || !this.#playsFully(playerId, position)) return [];
    const person = this.#peopleInTheGap.get(dilemmaId);
    return this.#playerIdsPlayingFully(position).filter(
      (other) => other !== playerId && other !== person,
    );
  }

  /** The player whose nickname takes the gap of the dilemma, the same for everyone; null without a gap. */
  personInTheGap(dilemmaId: string): string | null {
    this.#dilemmaOf(dilemmaId);
    return this.#peopleInTheGap.get(dilemmaId) ?? null;
  }

  /** The answers of one player, in the order of the dilemmas. Who may see them is up to the caller. */
  answersOf(playerId: string): readonly ({ readonly dilemmaId: string } & AnswerProps)[] {
    const { answers } = this.#stateOf(playerId);
    return this.#dilemmas.flatMap(({ dilemmaId }) => {
      const answer = answers.get(dilemmaId);
      return answer ? [{ dilemmaId, ...answer.toProps() }] : [];
    });
  }

  /** The dilemmas recorded as "did not vote" for the player, in the order of the dilemmas. */
  didNotVoteOf(
    playerId: string,
  ): readonly { readonly dilemmaId: string; readonly reason: DidNotVoteReason }[] {
    const { didNotVote } = this.#stateOf(playerId);
    return this.#dilemmas.flatMap(({ dilemmaId }) => {
      const reason = didNotVote.get(dilemmaId);
      return reason ? [{ dilemmaId, reason }] : [];
    });
  }

  /** What the vote predictions of the player scored in each dilemma revealed so far; null for none made. */
  pointsOf(
    playerId: string,
  ): readonly { readonly dilemmaId: string; readonly points: number | null }[] {
    const { points } = this.#stateOf(playerId);
    return this.#dilemmas.flatMap(({ dilemmaId }) =>
      points.has(dilemmaId) ? [{ dilemmaId, points: points.get(dilemmaId) ?? null }] : [],
    );
  }

  /**
   * Once the rounds are over, the players by their points, without who left the game, also who
   * joined late: in an anonymous room, who reads the group best; in a nominal one, El Mentalista
   * being whoever holds that title. Null while the rounds go on, and in a stopped game.
   */
  ranking(): readonly RankedPlayer[] | null {
    return this.results()?.ranking ?? null;
  }

  /**
   * Once the rounds are over, among the players who did not leave the game: its titles, the
   * ranking and, in a nominal room, who knows each player best. The titles of an anonymous room
   * come from no vote. Null while the rounds go on, and in a stopped game.
   */
  results(): GameResults | null {
    if (!this.#hasResults()) return null;
    const players = this.#activePlayerIds().map((playerId) => ({
      playerId,
      points: this.#totalOf(playerId),
    }));
    if (this.#settings.variant === 'anonymous') {
      return anonymousGameResults({
        players,
        dilemmas: this.#dilemmas.map(({ dilemmaId }) => {
          const answered = [...this.#players].flatMap(([playerId, state]) => {
            const answer = state.answers.get(dilemmaId);
            return answer ? [{ playerId, state, answer }] : [];
          });
          return {
            dilemmaId,
            personInTheGap: this.#peopleInTheGap.get(dilemmaId) ?? null,
            voterIds: new Set(
              answered.flatMap(({ playerId, answer }) => (answer.vote === null ? [] : [playerId])),
            ),
            points: new Map(
              answered.flatMap(({ playerId, state }) => {
                const points = state.points.get(dilemmaId);
                return typeof points === 'number' ? [[playerId, points] as const] : [];
              }),
            ),
            responseTimesMs: new Map(
              answered.flatMap(({ playerId, answer }) =>
                answer.responseTimeMs === null ? [] : [[playerId, answer.responseTimeMs] as const],
              ),
            ),
          };
        }),
      });
    }
    return gameResults({
      players,
      dilemmas: this.#dilemmas.map(({ dilemmaId }) => {
        const answers = [...this.#players].flatMap(([playerId, state]) => {
          const answer = state.answers.get(dilemmaId);
          return answer ? [{ playerId, answer }] : [];
        });
        return {
          personInTheGap: this.#peopleInTheGap.get(dilemmaId) ?? null,
          votes: this.#votesOf(dilemmaId),
          predictions: answers.flatMap(({ playerId, answer }) =>
            answer.votePredictions.map((prediction) => ({
              playerId,
              aboutId: prediction.playerId,
              vote: prediction.vote,
            })),
          ),
          voteReactions: this.#reactions.flatMap(({ dilemmaId: reacted, playerId, aboutId }) =>
            reacted === dilemmaId && aboutId !== null ? [{ playerId, aboutId }] : [],
          ),
        };
      }),
    });
  }

  /**
   * Once the rounds are over, for the card of the group: the dilemma that divided it the most,
   * of those with enough votes to show their distribution; null while the rounds go on, or
   * without any.
   */
  mostDivisiveDilemma(): string | null {
    if (this.#stage === 'rounds') return null;
    return mostDivisiveDilemma(this.#distributions());
  }

  /**
   * Once the rounds are over, for the screens of the group of an anonymous room: the dilemma the
   * group agreed on the most, of those with enough votes to show their distribution; null while
   * the rounds go on, without any, or when it is the one that divided the group the most.
   */
  mostUnanimousDilemma(): string | null {
    if (this.#stage === 'rounds') return null;
    const unanimous = mostUnanimousDilemma(this.#distributions());
    return unanimous === this.mostDivisiveDilemma() ? null : unanimous;
  }

  #distributions() {
    return this.#dilemmas.map((_, position) => {
      const { dilemmaId, distribution } = this.revealOf(position);
      return { dilemmaId, distribution };
    });
  }

  /** What the reveal of the dilemma at that position shows, once it has been revealed. */
  revealOf(position: number): DilemmaReveal {
    const round = this.#round;
    const revealed =
      round !== null &&
      (position < round.position || (position === round.position && round.phase === 'reveal'));
    const dilemma = this.#dilemmas[position];
    if (!revealed || !dilemma) throw new DilemmaNotRevealedError(position);

    const { dilemmaId } = dilemma;
    const nominal = this.#settings.variant === 'nominal';
    const person = this.#peopleInTheGap.get(dilemmaId) ?? null;
    const answerOf = (playerId: string) => this.#stateOf(playerId).answers.get(dilemmaId);
    const voteOf = (playerId: string) => answerOf(playerId)?.vote ?? null;
    // Who joined once it was revealed was never asked it: the reveal stays as the group saw it. The
    // person in the gap was asked for predictions, not for a vote.
    const asked = this.playerIds.filter(
      (playerId) =>
        playerId !== person && this.#stateOf(playerId).didNotVote.get(dilemmaId) !== 'joined-late',
    );
    const voters = asked.filter((playerId) => voteOf(playerId) !== null);
    const tooFewVotes = !nominal && voters.length < MINIMUM_VOTES_TO_SHOW;
    const predictors = person === null ? voters : [...voters, person];
    const votePredictions = predictors.flatMap((playerId) =>
      (answerOf(playerId)?.votePredictions ?? []).map(({ playerId: aboutId, vote }) => ({
        playerId,
        aboutId,
        vote,
        right: voteOf(aboutId) === vote,
      })),
    );

    return {
      position,
      dilemmaId,
      distribution: tooFewVotes
        ? null
        : dilemma.optionIds.map((optionId) => ({
            optionId,
            count: voters.filter((playerId) => voteOf(playerId) === optionId).length,
          })),
      tooFewVotes,
      voteCount: voters.length,
      didNotVoteCount: asked.length - voters.length,
      votes: nominal ? asked.map((playerId) => ({ playerId, vote: voteOf(playerId) })) : [],
      votePredictions: nominal ? votePredictions : [],
      personInTheGap: person,
      // Of the votes there were, as anyone's own hits: none if they did not answer, or nobody voted.
      personInTheGapHits:
        nominal && person !== null && answerOf(person) !== undefined && voters.length > 0
          ? {
              right: votePredictions.filter(
                ({ playerId, aboutId, right }) =>
                  playerId === person && right && voters.includes(aboutId),
              ).length,
              of: voters.length,
            }
          : null,
      chosenBy: nominal ? (this.#origins.get(dilemmaId)?.chosenBy ?? null) : null,
      ...this.#reactionsShownOf(dilemmaId),
    };
  }

  /** Returns the events recorded since the last call and forgets them. */
  pullEvents(): DomainEvent[] {
    const events = this.#events;
    this.#events = [];
    return events;
  }

  toSnapshot(): GameSnapshot {
    return {
      id: this.id,
      roomId: this.roomId,
      dilemmas: this.dilemmas,
      settings: this.settings,
      version: this.#version,
      round: this.#round && {
        ...this.#round,
        startedAt: new Date(this.#round.startedAt),
        endsAt: new Date(this.#round.endsAt),
        revealedAt: this.#round.revealedAt && new Date(this.#round.revealedAt),
      },
      stage: this.stage,
      readyToMoveOn: this.playersReadyToMoveOn,
      reactions: this.reactions(),
      timesSpent: [...this.#timesSpent].map(([dilemmaId, ms]) => ({ dilemmaId, ms })),
      peopleInTheGap: [...this.#peopleInTheGap].map(([dilemmaId, playerId]) => ({
        dilemmaId,
        playerId,
      })),
      players: [...this.#players].map(([playerId, state]) => ({
        id: playerId,
        left: state.left,
        joinedAtPosition: state.joinedAtPosition,
        optionOrders: [...state.optionOrders].map(([dilemmaId, optionOrder]) => ({
          dilemmaId,
          optionOrder: [...optionOrder],
        })),
        answers: this.answersOf(playerId),
        didNotVote: this.didNotVoteOf(playerId),
        points: this.pointsOf(playerId),
        reports: this.reportsOf(playerId),
        answered: this.#dilemmas
          .map(({ dilemmaId }) => dilemmaId)
          .filter((dilemmaId) => state.answered.has(dilemmaId)),
      })),
    };
  }

  static restore(snapshot: GameSnapshot): Game {
    const game = new Game(snapshot.id, snapshot.roomId, snapshot.dilemmas, snapshot.settings);
    game.#version = snapshot.version;
    game.#stage = snapshot.stage.kind;
    game.#stageMovedOnBy = snapshot.stage.movedOnBy;
    game.#stageStep = snapshot.stage.step ?? 0;
    game.#readyToMoveOn = new Set(snapshot.readyToMoveOn);
    game.#round = snapshot.round && {
      ...snapshot.round,
      startedAt: new Date(snapshot.round.startedAt),
      endsAt: new Date(snapshot.round.endsAt),
      revealedAt: snapshot.round.revealedAt && new Date(snapshot.round.revealedAt),
    };
    game.#reactions = snapshot.reactions.map((reaction) => ({
      ...reaction,
      seal: { ...reaction.seal },
    }));
    for (const { dilemmaId, ms } of snapshot.timesSpent) game.#timesSpent.set(dilemmaId, ms);
    game.#peopleInTheGap = new Map(
      snapshot.peopleInTheGap.map(({ dilemmaId, playerId }) => [dilemmaId, playerId]),
    );
    for (const player of snapshot.players) {
      game.#players.set(player.id, {
        optionOrders: new Map(
          player.optionOrders.map(({ dilemmaId, optionOrder }) => [dilemmaId, [...optionOrder]]),
        ),
        answers: new Map(
          player.answers.map(({ dilemmaId, ...props }) => [dilemmaId, new AnswerVO(props)]),
        ),
        didNotVote: new Map(player.didNotVote.map(({ dilemmaId, reason }) => [dilemmaId, reason])),
        points: new Map(player.points.map(({ dilemmaId, points }) => [dilemmaId, points])),
        reports: new Map(player.reports.map(({ dilemmaId, offensive }) => [dilemmaId, offensive])),
        answered: new Set(player.answered),
        left: player.left,
        joinedAtPosition: player.joinedAtPosition,
      });
    }
    return game;
  }

  /** Each player gets the options of each dilemma in an order of their own, but for a fixed order. */
  #newPlayerState(randomness: Randomness, joinedAtPosition: number | null): PlayerState {
    return {
      optionOrders: new Map(
        this.#dilemmas.map((dilemma) => [
          dilemma.dilemmaId,
          dilemma.fixedOrder ? dilemma.optionIds : shuffle(dilemma.optionIds, randomness),
        ]),
      ),
      answers: new Map(),
      didNotVote: new Map(),
      points: new Map(),
      reports: new Map(),
      answered: new Set(),
      left: false,
      joinedAtPosition,
    };
  }

  #roundAt(position: number, at: Date, movedOnBy: string | null): RoundState {
    return {
      position,
      phase: 'decision',
      startedAt: new Date(at),
      endsAt: new Date(at.getTime() + this.#settings.timePerDilemmaSeconds * MS_PER_SECOND),
      revealedBy: null,
      revealedAt: null,
      movedOnBy,
    };
  }

  #roundDilemma(): DilemmaVO {
    if (!this.#round) throw new DecisionPhaseNotStartedError();
    return this.#dilemmas[this.#round.position] as DilemmaVO;
  }

  /** The dilemma, which must be the one of the round, while the round is in its decision phase. */
  #decisionDilemma(dilemmaId: string): DilemmaVO {
    const dilemma = this.#roundDilemmaNamed(dilemmaId);
    if (!this.isInDecisionPhase) throw new DecisionPhaseOverError();
    return dilemma;
  }

  /** The dilemma of the round, in its decision or in its reveal, if it is that one. */
  #roundDilemmaNamed(dilemmaId: string): DilemmaVO {
    const dilemma = this.#dilemmaOf(dilemmaId);
    if (!this.#round) throw new DecisionPhaseNotStartedError();
    if (dilemma !== this.#roundDilemma()) throw new DilemmaNotInRoundError(dilemmaId);
    return dilemma;
  }

  /** A player who left plays nothing until they come back. */
  #activeStateOf(playerId: string): PlayerState {
    const state = this.#stateOf(playerId);
    if (state.left) throw new PlayerLeftGameError(playerId);
    return state;
  }

  #stateOf(playerId: string): PlayerState {
    const state = this.#players.get(playerId);
    if (!state) throw new PlayerNotInGameError(playerId);
    return state;
  }

  #dilemmaOf(dilemmaId: string): DilemmaVO {
    const dilemma = this.#dilemmas.find((candidate) => candidate.dilemmaId === dilemmaId);
    if (!dilemma) throw new DilemmaNotInGameError(dilemmaId);
    return dilemma;
  }

  /** Answered for good, or complete now. */
  #countsAsAnswered(playerId: string, dilemmaId: string): boolean {
    const state = this.#stateOf(playerId);
    const answer = state.answers.get(dilemmaId);
    if (answer === undefined) return false;
    return state.answered.has(dilemmaId) || this.#isComplete(playerId, dilemmaId, answer);
  }

  /** Ready in an anonymous room; every prediction in a nominal one. The vote is checked on answering. */
  #isComplete(playerId: string, dilemmaId: string, answer: AnswerVO): boolean {
    if (this.#settings.variant === 'anonymous') return answer.ready;
    const predicted = new Set(answer.votePredictions.map((prediction) => prediction.playerId));
    return this.playersToPredictBy(playerId, dilemmaId).every((other) => predicted.has(other));
  }

  /** The vote of the answer, an option of the dilemma; none for the person in the gap, who must not vote. */
  #voteOf(playerId: string, dilemma: DilemmaVO, vote: string | null): string | null {
    if (this.#peopleInTheGap.get(dilemma.dilemmaId) === playerId) {
      if (vote !== null) throw new PersonInTheGapVotesError(dilemma.dilemmaId);
      return null;
    }
    if (vote === null) throw new VoteMissingError();
    const value = new VoteVO(vote).value;
    if (!dilemma.hasOption(value)) throw new OptionNotInDilemmaError(value, dilemma.dilemmaId);
    return value;
  }

  /**
   * In an anonymous room, the distribution prediction of the answer: the one the player sends,
   * which covers the options of the dilemma; else the one they had; else the even split, in the
   * order the player sees the options. None in a nominal room.
   */
  #distributionPredictionOf(
    dilemma: DilemmaVO,
    playerId: string,
    shares: readonly PredictedShare[] | undefined,
    previous: AnswerVO | undefined,
  ): readonly PredictedShare[] | null {
    if (this.#settings.variant !== 'anonymous') {
      if (shares !== undefined) throw new DistributionPredictionNotAllowedError();
      return null;
    }
    if (shares === undefined) {
      return (
        previous?.distributionPrediction ??
        DistributionPredictionVO.even(this.optionOrderOf(playerId, dilemma.dilemmaId))
      ).shares;
    }
    const prediction = new DistributionPredictionVO(shares);
    if (!prediction.coversExactly(dilemma.optionIds)) {
      throw new InvalidDistributionPredictionError('has a share for each option of the dilemma');
    }
    return prediction.shares;
  }

  #ensurePredictionsFit(
    dilemma: DilemmaVO,
    playersToPredict: readonly string[],
    votePredictions: readonly VotePrediction[],
  ): void {
    if (this.#settings.variant === 'anonymous') {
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

  /** In a nominal room the others learn who answered; in an anonymous one, only how many. */
  #afterAnswered(playerId: string): void {
    if (this.#settings.variant === 'anonymous') {
      this.#events.push(new AnsweredCountChangedEvent(this.id, this.answeredCount, this.#version));
      return;
    }
    this.#events.push(
      new ProgressUpdatedEvent(this.id, playerId, this.progressOf(playerId), this.#version),
    );
  }

  /** Whether the rounds were played to their end: a stopped game has no results. */
  /** Whether a player who answered the dilemma objects to product analytics. */
  #someoneObjectsToAnalyticsIn(dilemmaId: string): boolean {
    return [...this.#players.values()].some(
      ({ answers }) => answers.get(dilemmaId)?.seal.objectsToAnalytics === true,
    );
  }

  #hasResults(): boolean {
    return this.#stage === 'results' || this.#stage === 'ended';
  }

  /** Whether the player plays the round fully: from the start, or from the round after they joined. */
  #playsFully(playerId: string, position: number): boolean {
    const { joinedAtPosition } = this.#stateOf(playerId);
    return joinedAtPosition === null || position > joinedAtPosition;
  }

  /** Who plays the round fully: the only ones predicted and scored in it in a nominal room. */
  #playerIdsPlayingFully(position: number): string[] {
    return [...this.#players.keys()].filter((playerId) => this.#playsFully(playerId, position));
  }

  #positionOf(dilemmaId: string): number {
    return this.#dilemmas.findIndex((dilemma) => dilemma.dilemmaId === dilemmaId);
  }

  /**
   * The person in the gap of each round after the position, drawn again among the players who have
   * not left, those who already took the gap in a round up to it going last.
   */
  #drawPeopleInTheGapAfter(position: number, randomness: Randomness): void {
    const alreadyChosen = this.#dilemmas
      .slice(0, position + 1)
      .flatMap(({ dilemmaId }) => this.#peopleInTheGap.get(dilemmaId) ?? []);
    const drawn = peopleInTheGap(
      this.#dilemmas
        .slice(position + 1)
        .filter(({ hasGap }) => hasGap)
        .map(({ dilemmaId }) => dilemmaId),
      this.#activePlayerIds(),
      randomness,
      alreadyChosen,
    );
    for (const [dilemmaId, playerId] of drawn) this.#peopleInTheGap.set(dilemmaId, playerId);
  }

  #activePlayerIds(): string[] {
    return [...this.#players].filter(([, state]) => !state.left).map(([playerId]) => playerId);
  }

  #moveOnTo(stage: GameStage, movedOnBy: string | null, step = 0): void {
    this.#stage = stage;
    this.#stageMovedOnBy = movedOnBy;
    this.#stageStep = step;
    this.#version += 1;
    this.#events.push(new GameStageChangedEvent(this.id, stage, movedOnBy, this.#version));
  }

  /**
   * In an anonymous room, the distribution prediction of each voter, and of the person in the gap,
   * against how many chose each option; with too few votes nobody scores, because the points would
   * tell the distribution.
   */
  #scoreDistribution(dilemma: DilemmaVO): void {
    const { dilemmaId } = dilemma;
    const answered = [...this.#players.values()].flatMap((state) => {
      const answer = state.answers.get(dilemmaId);
      return answer ? [{ state, answer }] : [];
    });
    const voters = answered.filter(({ answer }) => answer.vote !== null);
    if (voters.length < MINIMUM_VOTES_TO_SHOW) return;
    const distribution = dilemma.optionIds.map((optionId) => ({
      optionId,
      count: voters.filter(({ answer }) => answer.vote === optionId).length,
    }));
    for (const { state, answer } of answered) {
      // An answer kept from before the prediction existed counts as a vote, with nothing to score.
      const prediction = answer.distributionPrediction;
      if (!prediction) continue;
      state.points.set(dilemmaId, scoreDistributionPrediction(prediction, distribution));
    }
  }

  /**
   * In a nominal room, the vote predictions of who started the game, the person in the gap's too:
   * each right one scores more the fewer voters chose that option.
   */
  #score(dilemmaId: string): void {
    const points = scoreVotePredictions({
      predictorIds: this.#playerIdsPlayingFully(this.#positionOf(dilemmaId)),
      votes: this.#votesOf(dilemmaId),
      predictionsOf: (playerId) =>
        this.#stateOf(playerId).answers.get(dilemmaId)?.votePredictions ?? [],
    });
    for (const [playerId, scored] of points) {
      this.#stateOf(playerId).points.set(dilemmaId, scored);
    }
  }

  /** The vote of each player who voted the dilemma. */
  #votesOf(dilemmaId: string): Map<string, string> {
    return new Map(
      [...this.#players].flatMap(([playerId, state]) => {
        const vote = state.answers.get(dilemmaId)?.vote ?? null;
        return vote === null ? [] : [[playerId, vote] as const];
      }),
    );
  }

  /** The points of the player in every dilemma revealed, added up. */
  #totalOf(playerId: string): number {
    return [...this.#stateOf(playerId).points.values()].reduce<number>(
      (total, points) => total + (points ?? 0),
      0,
    );
  }

  /**
   * How many screens the results have. In a nominal room, each title won, who knows each one best
   * and the ranking; in an anonymous one, each title won but El Mentalista, whom the ranking marks,
   * the screens of the group that have a dilemma and the ranking.
   */
  #resultsScreens(): number {
    const titles = this.results()?.titles ?? [];
    if (this.#settings.variant === 'nominal') return titles.length + 2;
    const shown = titles.filter(({ title }) => title !== 'el-mentalista').length;
    const group = [this.mostDivisiveDilemma(), this.mostUnanimousDilemma()].filter(
      (dilemmaId) => dilemmaId !== null,
    ).length;
    return shown + group + 1;
  }

  /** The reactions of the dilemma as its reveal shows them: in an anonymous room, nobody's name. */
  #reactionsShownOf(dilemmaId: string): Pick<DilemmaReveal, 'dilemmaReactions' | 'voteReactions'> {
    const nominal = this.#settings.variant === 'nominal';
    const ofDilemma = this.#reactions.filter((reaction) => reaction.dilemmaId === dilemmaId);
    const byEmoji = new Map<string, string[]>();
    for (const { aboutId, emoji, playerId } of ofDilemma) {
      if (aboutId !== null) continue;
      byEmoji.set(emoji, [...(byEmoji.get(emoji) ?? []), playerId]);
    }
    return {
      dilemmaReactions: [...byEmoji]
        .map(([emoji, playerIds]) => ({
          emoji,
          count: playerIds.length,
          playerIds: nominal ? playerIds : [],
        }))
        .sort((a, b) => b.count - a.count),
      voteReactions: nominal
        ? ofDilemma.flatMap(({ playerId, aboutId, emoji }) =>
            aboutId === null ? [] : [{ playerId, aboutId, emoji }],
          )
        : [],
    };
  }
}
