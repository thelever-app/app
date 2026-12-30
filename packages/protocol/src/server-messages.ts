import { z } from 'zod';
import {
  AvatarDto,
  CategoryDto,
  ClientMessageTypeDto,
  MAXIMUM_ROUNDS,
  RoomSettingsDto,
  RoundCategoriesDto,
  RoundContentDto,
  AmbienceOrCustomDto,
  DistributionPredictionDto,
  EmojiDto,
  RoundIdDto,
} from './client-messages.ts';
import { HistoryEntryDto } from './http/history.ts';

/**
 * The titles of a game: those of a nominal room, in the order they are shown, El Mentalista the
 * last; and those of an anonymous room, Ojo de halcón and El Rayo, with El Mentalista too.
 */
export const TitleDto = z.enum([
  'almas-gemelas',
  'verso-suelto',
  'la-voz-del-grupo',
  'iman-de-reacciones',
  'enigma',
  'libro-abierto',
  'el-mentalista',
  'ojo-de-halcon',
  'el-rayo',
]);

/**
 * Who holds a title, or comes right after: one player, or the pair of Almas gemelas, with the fact
 * that earned it: how many of how many, or the points of El Mentalista. Ojo de halcón names the
 * dilemma of its points; El Rayo counts milliseconds on average.
 */
export const TitleHolderDto = z.strictObject({
  playerIds: z.array(z.string().min(1)).min(1).max(2),
  count: z.number().int().nonnegative(),
  of: z.number().int().nonnegative().nullable(),
  dilemmaId: z.string().min(1).optional(),
});

/** A dilemma of the card or a screen of the group, with how many chose each option, in the order of the catalog. */
export const GroupDilemmaDto = z.strictObject({
  dilemmaId: z.string().min(1),
  distribution: z.array(
    z.strictObject({ optionId: z.string().min(1), count: z.number().int().nonnegative() }),
  ),
});

/** Goes up with every change of the game. The client drops anything older than what it holds (ADR 0003). */
const GameVersionDto = z.number().int().nonnegative();

/** Goes up with every change of the room: who is connected and, in the lobby, everything it shows. Ordered apart from the game version. */
const RoomVersionDto = z.number().int().nonnegative();

/** Only for the host: who was expelled and asks to come back, in the order they asked, as the player they were. */
const RequestsToComeBackDto = z.array(
  z.strictObject({
    playerId: z.string().min(1),
    nickname: z.string().min(1),
    avatar: AvatarDto,
  }),
);

/**
 * What the screen needs to draw the game: the round in progress and, once revealed, what its reveal
 * shows; who is playing and who answered the dilemma of the round (in an anonymous room, only how
 * many); and the answers of the player who receives it. Never the answers of anybody else before a
 * reveal, nor how long anyone took to answer.
 */
export const GameStateDto = z.strictObject({
  type: z.literal('game-state'),
  gameId: z.string().min(1),
  /** The version of the game this state was computed from. */
  gameVersion: GameVersionDto,
  /** The version of the connections of the room this state was computed from. */
  roomVersion: RoomVersionDto,
  /** The player who receives the message. */
  playerId: z.string().min(1),
  /** The code of the room, so the players can invite others during the game. */
  code: z.string().length(5),
  /** The ambience whose configuration the room had when the game started, or custom. */
  ambience: AmbienceOrCustomDto,
  requestsToComeBack: RequestsToComeBackDto,
  /** The round in progress: one dilemma, played by everyone at the same time. */
  round: z.strictObject({
    /** The position of its dilemma in the game, from 0. */
    position: z.number().int().nonnegative(),
    phase: z.enum(['decision', 'reveal']),
    /** When its time per dilemma runs out, by the clock of the server. */
    endsAt: z.iso.datetime(),
    /** What revealed the dilemma; null in its decision phase. */
    revealedBy: z.enum(['everyone', 'time', 'early']).nullable(),
    /** The player who revealed the dilemma early; null otherwise. */
    revealedEarlyBy: z.string().min(1).nullable(),
    /**
     * The player who moved everyone on to this round from the reveal of the previous one; null for
     * the first, and when everyone was ready to move on.
     */
    movedOnBy: z.string().min(1).nullable(),
  }),
  /**
   * The rounds, one after another; then the game results, screen by screen; then the end of the
   * game. The player who moved everyone to the results or to the end; null in the rounds, and when
   * everyone was ready to move on.
   */
  stage: z.strictObject({
    kind: z.enum(['rounds', 'results', 'ended']),
    movedOnBy: z.string().min(1).nullable(),
    /**
     * In the results, the step everyone is on: 0 for the screens before the ranking, which each
     * player goes through on their own, and the last for the ranking; null otherwise.
     */
    step: z.number().int().nonnegative().nullable(),
  }),
  /** Who is ready to move on from the reveal or the screen of the results everyone is on. */
  readyToMoveOn: z.array(z.string().min(1)),
  /**
   * Once the rounds are over, the ranking of every player still in the game, the most points
   * first, sharing a position on a tie: in an anonymous room, who reads the group best; in a
   * nominal one, without who joined late. Null while the rounds go on.
   */
  ranking: z
    .array(
      z.strictObject({
        playerId: z.string().min(1),
        points: z.number().int().nonnegative(),
        position: z.number().int().positive(),
        mentalist: z.boolean(),
      }),
    )
    .nullable(),
  /**
   * Once the rounds are over: the titles won, in their order; in a nominal room, who knows the
   * player who receives it best, which only they get; for the card and the screens of the group,
   * the dilemma that divided it the most and, if another, the one that united it the most. Null
   * while the rounds go on.
   */
  results: z
    .strictObject({
      titles: z.array(
        z.strictObject({
          title: TitleDto,
          winners: z.array(TitleHolderDto).min(1),
          runnersUp: z.array(TitleHolderDto),
        }),
      ),
      knownBestBy: z
        .strictObject({
          playerIds: z.array(z.string().min(1)),
          points: z.number().int().nonnegative(),
        })
        .nullable(),
      mostDivisiveDilemma: GroupDilemmaDto.nullable(),
      mostUnanimousDilemma: GroupDilemmaDto.nullable(),
    })
    .nullable(),
  /**
   * Once the rounds are over, the game as the history of the player who receives it keeps it; null
   * while the rounds go on, and for who did not play it.
   */
  history: HistoryEntryDto.nullable(),
  /**
   * Once the game has ended, the game to go on tomorrow: who it is for if the player who receives
   * it sends it, them first, how many players it lacks to be sent, and the one already sent, if
   * any. Null until then.
   */
  gameForTomorrow: z
    .strictObject({
      members: z.array(z.strictObject({ nickname: z.string().min(1), avatar: AvatarDto })),
      missingMembers: z.number().int().nonnegative(),
      adultsOnly: z.boolean(),
      sent: z
        .strictObject({
          sentGameId: z.string().min(1),
          senderNickname: z.string().min(1),
          sentByYou: z.boolean(),
          /** Whether the player who receives it is one of its members. */
          inGame: z.boolean(),
          deadlineAt: z.iso.datetime(),
        })
        .nullable(),
    })
    .nullable(),
  /** Whether the player who receives it plays the game: who joined the room once it had ended does not. */
  inGame: z.boolean(),
  /** Who may reveal the dilemma of the round early now. */
  hostId: z.string().min(1),
  /** The time of the server when it sent this state, so the screen can correct its own clock. */
  serverTime: z.iso.datetime(),
  /** How many have answered the dilemma of the round; all an anonymous room tells about it. */
  answeredCount: z.number().int().nonnegative(),
  /** What the reveal of the dilemma of the round shows, once revealed; null in its decision phase. */
  reveal: z
    .strictObject({
      position: z.number().int().nonnegative(),
      dilemmaId: z.string().min(1),
      /** How many chose each option, in the order of the catalog; null when too few voted to show it. */
      distribution: z
        .array(
          z.strictObject({ optionId: z.string().min(1), count: z.number().int().nonnegative() }),
        )
        .nullable(),
      tooFewVotes: z.boolean(),
      /** How many voted it, also in an anonymous room. */
      voteCount: z.number().int().nonnegative(),
      /** How many did not vote it, without who joined the game once it was revealed. */
      didNotVoteCount: z.number().int().nonnegative(),
      /** What each player voted, null for who did not vote; empty in an anonymous room. */
      votes: z.array(
        z.strictObject({ playerId: z.string().min(1), vote: z.string().min(1).nullable() }),
      ),
      votePredictions: z.array(
        z.strictObject({
          playerId: z.string().min(1),
          aboutId: z.string().min(1),
          vote: z.string().min(1),
          right: z.boolean(),
        }),
      ),
      personInTheGap: z.string().min(1).nullable(),
      /**
       * In a nominal room, how many of the votes they predict the person in the gap got right; null
       * without the gap and in an anonymous room.
       */
      personInTheGapHits: z
        .strictObject({ right: z.number().int().nonnegative(), of: z.number().int().nonnegative() })
        .nullable(),
      /** Who put it in its round in the lobby, its creator if it is private; only in a nominal room. */
      chosenBy: z.string().min(1).nullable(),
      /** Whether it is the private dilemma of a player of the room. */
      private: z.boolean(),
      /** Whether it is a private dilemma of the player who receives it, who alone shares it. */
      createdByYou: z.boolean(),
      /** The distribution prediction of the player who receives it; null without one or with too few votes. */
      yourDistributionPrediction: DistributionPredictionDto.nullable(),
      /** What the predictions of the player who receives it scored in this dilemma; null for nothing scored. */
      yourPoints: z.number().int().nonnegative().nullable(),
      /**
       * Each emoji the dilemma got, the most first, and who reacted with it; in an anonymous room,
       * only how many.
       */
      dilemmaReactions: z.array(
        z.strictObject({
          emoji: EmojiDto,
          count: z.number().int().positive(),
          playerIds: z.array(z.string().min(1)),
        }),
      ),
      /** In a nominal room, each reaction to a vote; empty in an anonymous one. */
      voteReactions: z.array(
        z.strictObject({
          playerId: z.string().min(1),
          aboutId: z.string().min(1),
          emoji: EmojiDto,
        }),
      ),
      /** The reactions of the player who receives it. */
      yourReactions: z.strictObject({
        dilemma: EmojiDto.nullable(),
        votes: z.array(z.strictObject({ aboutId: z.string().min(1), emoji: EmojiDto })),
      }),
      /** Whether the player who receives it has ever liked this dilemma. */
      youLiked: z.boolean(),
    })
    .nullable(),
  /** In the order every player gets them, in the language of the player. */
  dilemmas: z
    .array(
      z.strictObject({
        dilemmaId: z.string().min(1),
        /** With GAP_MARKER where the nickname of the person in the gap goes. */
        text: z.string().min(1),
        /** In the order this player sees them. A vote is the optionId of one of them. */
        options: z
          .array(z.strictObject({ optionId: z.string().min(1), text: z.string().min(1) }))
          .min(1),
        /** Shown with its icon on the dilemma. */
        category: CategoryDto,
        /** Who takes the gap "someone in the group", the same for everyone; null without it. */
        personInTheGap: z.string().min(1).nullable(),
        /** Whether it is the private dilemma of a player, which plays only in a room. */
        private: z.boolean(),
      }),
    )
    .min(1),
  /**
   * The players whose vote this player predicts in the dilemma of the round: every other one who
   * started the game but the person in the gap, who predicts them all; none in an anonymous room
   * nor for a player who joined late.
   */
  playersToPredict: z.array(z.string().min(1)),
  players: z
    .array(
      z.strictObject({
        playerId: z.string().min(1),
        nickname: z.string().min(1),
        avatar: AvatarDto,
        /** Whether they answered the dilemma of the round; null in an anonymous room, which never tells who. */
        answered: z.boolean().nullable(),
        /** False while the player has no open connection: the others see them as disconnected. */
        connected: z.boolean(),
        /** Left the game on purpose: nobody waits for them. */
        left: z.boolean(),
      }),
    )
    .min(1),
  /** Only the answers of the player who receives the message, complete or not yet. */
  answers: z.array(
    z.strictObject({
      dilemmaId: z.string().min(1),
      /** Null for the dilemma the player is the person in the gap of. */
      vote: z.string().min(1).nullable(),
      votePredictions: z.array(
        z.strictObject({ playerId: z.string().min(1), vote: z.string().min(1) }),
      ),
      /** In an anonymous room, the distribution prediction so far; null in a nominal one. */
      distributionPrediction: DistributionPredictionDto.nullable(),
      /** In an anonymous room, whether the player pressed Ready. */
      ready: z.boolean(),
    }),
  ),
  /** The dilemmas the player who receives the message reported; as offensive, they may skip it. */
  reports: z.array(z.strictObject({ dilemmaId: z.string().min(1), offensive: z.boolean() })),
  /** The dilemmas the player who receives the message is recorded as "did not vote" for. */
  didNotVote: z.array(
    z.strictObject({
      dilemmaId: z.string().min(1),
      /** Unanswered when it was revealed, skipped by reporting it, or revealed before the player joined. */
      reason: z.enum(['not-answered', 'reported', 'joined-late']),
    }),
  ),
});

/** The dilemma of a round, in the language of the room, for the player who put it. */
const LobbyDilemmaDto = z.strictObject({
  dilemmaId: z.string().min(1),
  text: z.string(),
  /** Whether it is about someone in the group, which needs more players than the game. */
  hasGap: z.boolean(),
});

/** A round of the lobby, in the order the game plays them. */
export const LobbyRoundDto = z.discriminatedUnion('origin', [
  z.strictObject({
    roundId: RoundIdDto,
    origin: z.literal('random'),
    categories: RoundCategoriesDto,
    content: RoundContentDto,
    /**
     * In the lobby of a rematch, whether its categories have nothing left the room has not played:
     * if the game starts like that, the round plays from every category.
     */
    withoutNewDilemmas: z.boolean(),
  }),
  z.strictObject({
    roundId: RoundIdDto,
    origin: z.enum(['specific', 'new']),
    /** Who put its dilemma: the player who receives the message, another player, or nobody yet. */
    putBy: z.enum(['you', 'another']).nullable(),
    /** Its dilemma, only for the player who put it. */
    dilemma: LobbyDilemmaDto.nullable(),
    /** Whether its dilemma is about someone in the group, which everyone is warned needs more players. */
    hasGap: z.boolean(),
  }),
]);

/**
 * What an ambience sets in a room, which choosing it in the settings fills in until the host saves
 * it: its variant, adults only, compromising dilemmas and its random rounds from every category.
 */
export const AmbienceSettingsDto = z.strictObject({
  variant: RoomSettingsDto.shape.variant,
  adultsOnly: z.boolean(),
  compromisingDilemmas: z.boolean(),
  rounds: z
    .array(
      z.strictObject({
        origin: z.literal('random'),
        categories: z.null(),
        content: RoundContentDto,
      }),
    )
    .min(1)
    .max(MAXIMUM_ROUNDS),
});

/**
 * What the screen needs to draw the lobby, as the player who receives it may see it: sent when
 * they connect while there is no game, and again after every change of the lobby.
 */
export const RoomStateDto = z.strictObject({
  type: z.literal('room-state'),
  roomId: z.string().min(1),
  /** The version of the room this state was computed from. */
  roomVersion: RoomVersionDto,
  code: z.string().length(5),
  /** The player who receives the message. */
  playerId: z.string().min(1),
  hostId: z.string().min(1),
  settings: RoomSettingsDto,
  /** The ambience whose configuration the room has, or custom. */
  ambience: AmbienceOrCustomDto,
  /**
   * For the host, whether someone in the room said they are under 18: nothing for adults can be
   * turned on. False for the others, so nobody can tell who it is.
   */
  hasPlayerUnderEighteen: z.boolean(),
  /** For the host, what each ambience sets in the room; null for the others. */
  ambiences: z
    .strictObject({
      classic: AmbienceSettingsDto,
      'classic-no-filter': AmbienceSettingsDto,
      spicy: AmbienceSettingsDto,
      'spicy-no-filter': AmbienceSettingsDto,
    })
    .nullable(),
  rounds: z.array(LobbyRoundDto).min(1).max(MAXIMUM_ROUNDS),
  /** The fewest players a game of the room starts with, by its variant: 2 nominal, 3 anonymous. */
  minimumPlayers: z.number().int().positive(),
  /** The fewest players a game of the room plays the dilemmas with the gap with: 3 nominal, 4 anonymous. */
  minimumPlayersForTheGap: z.number().int().positive(),
  /** In the order they entered. */
  players: z
    .array(
      z.strictObject({
        playerId: z.string().min(1),
        nickname: z.string().min(1),
        avatar: AvatarDto,
        connected: z.boolean(),
      }),
    )
    .min(1),
  /** Once the game starts, the player gets its state instead. */
  currentGameId: z.string().min(1).nullable(),
  requestsToComeBack: RequestsToComeBackDto,
});

/** The host expelled the player who receives it: they are no longer in the room. */
export const ExpelledDto = z.strictObject({ type: z.literal('expelled') });

/** In a nominal room, another player answered the dilemma of the round. It never carries what they answered. */
export const PlayerAnsweredDto = z.strictObject({
  type: z.literal('player-answered'),
  /** The version of the game after this answer. */
  gameVersion: GameVersionDto,
  playerId: z.string().min(1),
});

/** In an anonymous room, one more player answered the dilemma of the round. Never who. */
export const AnsweredCountDto = z.strictObject({
  type: z.literal('answered-count'),
  /** The version of the game after this answer. */
  gameVersion: GameVersionDto,
  answeredCount: z.number().int().nonnegative(),
});

/** Another player disconnected or reconnected. */
export const ConnectionChangedDto = z.strictObject({
  type: z.literal('connection-changed'),
  /** The version of the connections of the room after this change. */
  roomVersion: RoomVersionDto,
  playerId: z.string().min(1),
  connected: z.boolean(),
});

/**
 * Why the server rejected a message. Stable codes, taken from the domain errors;
 * the client turns them into text, the server never sends text for the screen.
 */
export const ErrorCodeDto = z.enum([
  'invalid-message',
  'adults-only-dilemma-for-a-minor',
  'dilemma-in-play',
  'publishing-only-for-adults',
  'dilemma-not-publishable',
  'translation-changes-the-dilemma',
  'dilemma-changed-meanwhile',
  'creator-blocked',
  'daily-limit',
  'review-unavailable',
  'unsupported-contract-version',
  'not-connected',
  'invalid-token',
  'invalid-app-check',
  'invalid-access-code',
  'account-required',
  'anonymous-required',
  'room-not-found',
  'room-code-not-found',
  'game-not-found',
  'player-not-in-room',
  'player-not-in-game',
  'not-host',
  'game-in-progress',
  'room-full',
  'player-expelled',
  'host-cannot-be-expelled',
  'nickname-and-avatar-taken',
  'not-enough-players',
  'round-not-found',
  'random-round',
  'round-of-another-player',
  'round-taken',
  'not-chooser',
  'dilemma-not-suitable',
  'invalid-avatar',
  'invalid-room-setting',
  'decision-phase-not-started',
  'dilemma-not-in-game',
  'dilemma-not-in-round',
  'dilemma-not-revealed',
  'player-left',
  'option-not-in-dilemma',
  'dilemma-not-found',
  'dilemma-not-likeable',
  'dilemma-only-for-adults',
  'invalid-page',
  'nickname-missing',
  'duplicate-dilemma',
  'dilemmas-missing',
  'game-not-in-progress',
  'decision-phase-over',
  'vote-missing',
  'predictions-not-allowed',
  'distribution-prediction-not-allowed',
  'invalid-distribution-prediction',
  'player-not-predictable',
  'person-in-the-gap-votes',
  'duplicate-vote-prediction',
  'answer-incomplete',
  'dilemma-skipped',
  'dilemma-already-reported',
  'dilemma-not-reported-as-offensive',
  'already-voted',
  'invalid-emoji',
  'no-vote-to-react-to',
  'game-not-ended',
  'game-rounds-over',
  'dilemma-already-played',
  'first-access-required',
  'first-access-not-begun',
  'month-of-birth-needed',
  'age-already-declared',
  'invalid-declared-age',
  'blocked-country',
  'not-current-version',
  'research-only-for-adults',
  'licence-needs-research',
  'adults-only-room',
  'minor-in-room',
  'invalid-notice',
  'too-many-notices',
  'too-many-requests',
  'moderation-notice-not-found',
  'not-expelled',
  'request-to-come-back-not-found',
  'sent-game-not-found',
  'sent-game-closed',
  'sent-game-not-closed',
  'adults-only-sent-game',
  'member-claimed',
  'nickname-in-play',
  'not-the-sender',
  'cannot-stop-waiting',
  'closes-the-game',
  'someone-else-answered',
  'invalid-game-name',
  'nothing-left-to-play',
  'sitting-out',
  'already-a-member',
  'not-a-member',
  'member-not-found',
  'duplicate-nickname',
  'too-many-members',
  'invalid-deadline',
  'dilemma-out-of-order',
  'league-not-found',
  'not-in-the-league',
  'already-in-the-league',
  'nickname-in-the-league',
  'league-full',
  'adults-only-league',
  'taken-out-of-the-league',
  'not-the-founder',
  'cannot-take-out-the-founder',
  'invalid-league-name',
  'invalid-time-zone',
  'league-day-closed',
  'league-day-not-revealed',
  'league-day-not-answered',
  'already-answered-the-day',
  'predictions-missing',
  'no-daily-dilemma-today',
  'no-daily-dilemma',
  'not-today',
  'no-daily-vote',
  'world-already-predicted',
  'world-result-already-seen',
  'world-nickname-not-found',
  'world-ranking-only-for-adults',
]);

/** The answer to a rejected message, on the same connection. */
export const ErrorDto = z.strictObject({
  type: z.literal('error'),
  /** The type of the rejected message, or null when the message could not even be read. */
  command: ClientMessageTypeDto.nullable(),
  code: ErrorCodeDto,
});

/** Every message the room server sends to a player. */
export const ServerMessageDto = z.discriminatedUnion('type', [
  RoomStateDto,
  ExpelledDto,
  GameStateDto,
  PlayerAnsweredDto,
  AnsweredCountDto,
  ConnectionChangedDto,
  ErrorDto,
]);

export type RoomStateDto = z.infer<typeof RoomStateDto>;
export type LobbyRoundDto = z.infer<typeof LobbyRoundDto>;
export type AmbienceSettingsDto = z.infer<typeof AmbienceSettingsDto>;
export type ExpelledDto = z.infer<typeof ExpelledDto>;
export type GameStateDto = z.infer<typeof GameStateDto>;
export type PlayerAnsweredDto = z.infer<typeof PlayerAnsweredDto>;
export type AnsweredCountDto = z.infer<typeof AnsweredCountDto>;
export type ConnectionChangedDto = z.infer<typeof ConnectionChangedDto>;
export type ErrorCodeDto = z.infer<typeof ErrorCodeDto>;
export type ErrorDto = z.infer<typeof ErrorDto>;
export type ServerMessageDto = z.infer<typeof ServerMessageDto>;
export type TitleDto = z.infer<typeof TitleDto>;
