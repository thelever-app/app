import { AVATAR_FACES, AVATAR_HAIRS, PLAYER_COLORS } from '@thelever-app/avatar';
import { InMemoryUsage } from '@thelever-app/game/in-memory';
import {
  Dilemma,
  FindCandidatesUseCase,
  LikeableFromCatalogUseCase,
  GetDilemmasUseCase,
  SearchDilemmasUseCase as SearchCatalogUseCase,
} from '@thelever-app/dilemmas';
import {
  InMemoryDilemmaRepository,
  SequentialIdGenerator as SequentialDilemmaIdGenerator,
} from '@thelever-app/dilemmas/in-memory';
import { loadSeedDilemmas } from '@thelever-app/dilemmas/seed';
import {
  AnswerDilemmaUseCase,
  ChangeProfileUseCase,
  ChangeRoomSettingsUseCase,
  ChangeRoundsUseCase,
  ChooseRoundDilemmaUseCase,
  ClearRoundDilemmaUseCase,
  ConnectionChangedEvent,
  ConnectPlayerUseCase,
  CreateRoomUseCase,
  ExpelPlayerUseCase,
  GetGameStateUseCase,
  GoOnTomorrowUseCase,
  GameForTomorrowSentEvent,
  GetRoomStateUseCase,
  HostChangedEvent,
  JoinRoomUseCase,
  LeaveRoomUseCase,
  LikeDilemmaUseCase,
  UnlikeDilemmaUseCase,
  ReactUseCase,
  StartRematchUseCase,
  RestartGameUseCase,
  LobbyChangedEvent,
  MoveOnUseCase,
  GetReadyToMoveOnUseCase,
  PlayerJoinedLateEvent,
  PlayerLeftEvent,
  ReportDilemmaUseCase,
  ReportNicknameUseCase,
  RevealEarlyUseCase,
  RunOutRoundUseCase,
  SkipDilemmaUseCase,
  type Clock,
  ProgressUpdatedEvent,
  ReactionsChangedEvent,
  ReadyToMoveOnChangedEvent,
  DilemmaLikedEvent,
  DilemmaUnlikedEvent,
  AnsweredCountChangedEvent,
  DilemmaRevealedEvent,
  RoundStartedEvent,
  GameStageChangedEvent,
  SearchDilemmasUseCase,
  StartGameUseCase,
  type DomainEvent,
  type ExplorationSlots,
  type PlayerNotifier,
  type Randomness,
  type RoomSettingsChanges,
  type RoundChange,
} from '@thelever-app/game';
import { PublishedDilemmasCatalog } from '@thelever-app/integrations/game';
import {
  InMemoryDilemmaLikes,
  InMemoryDilemmaReports,
  InMemoryNicknameReports,
  InMemoryGameRepository,
  InMemoryRoomRepository,
  InMemorySentGameRepository,
  InMemorySealProvider,
  SequentialIdGenerator,
} from '@thelever-app/game/in-memory';
import {
  type CategoryDto,
  type ChangeRoundsDto,
  type ChangeSettingsDto,
  ClientMessageDto,
  GoOnTomorrowResponseDto,
  ServerMessageDto,
  SearchDilemmasResponseDto,
} from '@thelever-app/protocol';
import type {
  RoomConnection,
  RoomConnectionStatus,
  RoomConnectionStatusListener,
  ServerMessageListener,
} from './room-connection.ts';

export interface SimulatedRoomOptions {
  /** The nickname of the player using the screen, who hosts the room. */
  readonly nickname: string;
  /** The language of the device: the room starts with it, and the dilemmas are written in it. */
  readonly language: string;
  /** Fake players: each one joins after `joinAfterMs` and answers each round `answerAfterMs` after it starts. */
  readonly others: readonly {
    readonly nickname: string;
    readonly joinAfterMs: number;
    readonly answerAfterMs: number;
  }[];
  /** The dilemmas of the catalog, all of one category; the seed ones if absent. */
  readonly dilemmas?: readonly { readonly text: string; readonly options: readonly string[] }[];
}

/** The dilemmas given to the simulation are all of one category. */
const CLASSIFICATION = {
  category: 'life-and-death',
  tags: [],
  minimumAge: 16,
  type: 'standard',
  compromising: false,
  scale: 'everyday',
  fixedOrder: false,
} as const;

/** The same as the room server, so a game of the simulation is composed like a real one. */
const EXPLORATION_SLOTS: ExplorationSlots = [
  { fromRandomRounds: 6, slots: 2 },
  { fromRandomRounds: 11, slots: 3 },
];

/** The same as the room server: how many candidates each round draws from. */
const CANDIDATES_PER_ROUND = 3;

/** The events that reach the screen as the state it may see after them, as the room server sends them. */
const SENT_AS_STATE = [
  LobbyChangedEvent,
  DilemmaRevealedEvent,
  RoundStartedEvent,
  GameStageChangedEvent,
  HostChangedEvent,
  PlayerLeftEvent,
  PlayerJoinedLateEvent,
  ReactionsChangedEvent,
  ReadyToMoveOnChangedEvent,
  DilemmaLikedEvent,
  DilemmaUnlikedEvent,
  GameForTomorrowSentEvent,
] as const;

/** Who uses the screen in the simulation. */
const SELF_IDENTITY = 'simulated-0';

/** Hands every event the use cases deliver to a callback, as a socket would push it. */
class CallbackPlayerNotifier implements PlayerNotifier {
  readonly #onEvent: (playerId: string, event: DomainEvent) => void;

  constructor(onEvent: (playerId: string, event: DomainEvent) => void) {
    this.#onEvent = onEvent;
  }

  async notify(playerIds: readonly string[], event: DomainEvent): Promise<void> {
    for (const playerId of playerIds) this.#onEvent(playerId, event);
  }
}

/** Good enough for a room that only runs on a developer's screen. */
const MATH_RANDOMNESS: Randomness = {
  integer: (maxExclusive) => Math.floor(Math.random() * maxExclusive),
};

/** The clock of the browser, as the room server reads its own. */
const BROWSER_CLOCK: Clock = { now: () => new Date() };

/**
 * The host wears the first avatar and each fake player another face, hair and colour, so all of
 * them look apart: the steps through the lists share no factor with their lengths.
 */
function avatarNumber(index: number): {
  readonly face: string;
  readonly hair: string;
  readonly color: string;
} {
  return {
    face: AVATAR_FACES[(index * 7) % AVATAR_FACES.length]!,
    hair: AVATAR_HAIRS[(index * 11) % AVATAR_HAIRS.length]!,
    color: PLAYER_COLORS[index % PLAYER_COLORS.length]!,
  };
}

/** The parts of the settings a message changes: those it carries, none left undefined. */
function onlyGiven(changes: ChangeSettingsDto['changes']): RoomSettingsChanges {
  return Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  ) as RoomSettingsChanges;
}

/** The rounds a message sets, a new one without an id, as the room server reads them. */
function roundChanges(rounds: ChangeRoundsDto['rounds']): RoundChange[] {
  return rounds.map(({ id, ...round }): RoundChange =>
    id === undefined ? round : { id, ...round },
  );
}

/**
 * A room that runs in the browser: the use cases of `@thelever-app/game` and `@thelever-app/dilemmas`
 * with in-memory adapters, and fake players that join the lobby and answer each round on a timer.
 * The player using the screen hosts it and is the only one who moves on from each reveal. It speaks the same messages as the room server, so the screen cannot
 * tell them apart. Never for production.
 */
export class SimulatedRoomConnection implements RoomConnection {
  readonly #listeners = new Set<ServerMessageListener>();
  readonly #timers: ReturnType<typeof setTimeout>[] = [];
  readonly #options: SimulatedRoomOptions;
  readonly #repositories = {
    rooms: new InMemoryRoomRepository(),
    games: new InMemoryGameRepository(),
    sentGames: new InMemorySentGameRepository(),
    dilemmas: new InMemoryDilemmaRepository(),
  };
  readonly #idGenerator = new SequentialIdGenerator();
  readonly #notifier = new CallbackPlayerNotifier((to, event) => this.#onEvent(to, event));
  readonly #catalog = new PublishedDilemmasCatalog(
    new GetDilemmasUseCase(this.#repositories.dilemmas),
    new SearchCatalogUseCase(this.#repositories.dilemmas),
    new FindCandidatesUseCase(this.#repositories.dilemmas),
    new LikeableFromCatalogUseCase(this.#repositories.dilemmas),
  );
  readonly #useCases;
  #roomId = '';
  #playerId = '';
  /** What the room sends goes out in the order it happened, as the room server sends it. */
  #outbox: Promise<void> = Promise.resolve();
  /** The fake players in the room, with their pace, to answer each round. */
  readonly #fakePlayers: { readonly playerId: string; readonly answerAfterMs: number }[] = [];

  private constructor(options: SimulatedRoomOptions) {
    this.#options = options;
    const { rooms, games, sentGames } = this.#repositories;
    const catalog = this.#catalog;
    const notifier = this.#notifier;
    const idGenerator = this.#idGenerator;
    const clock = BROWSER_CLOCK;
    const sealProvider = new InMemorySealProvider();
    const likes = new InMemoryDilemmaLikes();
    this.#useCases = {
      createRoom: new CreateRoomUseCase(
        rooms,
        catalog,
        idGenerator,
        MATH_RANDOMNESS,
        clock,
        sealProvider,
        new InMemoryUsage(),
      ),
      joinRoom: new JoinRoomUseCase(
        {
          sealProvider,
          roomRepository: rooms,
          gameRepository: games,
          notifier,
          idGenerator,
          randomness: MATH_RANDOMNESS,
          clock,
        },
        new InMemoryUsage(),
      ),
      connectPlayer: new ConnectPlayerUseCase(rooms, notifier, idGenerator, clock),
      getRoomState: new GetRoomStateUseCase(rooms, catalog),
      getGameState: new GetGameStateUseCase(rooms, games, catalog, likes, sentGames),
      goOnTomorrow: new GoOnTomorrowUseCase(
        {
          roomRepository: rooms,
          gameRepository: games,
          sentGameRepository: sentGames,
          dilemmaCatalog: catalog,
          notifier,
          idGenerator,
          linkIdGenerator: idGenerator,
          randomness: MATH_RANDOMNESS,
          clock,
          usage: new InMemoryUsage(),
        },
        EXPLORATION_SLOTS,
        CANDIDATES_PER_ROUND,
      ),
      searchDilemmas: new SearchDilemmasUseCase(rooms, catalog),
      changeProfile: new ChangeProfileUseCase(rooms, notifier),
      changeSettings: new ChangeRoomSettingsUseCase(rooms, notifier),
      changeRounds: new ChangeRoundsUseCase(rooms, notifier),
      chooseRoundDilemma: new ChooseRoundDilemmaUseCase(rooms, catalog, notifier),
      clearRoundDilemma: new ClearRoundDilemmaUseCase(rooms, notifier),
      expelPlayer: new ExpelPlayerUseCase(rooms, notifier),
      startGame: new StartGameUseCase(
        {
          roomRepository: rooms,
          gameRepository: games,
          dilemmaCatalog: catalog,
          notifier,
          idGenerator,
          randomness: MATH_RANDOMNESS,
          clock,
        },
        EXPLORATION_SLOTS,
        CANDIDATES_PER_ROUND,
        new InMemoryUsage(),
      ),
      answerDilemma: new AnswerDilemmaUseCase({
        roomRepository: rooms,
        gameRepository: games,
        notifier,
        sealProvider,
        dilemmaCatalog: catalog,
        clock,
      }),
      revealEarly: new RevealEarlyUseCase(rooms, games, notifier, clock),
      moveOn: new MoveOnUseCase(
        rooms,
        games,
        notifier,
        clock,
        new InMemoryUsage(),
        MATH_RANDOMNESS,
      ),
      getReadyToMoveOn: new GetReadyToMoveOnUseCase(
        rooms,
        games,
        notifier,
        clock,
        new InMemoryUsage(),
        MATH_RANDOMNESS,
      ),
      react: new ReactUseCase({
        roomRepository: rooms,
        gameRepository: games,
        sealProvider,
        notifier,
      }),
      likeDilemma: new LikeDilemmaUseCase({
        roomRepository: rooms,
        gameRepository: games,
        likes,
        sealProvider,
        notifier,
        clock,
      }),
      unlikeDilemma: new UnlikeDilemmaUseCase({
        roomRepository: rooms,
        gameRepository: games,
        likes,
        notifier,
      }),
      startRematch: new StartRematchUseCase(rooms, games, notifier),
      restartGame: new RestartGameUseCase(rooms, games, notifier, clock),
      runOutRound: new RunOutRoundUseCase(rooms, games, notifier, clock),
      leaveRoom: new LeaveRoomUseCase(
        rooms,
        games,
        notifier,
        clock,
        new InMemoryUsage(),
        MATH_RANDOMNESS,
      ),
      skipDilemma: new SkipDilemmaUseCase({
        roomRepository: rooms,
        gameRepository: games,
        notifier,
        clock,
      }),
      reportDilemma: new ReportDilemmaUseCase({
        roomRepository: rooms,
        gameRepository: games,
        reports: new InMemoryDilemmaReports(),
        notifier,
        clock,
      }),
      reportNickname: new ReportNicknameUseCase({
        roomRepository: rooms,
        reports: new InMemoryNicknameReports(),
        clock,
      }),
    };
  }

  /** Composition root: stores the dilemmas, creates the room with the player as host and lets the others in. */
  static async open(options: SimulatedRoomOptions): Promise<SimulatedRoomConnection> {
    const connection = new SimulatedRoomConnection(options);
    await connection.#setUp();
    return connection;
  }

  send(message: ClientMessageDto): void {
    this.#run(ClientMessageDto.parse(message)).catch(console.error);
  }

  subscribe(listener: ServerMessageListener): () => void {
    this.#listeners.add(listener);
    // Like a server on connect: whoever subscribes gets the current state at once.
    this.#sendState(listener).catch(console.error);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  /** The simulated room runs in the browser: it is connected from the start and never drops. */
  subscribeStatus(listener: RoomConnectionStatusListener): () => void {
    listener('connected');
    return () => {};
  }

  getStatus(): RoomConnectionStatus {
    return 'connected';
  }

  close(): void {
    this.#timers.forEach(clearTimeout);
    this.#listeners.clear();
  }

  /** Sends the group the game to go on tomorrow; its link opens nothing, as there is no room server. */
  async goOnTomorrow(deadlineText: string): Promise<GoOnTomorrowResponseDto> {
    const { deadlineAt, ...sent } = await this.#useCases.goOnTomorrow.execute({
      roomId: this.#roomId,
      identity: SELF_IDENTITY,
      deadlineText,
    });
    return GoOnTomorrowResponseDto.parse({ ...sent, deadlineAt: deadlineAt.toISOString() });
  }

  /** A page of the dilemmas of the catalog that suit the room, as the room server answers the search. */
  async searchDilemmas(criteria: {
    readonly category?: CategoryDto;
    readonly q?: string;
    readonly after?: string;
    readonly mine?: boolean;
  }): Promise<SearchDilemmasResponseDto> {
    const page = await this.#useCases.searchDilemmas.execute({
      roomId: this.#roomId,
      identity: SELF_IDENTITY,
      ...(criteria.mine && { mine: true }),
      ...(criteria.category && { category: criteria.category }),
      ...(criteria.q && { text: criteria.q }),
      ...(criteria.after && { after: criteria.after }),
    });
    // As the room server answers: whether a dilemma is compromising stays in the server.
    return SearchDilemmasResponseDto.parse({
      dilemmas: page.dilemmas.map(
        ({ dilemmaId, text, minimumAge, compromising, category, tags, optionCount }) => ({
          dilemmaId,
          text,
          minimumAge,
          compromising,
          category,
          tags,
          optionCount,
        }),
      ),
      ...(page.next !== undefined && { next: page.next }),
    });
  }

  async #setUp(): Promise<void> {
    const { dilemmas: repository } = this.#repositories;
    if (this.#options.dilemmas) {
      const idGenerator = new SequentialDilemmaIdGenerator('dilemma');
      for (const { text, options } of this.#options.dilemmas) {
        const language = this.#options.language;
        await repository.save(
          Dilemma.create({ ...CLASSIFICATION, text, language, options }, idGenerator),
        );
      }
    } else {
      await loadSeedDilemmas(repository);
    }

    const { roomId, hostId } = await this.#useCases.createRoom.execute({
      ambience: 'classic',
      hostNickname: this.#options.nickname,
      hostIdentity: SELF_IDENTITY,
      hostAvatar: avatarNumber(0),
      dilemmaLanguage: this.#options.language,
    });
    this.#roomId = roomId;
    this.#playerId = hostId;
    await this.#useCases.connectPlayer.execute({ roomId, identity: SELF_IDENTITY });

    this.#options.others.forEach(({ nickname, joinAfterMs, answerAfterMs }, index) => {
      this.#after(joinAfterMs, async () => {
        const identity = `simulated-${index + 1}`;
        const { playerId } = await this.#useCases.joinRoom.execute({
          roomId,
          nickname,
          identity,
          avatar: avatarNumber(index + 1),
        });
        await this.#useCases.connectPlayer.execute({ roomId, identity });
        this.#fakePlayers.push({ playerId, answerAfterMs });
      });
    });
  }

  /** What the room server does with each message: who sends it comes from the connection, never from the message. */
  async #run(message: ClientMessageDto): Promise<void> {
    const { roomId, playerId } = { roomId: this.#roomId, playerId: this.#playerId };
    const useCases = this.#useCases;
    switch (message.type) {
      // The simulated room is open from the start: there is nothing to connect to.
      case 'connect':
        return;
      case 'answer-dilemma': {
        const { dilemmaId, vote, votePredictions, distributionPrediction, ready } = message;
        await useCases.answerDilemma.execute({
          roomId,
          playerId,
          dilemmaId,
          vote,
          language: this.#options.language,
          ...(votePredictions && { votePredictions }),
          ...(distributionPrediction && { distributionPrediction }),
          ...(ready !== undefined && { ready }),
        });
        // The use case only tells the others: the player learns their own answer from a fresh state.
        this.#enqueue(() => this.#sendState());
        return;
      }
      case 'report-dilemma': {
        const { dilemmaId, reason, comment, language } = message;
        await useCases.reportDilemma.execute({
          roomId,
          playerId,
          dilemmaId,
          reason,
          language,
          ...(comment !== undefined && { comment }),
        });
        this.#enqueue(() => this.#sendState());
        return;
      }
      case 'report-nickname': {
        // Nobody else in the room learns about it: nothing to send.
        const { playerId: reportedPlayerId, reason, comment } = message;
        await useCases.reportNickname.execute({
          roomId,
          playerId,
          reportedPlayerId,
          reason,
          ...(comment !== undefined && { comment }),
        });
        return;
      }
      case 'skip-dilemma':
        await useCases.skipDilemma.execute({ roomId, playerId, dilemmaId: message.dilemmaId });
        this.#enqueue(() => this.#sendState());
        return;
      case 'reveal-early':
        await useCases.revealEarly.execute({ roomId, playerId });
        return;
      case 'move-on':
        await useCases.moveOn.execute({ roomId, playerId, fromPosition: message.fromPosition });
        await this.#playRound();
        return;
      case 'ready-to-move-on': {
        // The others of the simulation are ready as soon as the player is.
        const { fromPosition } = message;
        await useCases.getReadyToMoveOn.execute({ roomId, playerId, fromPosition });
        for (const fake of this.#fakePlayers) {
          await useCases.getReadyToMoveOn.execute({
            roomId,
            playerId: fake.playerId,
            fromPosition,
          });
        }
        await this.#playRound();
        return;
      }
      case 'leave-room':
        await useCases.leaveRoom.execute({ roomId, playerId });
        this.close();
        return;
      case 'react':
        await useCases.react.execute({
          roomId,
          playerId,
          position: message.position,
          target: message.target,
          emoji: message.emoji,
        });
        return;
      case 'like-dilemma':
        await useCases.likeDilemma.execute({ roomId, playerId, position: message.position });
        return;
      case 'unlike-dilemma':
        await useCases.unlikeDilemma.execute({ roomId, playerId, position: message.position });
        return;
      case 'start-rematch':
        await useCases.startRematch.execute({ roomId, playerId });
        return;
      case 'restart-game':
        await useCases.restartGame.execute({ roomId, playerId });
        return;
      case 'change-profile':
        await useCases.changeProfile.execute({
          roomId,
          playerId,
          nickname: message.nickname,
          face: message.face,
          hair: message.hair,
          color: message.color,
        });
        return;
      case 'change-settings':
        await useCases.changeSettings.execute({
          roomId,
          playerId,
          changes: onlyGiven(message.changes),
        });
        return;
      case 'change-rounds':
        await useCases.changeRounds.execute({
          roomId,
          playerId,
          rounds: roundChanges(message.rounds),
        });
        return;
      case 'choose-round-dilemma':
        await useCases.chooseRoundDilemma.execute({
          roomId,
          playerId,
          roundId: message.roundId,
          dilemmaId: message.dilemmaId,
        });
        return;
      case 'clear-round-dilemma':
        await useCases.clearRoundDilemma.execute({ roomId, playerId, roundId: message.roundId });
        return;
      case 'expel-player':
        await useCases.expelPlayer.execute({
          roomId,
          playerId,
          expelledPlayerId: message.playerId,
        });
        return;
      case 'start-game':
        await useCases.startGame.execute({ roomId, playerId });
        await this.#playRound();
    }
  }

  /**
   * The round that just started: each fake player answers it when their time comes, each one with a
   * different option so votes vary, the person in the gap with no vote, and with every prediction a
   * nominal room asks for; and, as the timer of the room server, the room runs it out when its time
   * ends.
   */
  async #playRound(): Promise<void> {
    const { game } = await this.#gameOf(this.#playerId);
    if (game?.round.phase !== 'decision') return;
    const { position, endsAt } = game.round;
    this.#fakePlayers.forEach(({ playerId, answerAfterMs }, index) => {
      this.#after(answerAfterMs, async () => {
        const { game: seen } = await this.#gameOf(playerId);
        if (seen?.round.position !== position || seen.round.phase !== 'decision') return;
        const dilemma = seen.dilemmas[position]!;
        const vote = dilemma.options[index % dilemma.options.length]!.optionId;
        await this.#useCases.answerDilemma.execute({
          roomId: this.#roomId,
          playerId,
          dilemmaId: dilemma.dilemmaId,
          language: this.#options.language,
          // The person in the gap does not vote: they only predict.
          vote: dilemma.personInTheGap === playerId ? null : vote,
          votePredictions: seen.playersToPredict.map((predicted) => ({
            playerId: predicted,
            vote,
          })),
          // In an anonymous room, the even split the room starts it at, and done.
          ready: true,
        });
      });
    });
    const left = endsAt.getTime() - BROWSER_CLOCK.now().getTime();
    this.#after(Math.max(0, left), () =>
      this.#useCases.runOutRound.execute({ roomId: this.#roomId }),
    );
  }

  /** The game a player plays now, if any. */
  async #gameOf(playerId: string) {
    const room = await this.#useCases.getRoomState.execute({
      roomId: this.#roomId,
      playerId,
      language: this.#options.language,
    });
    if (!room.currentGameId) return { game: undefined };
    const game = await this.#useCases.getGameState.execute({
      gameId: room.currentGameId,
      playerId,
      language: this.#options.language,
    });
    return { game };
  }

  #after(ms: number, run: () => Promise<void>): void {
    this.#timers.push(
      setTimeout(() => {
        run().catch(console.error);
      }, ms),
    );
  }

  /** Sends the player what they may see now, the lobby or the game, to one listener or to all of them. */
  async #sendState(listener?: ServerMessageListener): Promise<void> {
    const { game } = await this.#gameOf(this.#playerId);
    if (game) {
      const message = {
        type: 'game-state',
        ...game,
        round: { ...game.round, endsAt: game.round.endsAt.toISOString() },
        history: game.history && {
          ...game.history,
          playedAt: game.history.playedAt.toISOString(),
        },
        gameForTomorrow: game.gameForTomorrow && {
          ...game.gameForTomorrow,
          sent: game.gameForTomorrow.sent && {
            ...game.gameForTomorrow.sent,
            deadlineAt: game.gameForTomorrow.sent.deadlineAt.toISOString(),
          },
        },
        serverTime: BROWSER_CLOCK.now().toISOString(),
      };
      this.#emit(ServerMessageDto.parse(message), listener);
      return;
    }
    const room = await this.#useCases.getRoomState.execute({
      roomId: this.#roomId,
      playerId: this.#playerId,
      language: this.#options.language,
    });
    this.#emit(ServerMessageDto.parse({ type: 'room-state', ...room }), listener);
  }

  #onEvent(playerId: string, event: DomainEvent): void {
    if (playerId !== this.#playerId) return;
    if (SENT_AS_STATE.some((type) => event instanceof type)) {
      this.#enqueue(() => this.#sendState());
    } else if (event instanceof ProgressUpdatedEvent) {
      const message = ServerMessageDto.parse({
        type: 'player-answered',
        gameVersion: event.gameVersion,
        playerId: event.playerId,
      });
      this.#enqueue(async () => this.#emit(message));
    } else if (event instanceof AnsweredCountChangedEvent) {
      const message = ServerMessageDto.parse({
        type: 'answered-count',
        gameVersion: event.gameVersion,
        answeredCount: event.answeredCount,
      });
      this.#enqueue(async () => this.#emit(message));
    } else if (event instanceof ConnectionChangedEvent) {
      const message = ServerMessageDto.parse({
        type: 'connection-changed',
        roomVersion: event.roomVersion,
        playerId: event.playerId,
        connected: event.connected,
      });
      this.#enqueue(async () => this.#emit(message));
    }
  }

  /** After whatever the room is still sending, so nothing overtakes what happened before it. */
  #enqueue(send: () => Promise<void>): void {
    this.#outbox = this.#outbox.then(send).catch(console.error);
  }

  #emit(message: ServerMessageDto, only?: ServerMessageListener): void {
    for (const listener of only ? [only] : this.#listeners) listener(message);
  }
}
