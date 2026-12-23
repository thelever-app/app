import type { AmbienceOrCustom } from '../../domain/vos/ambience.vo.ts';
import { requestsToComeBackFor, type RequestToComeBackView } from './get-room-state.use-case.ts';
import type {
  DidNotVoteReason,
  DilemmaReveal,
  Game,
  GameStageState,
  Round,
} from '../../domain/entities/game.ts';
import type { GameTitle, KnownBest } from '../../domain/services/game-results.ts';
import type { RankedPlayer } from '../../domain/services/rank-by-points.ts';
import type { VotePrediction } from '../../domain/vos/answer.vo.ts';
import type { PredictedShare } from '../../domain/vos/distribution-prediction.vo.ts';
import { GameNotFoundError } from '../errors/game-not-found.error.ts';
import { RoomNotFoundError } from '../errors/room-not-found.error.ts';
import { DecisionPhaseNotStartedError } from '../../domain/errors/decision-phase-not-started.error.ts';
import { PlayerNotInGameError } from '../../domain/errors/player-not-in-game.error.ts';
import type { DilemmaCatalog, DilemmaContent } from '../ports/dilemma-catalog.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { GameRepository } from '../ports/game-repository.port.ts';
import type { SentGame } from '../../domain/entities/sent-game.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import type { Room } from '../../domain/entities/room.ts';
import { historyEntryOf, type HistoryEntry } from '../history-entry.ts';

export interface GetGameStateInput {
  readonly gameId: string;
  /** The player who asks: only their answers are returned. */
  readonly playerId: string;
  /** The language the player reads the dilemmas in. */
  readonly language: string;
}

export interface GetGameStateForEachInput {
  readonly gameId: string;
  /** The players who ask, each in the language they read the dilemmas in; whoever may not see the game is left out. */
  readonly viewers: readonly { readonly playerId: string; readonly language: string }[];
}

export interface GetGameStateOutput {
  readonly gameId: string;
  /** The version of the game this state was computed from. */
  readonly gameVersion: number;
  /** The version of the connections of the room this state was computed from. */
  readonly roomVersion: number;
  readonly playerId: string;
  /** The code of the room, so the players can invite others during the game. */
  readonly code: string;
  /** The ambience whose configuration the room had when the game started, or custom. */
  readonly ambience: AmbienceOrCustom;
  /** Only for the host: who was expelled and asks to come back, in the order they asked. */
  readonly requestsToComeBack: readonly RequestToComeBackView[];
  /** The round in progress: which dilemma, its phase and when its time runs out. */
  readonly round: Omit<Round, 'dilemmaId' | 'startedAt' | 'revealedAt'>;
  /** Whether the game is in its rounds, which screen of its results or its end, and who moved everyone there. */
  readonly stage: GameStageState;
  /** Who is ready to move on from the reveal or the screen of the results everyone is on. */
  readonly readyToMoveOn: readonly string[];
  /**
   * Once the rounds are over, the ranking: in an anonymous room, who reads the group best; in a
   * nominal one, by the points of the vote predictions. Null while the rounds go on.
   */
  readonly ranking: readonly RankedPlayer[] | null;
  /**
   * Once the rounds are over: the titles won, in their order; in a nominal room, who knows the
   * player who asks best, which only they see; for the card and the screens of the group, the
   * dilemma that divided it the most and, if another, the one that united it the most. Null while
   * the rounds go on.
   */
  readonly results: {
    readonly titles: readonly GameTitle[];
    readonly knownBestBy: KnownBest | null;
    readonly mostDivisiveDilemma: GroupDilemma | null;
    readonly mostUnanimousDilemma: GroupDilemma | null;
  } | null;
  /** Whether the player who asks plays the game: who joined the room once its rounds were over does not. */
  readonly inGame: boolean;
  /** Who may reveal the dilemma of the round early now. */
  readonly hostId: string;
  /** How many have answered the dilemma of the round; all an anonymous room tells about it. */
  readonly answeredCount: number;
  /**
   * What the reveal of the dilemma of the round shows, once revealed, with what only the player who
   * asks sees of it: their distribution prediction, unless too few voted, and their points; null in
   * its decision phase.
   */
  readonly reveal:
    | (DilemmaReveal & {
        readonly yourDistributionPrediction: readonly PredictedShare[] | null;
        readonly yourPoints: number | null;
        /** Whether it is a private dilemma of the player who asks, who alone shares it. */
        readonly createdByYou: boolean;
        /** The reactions of the player who asks: in an anonymous room, nobody else learns them. */
        readonly yourReactions: {
          readonly dilemma: string | null;
          readonly votes: readonly { readonly aboutId: string; readonly emoji: string }[];
        };
        /** Whether the player who asks has ever liked this dilemma. */
        readonly youLiked: boolean;
      })
    | null;
  /**
   * Their content, in the order every player gets them, with the options in the order of the player
   * who asks and who takes the gap, if it has one.
   */
  readonly dilemmas: readonly (Omit<DilemmaContent, 'language'> & {
    readonly personInTheGap: string | null;
    /** Whether it is the private dilemma of a player, which plays only in a room; false until it is revealed. */
    readonly private: boolean;
  })[];
  /**
   * The players whose vote the player who asks predicts in the dilemma of the round: without the
   * person in the gap, who predicts everyone else; none in an anonymous room.
   */
  readonly playersToPredict: readonly string[];
  readonly players: readonly {
    readonly playerId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
    /** Whether they answered the dilemma of the round; null in an anonymous room, which never tells who. */
    readonly answered: boolean | null;
    readonly connected: boolean;
    /** Left the game on purpose: nobody waits for them. */
    readonly left: boolean;
  }[];
  /** Only the answers of the player who asks, never anybody else's, complete or not yet. */
  readonly answers: readonly {
    readonly dilemmaId: string;
    /** Null for the dilemma the player is the person in the gap of. */
    readonly vote: string | null;
    readonly votePredictions: readonly VotePrediction[];
    /** In an anonymous room, the distribution prediction so far; null in a nominal one. */
    readonly distributionPrediction: readonly PredictedShare[] | null;
    /** In an anonymous room, whether the player pressed Ready. */
    readonly ready: boolean;
  }[];
  /** The dilemmas the player who asks reported, and whether as offensive, so they may skip it. */
  readonly reports: readonly { readonly dilemmaId: string; readonly offensive: boolean }[];
  /** The dilemmas the player who asks is recorded as "did not vote" for. */
  readonly didNotVote: readonly { readonly dilemmaId: string; readonly reason: DidNotVoteReason }[];
  /** The entry of the history of the player once the rounds are over, which the device keeps. */
  readonly history: HistoryEntry | null;
  /** Once the game has ended, the game to go on tomorrow; null before. */
  readonly gameForTomorrow: GameForTomorrow | null;
}

/** What the end of the game says of the game for tomorrow (glossary, «Seguir mañana»). */
export interface GameForTomorrow {
  /**
   * Who plays the one already sent or, until then, who it is for if the player sends it, them
   * first: also who left. Never who is behind each one.
   */
  readonly members: readonly {
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  }[];
  /** How many more members it needs to be sent. */
  readonly missingMembers: number;
  /** Whether it is only for adults, which its message to the group says. */
  readonly adultsOnly: boolean;
  /** The one already sent, while it is kept: there is one per room. */
  readonly sent: {
    readonly sentGameId: string;
    readonly senderNickname: string;
    readonly sentByYou: boolean;
    /** Whether the player is one of its members: who joined the room after it was sent is not. */
    readonly inGame: boolean;
    readonly deadlineAt: Date;
  } | null;
}

/**
 * What a player may know about a game: the round in progress and, once revealed, what its reveal
 * shows; who answered it (in an anonymous room, only how many) and who is connected; and their own
 * answers, options order and whose votes they predict. Never anyone's response time.
 */
export class GetGameStateUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #gameRepository: GameRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #likes: DilemmaLikes;
  readonly #sentGameRepository: SentGameRepository;

  constructor(
    roomRepository: RoomRepository,
    gameRepository: GameRepository,
    dilemmaCatalog: DilemmaCatalog,
    likes: DilemmaLikes,
    sentGameRepository: SentGameRepository,
  ) {
    this.#sentGameRepository = sentGameRepository;
    this.#roomRepository = roomRepository;
    this.#gameRepository = gameRepository;
    this.#dilemmaCatalog = dilemmaCatalog;
    this.#likes = likes;
  }

  async execute({ gameId, playerId, language }: GetGameStateInput): Promise<GetGameStateOutput> {
    const views = await this.executeForEach({ gameId, viewers: [{ playerId, language }] });
    const view = views.get(playerId);
    if (!view) throw new PlayerNotInGameError(playerId);
    return view;
  }

  /**
   * What each of those players may know about the game, by player, from one reading of the game
   * and its room: what one change of the game sends everyone in it.
   */
  async executeForEach({
    gameId,
    viewers,
  }: GetGameStateForEachInput): Promise<ReadonlyMap<string, GetGameStateOutput>> {
    const game = await this.#gameRepository.findById(gameId);
    if (!game) throw new GameNotFoundError(gameId);
    const room = await this.#roomRepository.findById(game.roomId);
    if (!room) throw new RoomNotFoundError(game.roomId);

    // Who joined the room once the rounds were over sees the results and the end, without anything
    // of their own; anyone else must play it, which is checked before anything about it is returned.
    const allowed = viewers.filter(
      ({ playerId }) =>
        game.playerIds.includes(playerId) ||
        (game.stage.kind !== 'rounds' && room.hasPlayer(playerId)),
    );
    if (allowed.length === 0) return new Map();
    const round = game.round;
    if (!round) throw new DecisionPhaseNotStartedError();

    // The versions the game plays, even if a dilemma got a new one since it started.
    const languages = [...new Set(allowed.map(({ language }) => language))];
    const contentsByLanguage = new Map(
      await Promise.all(
        languages.map(
          async (language) =>
            [
              language,
              await this.#dilemmaCatalog.findContents(
                game.dilemmas.map(({ dilemmaId, version }) => ({ dilemmaId, version })),
                language,
              ),
            ] as const,
        ),
      ),
    );
    const results =
      game.stage.kind === 'rounds' || game.stage.kind === 'stopped' ? null : game.results();
    const ranking = game.ranking();
    const sentForTomorrow =
      game.stage.kind === 'ended' && room.gameForTomorrowId !== null
        ? await this.#sentGameRepository.findById(room.gameForTomorrowId)
        : undefined;
    const views = await Promise.all(
      allowed.map(
        async ({ playerId, language }) =>
          [
            playerId,
            await this.#viewOf(game, room, round, playerId, {
              contents: contentsByLanguage.get(language)!,
              results,
              ranking,
              sentForTomorrow,
            }),
          ] as const,
      ),
    );
    return new Map(views);
  }

  /** What the player sees of the game, from what every player of it shares. */
  async #viewOf(
    game: Game,
    room: Room,
    round: Round,
    playerId: string,
    shared: {
      readonly contents: readonly DilemmaContent[];
      readonly results: ReturnType<Game['results']> | null;
      readonly ranking: readonly RankedPlayer[] | null;
      readonly sentForTomorrow: SentGame | undefined;
    },
  ): Promise<GetGameStateOutput> {
    const inGame = game.playerIds.includes(playerId);
    const answers = (inGame ? game.answersOf(playerId) : []).map(
      ({ dilemmaId, vote, votePredictions, distributionPrediction, ready }) => ({
        dilemmaId,
        vote,
        votePredictions,
        distributionPrediction,
        ready,
      }),
    );
    const identity = room.players.find(({ id }) => id === playerId)?.identity ?? '';
    const anonymous = game.settings.variant === 'anonymous';

    // Nicknames live in the room; the game only knows who plays it.
    const players = room.players
      .filter((player) => game.playerIds.includes(player.id))
      .map((player) => ({
        playerId: player.id,
        nickname: player.nickname,
        avatar: { face: player.avatar.face, hair: player.avatar.hair, color: player.avatar.color },
        answered: anonymous ? null : game.hasAnswered(player.id),
        connected: room.isConnected(player.id),
        left: room.hasLeft(player.id),
      }));

    // Told only once revealed: before, it would give away that a player of the room wrote it.
    const revealedIds = new Set(game.revealedDilemmaIds);
    const privateIds = new Set(
      game.dilemmas
        .filter((dilemma) => dilemma.private && revealedIds.has(dilemma.dilemmaId))
        .map(({ dilemmaId }) => dilemmaId),
    );
    const dilemmas = shared.contents.map((content) => {
      const optionOrder = inGame
        ? game.optionOrderOf(playerId, content.dilemmaId)
        : content.options.map(({ optionId }) => optionId);
      const options = optionOrder.map((optionId) =>
        content.options.find((option) => option.optionId === optionId)!,
      );
      return {
        dilemmaId: content.dilemmaId,
        text: content.text,
        options,
        category: content.category,
        personInTheGap: game.personInTheGap(content.dilemmaId),
        private: privateIds.has(content.dilemmaId),
      };
    });

    return {
      gameId: game.id,
      gameVersion: game.version,
      roomVersion: room.version,
      playerId,
      code: room.code,
      ambience: game.settings.ambience,
      requestsToComeBack: requestsToComeBackFor(room, playerId),
      round: {
        position: round.position,
        phase: round.phase,
        endsAt: round.endsAt,
        revealedBy: round.revealedBy,
        revealedEarlyBy: round.revealedEarlyBy,
        movedOnBy: round.movedOnBy,
      },
      stage: game.stage,
      readyToMoveOn: game.playersReadyToMoveOn,
      ranking: shared.ranking,
      results: resultsFor(game, playerId, shared.results),
      inGame,
      hostId: room.host.id,
      answeredCount: game.answeredCount,
      reveal:
        round.phase === 'reveal' && inGame
          ? await this.#revealFor(game, playerId, identity, round.position)
          : null,
      dilemmas,
      playersToPredict: inGame
        ? game.playersToPredictBy(playerId, game.dilemmas[round.position]!.dilemmaId)
        : [],
      players,
      answers,
      reports: inGame ? game.reportsOf(playerId) : [],
      didNotVote: inGame ? game.didNotVoteOf(playerId) : [],
      history:
        game.stage.kind === 'results' || game.stage.kind === 'ended'
          ? historyEntryOf(game, room, shared.contents, shared.ranking, playerId)
          : null,
      gameForTomorrow:
        game.stage.kind === 'ended'
          ? gameForTomorrowOf(room, playerId, identity, shared.sentForTomorrow)
          : null,
    };
  }

  async #revealFor(
    game: Game,
    playerId: string,
    identity: string,
    position: number,
  ): Promise<GetGameStateOutput['reveal']> {
    const reveal = game.revealOf(position);
    const answer = game.answersOf(playerId).find(({ dilemmaId }) => dilemmaId === reveal.dilemmaId);
    const scored = game.pointsOf(playerId).find(({ dilemmaId }) => dilemmaId === reveal.dilemmaId);
    return {
      ...reveal,
      yourDistributionPrediction: reveal.tooFewVotes
        ? null
        : (answer?.distributionPrediction ?? null),
      yourPoints: scored?.points ?? null,
      createdByYou: reveal.private && game.dilemmas[position]?.chosenBy === playerId,
      yourReactions: game.reactionOf(playerId, position),
      youLiked: await this.#likes.hasLiked(
        identity,
        reveal.dilemmaId,
        game.dilemmas[position]!.version,
      ),
    };
  }
}

/** Who the game for tomorrow is for if the player sends it, and the one already sent, if any. */
function gameForTomorrowOf(
  room: Room,
  playerId: string,
  identity: string,
  sent: SentGame | undefined,
): GameForTomorrow {
  const group = sent?.members ?? room.groupForTomorrow(playerId);
  const sender = sent?.members.find(({ id }) => id === sent.senderId);
  return {
    members: group.map(({ nickname, avatar }) => ({
      nickname,
      avatar: { face: avatar.face, hair: avatar.hair, color: avatar.color },
    })),
    missingMembers: sent ? 0 : Math.max(0, room.minimumPlayers - group.length),
    adultsOnly: (sent?.settings.play ?? room.settings).adultsOnly,
    sent:
      sent && sender
        ? {
            sentGameId: sent.id,
            senderNickname: sender.nickname,
            sentByYou: sender.identity === identity,
            inGame: (sent.memberOf(identity) ?? sent.memberKeptFor(identity)) !== null,
            deadlineAt: sent.deadlineAt,
          }
        : null,
  };
}

/** The results the player sees once the rounds are over, from those of the game; null while they go on. */
function resultsFor(
  game: Game,
  playerId: string,
  results: ReturnType<Game['results']> | null,
): GetGameStateOutput['results'] {
  if (game.stage.kind === 'rounds' || game.stage.kind === 'stopped') return null;
  return {
    titles: results?.titles ?? [],
    knownBestBy: results?.knownBestBy.get(playerId) ?? null,
    mostDivisiveDilemma: groupDilemmaOf(game, game.mostDivisiveDilemma()),
    mostUnanimousDilemma: groupDilemmaOf(game, game.mostUnanimousDilemma()),
  };
}

/** A dilemma of a screen of the group, with how many chose each option, in the order of the catalog. */
export interface GroupDilemma {
  readonly dilemmaId: string;
  readonly distribution: readonly { readonly optionId: string; readonly count: number }[];
}

function groupDilemmaOf(game: Game, dilemmaId: string | null): GroupDilemma | null {
  const position = game.dilemmas.findIndex((dilemma) => dilemma.dilemmaId === dilemmaId);
  const distribution = position === -1 ? null : game.revealOf(position).distribution;
  return dilemmaId !== null && distribution !== null ? { dilemmaId, distribution } : null;
}
