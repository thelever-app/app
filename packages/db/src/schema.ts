import type { AvatarFace, AvatarHair, PlayerColor } from '@thelever-app/avatar';
import type {
  Category,
  DilemmaStatus,
  DilemmaType,
  MinimumAge,
  Publication,
  Scale,
  Translation,
  VersionSnapshot,
  Visibility,
} from '@thelever-app/dilemmas';
import type { FeedbackMoment, Improvement } from '@thelever-app/feedback';
import type {
  Category as RoomCategory,
  DilemmaType as RoomDilemmaType,
  Scale as RoomScale,
  DilemmaLanguage,
  DilemmaOrigin,
  RoomVariant,
  TimePerDilemmaSeconds,
  DidNotVoteReason,
  RevealedBy,
  RoundPhase,
  VotePrediction,
  GameStage,
  PredictedShare,
  AmbienceOrCustom,
  ContentAge,
  ContentCompromising,
  ClosedBy,
  DeadlineHours,
  SentGamePredictions,
  SentRoundSnapshot,
  HistoryDilemma,
} from '@thelever-app/game';

/** A round of a sent game as its row keeps it: the dilemma of a specific one, without the private flag. */
type SentRoundSnapshotAsStored =
  | Exclude<SentRoundSnapshot, { readonly origin: 'specific' }>
  | {
      readonly id: number;
      readonly origin: 'specific';
      readonly dilemma: Omit<
        Extract<SentRoundSnapshot, { readonly origin: 'specific' }>['dilemma'],
        'private'
      >;
    };
import type {
  DilemmaReportReason,
  FilterReason,
  IssueEvent,
  Language as ModerationLanguage,
  NicknameReportReason,
  Outcome,
  ReviewPurpose,
} from '@thelever-app/moderation';
import type { AnalyticsEventKind, AnalyticsFact } from '@thelever-app/analytics';
import type { DeletionReason } from '@thelever-app/identity';
import type { ColumnType, Generated, GeneratedAlways, Kysely } from 'kysely';

/** The tables, as the migrations leave them; the checks of the database guarantee the unions. */
export interface Database {
  dilemmas: {
    id: string;
    /** Random: a link opens the dilemma with it. */
    public_id: string;
    language: string;
    creator_type: 'curation-team' | 'player' | 'unlinked-player';
    creator_identity: string | null;
    visibility: Visibility;
    created_at: Generated<Date>;
    /** The short title the public web gives it. */
    name: string | null;
    /** In a translation, its original. */
    translation_of: string | null;
    /** Whether Moderation keeps it out of new games, and the status it would have without it. */
    moderation: 'hidden-by-reports' | 'withdrawn' | null;
    moderation_status_before: DilemmaStatus | null;
    /** What came of publishing it, only while it is private. */
    publication: Publication | null;
    /** The highest number its versions have had, only if later than those kept. */
    last_number: number | null;
  };
  dilemma_versions: {
    dilemma_id: string;
    number: number;
    text: string;
    category: Category;
    minimum_age: MinimumAge;
    type: DilemmaType;
    compromising: boolean;
    scale: Scale;
    /** Whether every player sees its options in their order instead of shuffled. */
    fixed_order: boolean;
    /** Whether its text or any of its options has the gap "someone in the group". */
    has_gap: boolean;
    status: DilemmaStatus;
    /** In a translation, the version of the original this version translates. */
    translation_of_version: number | null;
    translation: Translation | null;
    /** Whether it was ever in play for everyone: published again, it keeps its likes. */
    has_been_public: Generated<boolean>;
  };
  /** The players the curation team blocked from creating dilemmas, with the reasons they read. */
  blocked_creators: {
    identity: string;
    /** In every language of the app; written as JSON text. */
    facts: ColumnType<Record<string, string>, string, string>;
    rule: string;
    decided_at: Date;
  };
  /**
   * The changes in review of a dilemma of a player, as the version they would be, while games play the
   * current one; written as JSON text.
   */
  dilemma_pending_versions: {
    dilemma_id: string;
    version: ColumnType<VersionSnapshot, string, string>;
  };
  /** Why the curation team rejected or did not publish a version of a dilemma of a player. */
  dilemma_version_rejections: {
    dilemma_id: string;
    version: number;
    /** In every language of the app; written as JSON text. */
    facts: ColumnType<Record<string, string>, string, string>;
    rule: string;
    decided_at: Date;
  };
  /** The answers of the moment to each option of a version, by its position, translations included. */
  world_counts: WorldAnswers;
  /** The answers last published, once a day: all the app reads of the world result. */
  world_results: WorldAnswers;
  /** Who voted each version alone, to count them once: never the option, nor the time. */
  world_vote_receipts: {
    identity: string;
    dilemma_id: string;
    version: number;
  };
  /** The arguments of a version, for the public web; they change without a new version. */
  dilemma_version_arguments: {
    dilemma_id: string;
    version: number;
    context: string | null;
  };
  dilemma_version_option_arguments: {
    dilemma_id: string;
    version: number;
    option_id: string;
    argument_for: string;
    argument_against: string;
  };
  dilemma_version_options: {
    dilemma_id: string;
    version: number;
    position: number;
    option_id: string;
    text: string;
  };
  dilemma_version_tags: {
    dilemma_id: string;
    version: number;
    position: number;
    tag: string;
  };
  rooms: {
    id: string;
    code: string;
    host_player_id: string;
    version: number;
    variant: RoomVariant;
    adults_only: boolean;
    /** Only in an anonymous room. */
    compromising_dilemmas: boolean;
    dilemma_language: DilemmaLanguage;
    time_per_dilemma_seconds: TimePerDilemmaSeconds;
    new_dilemmas: boolean;
    current_game_id: string | null;
    /** The host who lost the role while disconnected, and gets it back on connecting again. */
    absent_host_player_id: string | null;
    created_at: Generated<Date>;
    /** When its last connection closed; until anyone connects, when it was created. */
    last_connected_at: Date;
    /** When every player had left. */
    closed_at: Date | null;
    /** The dilemmas of the games the room played before, which its rematches do not repeat. */
    played_dilemma_ids: string[];
    /** The sent game a player sent the group to go on tomorrow, which may be deleted already. */
    game_for_tomorrow_id: string | null;
  };
  room_players: {
    id: string;
    room_id: string;
    position: number;
    nickname: string;
    identity: string;
    avatar_face: AvatarFace;
    avatar_hair: AvatarHair;
    avatar_color: PlayerColor;
    has_left: Generated<boolean>;
    /** The dilemmas the device of the player says they played, which the room puts games together with. */
    played_dilemma_ids: string[];
    /** Whether they were under 18 when they entered the room, by the age they declared. */
    under_eighteen: boolean;
  };
  /** Who played a game of the room before, as they were in it, still there or not. */
  room_past_players: {
    room_id: string;
    identity: string;
    /** Every player they were in the room; none for those from before it was kept. */
    player_ids: string[];
    position: number;
    nickname: string;
    avatar_face: string;
    avatar_hair: string;
    avatar_color: string;
    under_eighteen: boolean;
    /** Whether they were expelled since they played. */
    expelled: Generated<boolean>;
  };
  room_expelled_identities: {
    room_id: string;
    identity: string;
    /** In the order they were expelled. */
    position: number;
    /** Who they were; null for those expelled before the room kept it. */
    player_id: string | null;
    nickname: string | null;
    avatar_face: string | null;
    avatar_hair: string | null;
    avatar_color: string | null;
    /** The host did not let them back in this game. */
    refused: boolean;
    /** While they wait to be let back in. */
    requested_at: Date | null;
    seen_at: Date | null;
  };
  /**
   * The rounds of a room in order. A random one has its categories (null, every one); a specific
   * one, its dilemma; one of the players, the dilemma a player chose and who, once chosen. Of each
   * dilemma, the minimum age it had, whether it was compromising, its type, its scale and whether
   * it had the gap when it got into the round.
   */
  room_rounds: {
    room_id: string;
    position: number;
    round_id: number;
    origin: DilemmaOrigin;
    categories: RoomCategory[] | null;
    /** The age a random round draws; null in the others. */
    content_age: ContentAge | null;
    /** Whether a random round draws compromising dilemmas; null in the others. */
    content_compromising: ContentCompromising | null;
    dilemma_id: string | null;
    minimum_age: 16 | 18 | null;
    compromising: boolean | null;
    type: RoomDilemmaType | null;
    scale: RoomScale | null;
    has_gap: boolean | null;
    /** Who put its dilemma; null without one, or once they were expelled. */
    chosen_by_player_id: string | null;
    /** Whether its dilemma is a private one; null without a dilemma. */
    private: boolean | null;
  };
  instances: {
    id: string;
    seen_at: Date;
  };
  room_connections: {
    id: string;
    player_id: string;
    instance_id: string;
  };
  games: {
    id: string;
    room_id: string;
    /** The round in progress: all null before the game starts. */
    round_position: number | null;
    round_phase: RoundPhase | null;
    round_started_at: Date | null;
    round_ends_at: Date | null;
    round_revealed_by: RevealedBy | null;
    /** The player who revealed the dilemma of the round early; null otherwise. */
    round_revealed_early_by: string | null;
    round_moved_on_by: string | null;
    /** When the dilemma of the round was revealed; null in its decision phase. */
    round_revealed_at: Date | null;
    /** The rounds, the game results, or the end of the game. */
    stage: GameStage;
    /**
     * The host who moved everyone to the results or to the end, or who stopped the game; null in the
     * rounds, and when everyone was ready to move on.
     */
    stage_moved_on_by: string | null;
    /** Who is ready to move on from the reveal or the screen of the results the game is on. */
    ready_to_move_on: string[];
    /** The screen of the results everyone is on, from 0; null out of the results. */
    stage_step: number | null;
    /** When its first round started; null before, and in the games from before it was kept. */
    started_at: Date | null;
    /** When the group left its results or the host stopped it; null until then. */
    ended_at: Date | null;
    version: number;
    /** The ambience whose configuration the room had when the game started, or custom. */
    ambience: AmbienceOrCustom;
    variant: RoomVariant;
    dilemma_language: DilemmaLanguage;
    time_per_dilemma_seconds: number;
  };
  game_dilemmas: {
    game_id: string;
    position: number;
    dilemma_id: string;
    dilemma_version: number;
    origin: DilemmaOrigin;
    has_gap: boolean;
    fixed_order: boolean;
    person_in_the_gap: string | null;
    /** The player who put it in its round in the lobby; null for a random one. */
    chosen_by_player_id: string | null;
    /** Whether it is a private dilemma, of the player who put it. */
    private: boolean;
    /** How long the group spent on its reveal, which nobody sees; null until it moved on. */
    time_spent_ms: number | null;
    /** What revealed it; null until it is revealed. */
    revealed_by: RevealedBy | null;
  };
  /** The options of each dilemma a game plays, copied when it starts: Game reads only its own tables. */
  game_dilemma_options: {
    game_id: string;
    dilemma_id: string;
    option_id: string;
    position: number;
  };
  game_players: {
    game_id: string;
    player_id: string;
    position: number;
    has_left: boolean;
    /** The position of the round in which the player joined the game once started; null from the start. */
    joined_at_position: number | null;
  };
  /**
   * Each dilemma as each player plays it: the order of its options, given when the game starts,
   * and whether they did not vote it and what their vote predictions scored.
   */
  game_player_dilemmas: {
    game_id: string;
    player_id: string;
    dilemma_id: string;
    option_order: string[];
    did_not_vote: DidNotVoteReason | null;
    /** Whether the player reported the dilemma, as offensive or for another reason. */
    reported: 'offensive' | 'other' | null;
    /** Whether the predictions were scored, which happens at the reveal of each dilemma of a nominal room. */
    scored: boolean;
    /** Null when scored without any vote prediction made. */
    points: number | null;
    /** Whether the player answered it for good, also without predicting a player who was away. */
    answered: boolean;
  };
  answers: {
    game_id: string;
    player_id: string;
    dilemma_id: string;
    dilemma_version: number;
    /** Null for the person in the gap, who does not vote the dilemma about them. */
    vote: string | null;
    game_consent_version: string;
    research_consent_version: string | null;
    commercial_licence_consent_version: string | null;
    under_eighteen: boolean;
    objects_to_analytics: boolean;
    /** Written as JSON text: the driver would turn an array into a PostgreSQL array. */
    vote_predictions: ColumnType<VotePrediction[], string, string>;
    /** In an anonymous room; written as JSON text, like the vote predictions. */
    distribution_prediction: ColumnType<PredictedShare[] | null, string | null, string | null>;
    /** In an anonymous room, whether the player pressed Ready. */
    ready: boolean;
    option_order: string[];
    response_time_ms: number | null;
    /** The language the player read the dilemma in; null for answers from before it was kept. */
    language: string | null;
  };
  /** The reactions in the reveal of each dilemma, in the order they were made, each with its seal. */
  reactions: {
    game_id: string;
    position: number;
    dilemma_id: string;
    player_id: string;
    /** Whose vote it is a reaction to; null for one to the dilemma. */
    about_player_id: string | null;
    emoji: string;
    game_consent_version: string;
    research_consent_version: string | null;
    commercial_licence_consent_version: string | null;
    under_eighteen: boolean;
    objects_to_analytics: boolean;
  };
  /**
   * What each game of a room and each sent game played of each dilemma it revealed, for the
   * statistics and the rating of the dilemma: never who. No foreign key: it outlives the game.
   */
  dilemma_plays: {
    /** The id of the game of a room, or of the sent game. */
    game_id: string;
    dilemma_id: string;
    version: number;
    /** The position of the option of each vote, among the options of the version. */
    positions: number[];
    /** The emoji of each reaction to the dilemma or to a vote to it. */
    reactions: string[];
    /** When it was first kept: the older plays come first. */
    kept_at: Generated<Date>;
  };
  /**
   * A sent game (glossary, «Partida enviada»): its id is the secret of its link. Everything else hangs
   * from it and is deleted with it a day after it closes.
   */
  sent_games: {
    id: string;
    sender_member_id: string;
    version: number;
    ambience: AmbienceOrCustom;
    variant: RoomVariant;
    adults_only: boolean;
    compromising_dilemmas: boolean;
    dilemma_language: DilemmaLanguage;
    new_dilemmas: boolean;
    /** The rounds it was put together from, as the settings had them; written as JSON text. */
    /** A private flag the specific rounds were stored without: no sent game plays a private dilemma. */
    rounds: ColumnType<SentRoundSnapshotAsStored[], string, string>;
    deadline_hours: DeadlineHours;
    deadline_text: string;
    /** The name its sender gave it, if any. */
    name: string | null;
    /** How many each member predicts; everyone for those sent before it could be chosen. */
    predictions: ColumnType<
      SentGamePredictions,
      SentGamePredictions | undefined,
      SentGamePredictions
    >;
    created_at: Date;
    closed_at: Date | null;
    closed_by: ClosedBy | null;
  };
  /** The dilemmas of a sent game in their order, with their options and who takes the gap. */
  sent_game_dilemmas: {
    sent_game_id: string;
    position: number;
    dilemma_id: string;
    dilemma_version: number;
    option_ids: string[];
    has_gap: boolean;
    fixed_order: boolean;
    person_in_the_gap: string | null;
  };
  /** The members of a sent game, the sender first; who claimed each one, once someone has. */
  sent_game_members: {
    sent_game_id: string;
    id: string;
    position: number;
    nickname: string;
    avatar_face: string;
    avatar_hair: string;
    avatar_color: string;
    identity: string | null;
    /** Whether the member sits out: the group no longer waits for them. */
    sitting_out: boolean;
    /** Whether they sit out because the sender stopped waiting for them. */
    taken_out: boolean;
    /** Whose device the nickname is kept for, while nobody claims it. */
    kept_for: string | null;
    /** The avatar the device chose on claiming the nickname, over the one sent; both or neither. */
    chosen_avatar_face: string | null;
    chosen_avatar_hair: string | null;
    chosen_avatar_color: string | null;
  };
  /** Each dilemma as each member plays it: the order of its options, and whether they reported or skipped it. */
  sent_game_member_dilemmas: {
    sent_game_id: string;
    member_id: string;
    dilemma_id: string;
    option_order: string[];
    reported: 'offensive' | 'other' | null;
    skipped: Generated<boolean>;
  };
  /** The answer of each member to each dilemma of a sent game, with its seal; no time is kept. */
  sent_game_answers: {
    sent_game_id: string;
    member_id: string;
    dilemma_id: string;
    vote: string | null;
    game_consent_version: string;
    research_consent_version: string | null;
    commercial_licence_consent_version: string | null;
    under_eighteen: boolean;
    objects_to_analytics: boolean;
    vote_predictions: ColumnType<VotePrediction[], string, string>;
    distribution_prediction: ColumnType<PredictedShare[] | null, string | null, string | null>;
    ready: boolean;
    option_order: string[];
    language: string | null;
  };
  /** The daily dilemma the curation team scheduled for each date and ambience. */
  daily_dilemma_schedule: {
    day: string;
    ambience: 'classic' | 'spicy';
    dilemma_id: string;
  };
  /** The daily reminder of each identity, once offered; off while it has no endpoint. */
  daily_reminders: {
    identity: string;
    endpoint: string | null;
    p256dh: string | null;
    auth: string | null;
    time_zone: string;
    language: string;
    last_notified_on: string | null;
    unopened_in_a_row: number;
  };
  /** How many previews and saves of dilemmas each identity asked for each day (UTC), today only. */
  daily_requests: {
    identity: string;
    kind: 'preview' | 'save';
    day: string;
    count: number;
  };
  /** The vote of each identity to each daily dilemma, until a day after its day ends everywhere. */
  daily_votes: {
    identity: string;
    dilemma_id: string;
    dilemma_version: number;
    day: string;
    ambience: 'classic' | 'spicy';
    position: number;
    /** The share predicted for each option, by its position; null for a vote given in a league. */
    world_prediction: number[] | null;
    /** Whether its player saw how the world voted it, after which a league vote cannot predict it. */
    world_seen: Generated<boolean>;
    kept_until: Date;
  };
  /** The world points of each identity in each daily dilemma, fixed when its day ends everywhere. */
  world_points: {
    identity: string;
    day: string;
    ambience: 'classic' | 'spicy';
    points: number;
  };
  /** The world nickname and avatar each identity chose to show in the world ranking. */
  world_nicknames: {
    id: string;
    identity: string;
    nickname: string;
    avatar_face: AvatarFace;
    avatar_hair: AvatarHair;
    avatar_color: PlayerColor;
  };
  leagues: {
    id: string;
    name: string;
    /** The daily dilemmas it plays, classic first. */
    daily_dilemmas: ('classic' | 'spicy')[];
    time_zone: string;
    founder_member_id: string;
    founded_at: Date;
    version: number;
  };
  league_members: {
    league_id: string;
    id: string;
    position: number;
    nickname: string;
    avatar_face: string;
    avatar_hair: string;
    avatar_color: string;
    identity: string;
    joined_at: Date;
    last_answered_on: string | null;
    taken_out: boolean;
    /** Whether they rest: the league does not wait for them until they answer. */
    resting: boolean;
  };
  league_days: {
    league_id: string;
    day: string;
    /** The one of its daily dilemma. */
    ambience: 'classic' | 'spicy';
    time_zone: string;
    dilemma_id: string;
    dilemma_version: number;
    option_ids: string[];
    closed_at: Date | null;
    /** Who played and had not answered when it closed. */
    did_not_answer: string[];
    version: number;
  };
  league_day_answers: {
    league_id: string;
    day: string;
    ambience: 'classic' | 'spicy';
    member_id: string;
    position: number;
    vote: string;
    answered_at: Date;
  };
  league_day_predictions: {
    league_id: string;
    day: string;
    ambience: 'classic' | 'spicy';
    member_id: string;
    position: number;
    player_id: string;
    vote: string;
  };
  league_day_points: {
    league_id: string;
    day: string;
    ambience: 'classic' | 'spicy';
    member_id: string;
    points: number;
    /** For the titles of the week: their option had fewer votes than the most voted. */
    minority: boolean;
    /** For the titles of the week: their option was the most voted, alone. */
    majority: boolean;
  };
  /** For the titles of the week: each prediction about one who answered, right or not, never the vote. */
  league_day_hits: {
    league_id: string;
    day: string;
    ambience: 'classic' | 'spicy';
    member_id: string;
    about_id: string;
    right: boolean;
    points: number;
  };
  /** Who reported the dilemma of each day, in the order they did. */
  league_day_reports: {
    league_id: string;
    day: string;
    ambience: 'classic' | 'spicy';
    member_id: string;
    position: number;
  };
  /** One like per identity and dilemma in all, apart from the rooms, which are deleted. */
  dilemma_likes: {
    identity: string;
    dilemma_id: string;
    /** The version they liked, the latest one if they liked several. */
    version: number;
    /** In the reveal of a game, or from the catalog. */
    given_in: 'game' | 'catalog';
    liked_at: Date;
    game_consent_version: string;
    research_consent_version: string | null;
    commercial_licence_consent_version: string | null;
    under_eighteen: boolean;
    objects_to_analytics: boolean;
  };
  /**
   * A view: what Game publishes to Dilemmas of each version liked or played, added up and only to
   * be read. Whose the likes and the answers are never leaves Game.
   */
  dilemma_likes_and_answers: {
    dilemma_id: ColumnType<string, never, never>;
    game_likes: ColumnType<number, never, never>;
    catalog_likes: ColumnType<number, never, never>;
    answers: ColumnType<number, never, never>;
    version: ColumnType<number, never, never>;
  };
  /**
   * The issues of the moderation repository, each with the reports and notices of one content until
   * the team decides, kept 3 years.
   */
  moderation_issues: {
    id: string;
    content_kind: 'dilemma' | 'nickname' | 'reference' | 'dilemma-review';
    dilemma_id: string | null;
    nickname: string | null;
    nickname_owner: string | null;
    reference: string | null;
    /** The dilemma of a player whose version waits for a person; no foreign key, it may be deleted. */
    reviewed_dilemma_id: string | null;
    reviewed_version: number | null;
    /** Its number in the moderation repository, once it is there. */
    number: number | null;
    opened_at: Date;
    hidden: boolean;
    outcome: Outcome | null;
    facts: string | null;
    translated_facts: ColumnType<
      Record<ModerationLanguage, string> | null,
      string | null,
      string | null
    >;
    rule: string | null;
    decided_at: Date | null;
    /** The creator the team blocked with the decision, until it unblocks them. */
    blocked_creator: string | null;
  };
  /** The reports players make of dilemmas, kept 3 years from each one. */
  dilemma_reports: {
    id: string;
    issue_id: string;
    dilemma_id: string;
    /** The version the player saw. */
    version: number;
    reason: DilemmaReportReason;
    comment: string | null;
    /** The language the player read it in. */
    language: ModerationLanguage;
    /** Who reports: the report threshold counts different players. Null once their data are deleted. */
    identity: string | null;
    reported_at: Date;
  };
  /** The reports players make of the nicknames of others, kept 3 years. */
  nickname_reports: {
    id: string;
    issue_id: string;
    nickname: string;
    /** Who goes by it; null once their data are deleted. */
    owner: string | null;
    reason: NicknameReportReason;
    comment: string | null;
    identity: string | null;
    reported_at: Date;
  };
  /** The notices of illegal content of the web form, with the email for the decision, kept 3 years. */
  illegal_content_notices: {
    id: string;
    issue_id: string;
    reference: string;
    explanation: string;
    name: string | null;
    email: string | null;
    language: ModerationLanguage;
    identity: string | null;
    sent_at: Date;
  };
  /** The versions of dilemmas of players that waited for a person, kept 3 years. */
  filter_flags: {
    id: string;
    issue_id: string;
    dilemma_id: string;
    version: number;
    /** What each waits for a person for. */
    purpose: ReviewPurpose;
    /** Written as JSON text. */
    reasons: ColumnType<FilterReason[], string, string>;
    /** The language its creator wrote it in. */
    language: ModerationLanguage;
    /** Who created it; null once their data are deleted. */
    identity: string | null;
    flagged_at: Date;
  };
  /** What the issues still have to tell the moderation repository and the senders of notices. */
  moderation_outbox: {
    id: Generated<string>;
    issue_id: string;
    event: ColumnType<IssueEvent, string, string>;
  };
  /** The decisions that wait for a player to open the app, kept 3 years. */
  moderation_notices: {
    id: string;
    identity: string;
    /** What the notice tells, as JSON, with its dates as text. */
    subject: ColumnType<Record<string, unknown>, string, string>;
    outcome: Outcome;
    rule: string;
    decided_at: Date;
    seen_at: Date | null;
  };
  /** The first access of each identity: the region of its device, never its address, and its age. */
  first_accesses: {
    identity: string;
    region: 'eea' | 'rest-of-world' | 'blocked';
    birth_year: number | null;
    /** Only of who may be under 18. */
    birth_month: number | null;
    /** The deletion after 24 months without opening the app counts from it. */
    last_opened_at: Date;
    /** The code for requests by email, unique, in capitals and without groups. */
    request_code: string;
  };
  /** The deletion log: what the deletion job does, and does again after a restore; kept 3 years. */
  data_deletions: {
    id: string;
    identity: string;
    reason: DeletionReason;
    requested_at: Date;
    erased_at: Date | null;
  };
  /** The identities of the devices merged into each account, by its own identity. */
  account_identities: {
    identity: string;
    account: string;
    merged_at: Date;
  };
  /** The games kept in the history of each account, each whole but for its ranking. */
  history_entries: {
    identity: string;
    game_id: string;
    played_at: Date;
    variant: 'nominal' | 'anonymous';
    player_count: number;
    /** The player in the room, whose row of the ranking is the own one. */
    player_id: string;
    position: number;
    /** Written as JSON text, like the predictions. */
    dilemmas: ColumnType<HistoryDilemma[], string, string>;
  };
  /** The ranking of each game of a history, by its order; no nickname once its player is forgotten. */
  history_ranking: {
    identity: string;
    game_id: string;
    player_id: string;
    rank: number;
    position: number;
    nickname: string | null;
    avatar_face: string;
    avatar_hair: string;
    avatar_color: string;
  };
  /** Who each identity was in the games whose room is gone. */
  history_players: {
    player_id: string;
    identity: string;
  };
  /** The players whose identity was forgotten: ids that tell no one. */
  history_forgotten_players: {
    player_id: string;
  };
  /** What each adult answered to the research question; a consent never given has no version. */
  research_consents: {
    identity: string;
    research_version: number | null;
    research_given_at: Date | null;
    research_withdrawn_at: Date | null;
    commercial_licence_version: number | null;
    commercial_licence_given_at: Date | null;
    commercial_licence_withdrawn_at: Date | null;
    answered_at: Date | null;
    reminded_at: Date | null;
  };
  /** The research id of each identity: one in use at most, and the retired ones still to delete. */
  research_ids: {
    research_id: string;
    identity: string;
    retired_at: Date | null;
  };
  /** Who objects to product analytics, and since when. */
  analytics_objections: {
    identity: string;
    objected_at: Date;
  };
  /** The facts of use of each identity, kept 13 months. */
  /** An event of the dataset, as its contract writes it; what comes after the day is read from it. */
  'research.records': {
    id: GeneratedAlways<string>;
    event: ColumnType<unknown, string, unknown>;
    /** The day it entered, such as "2026-12-31". */
    entered_on: string;
    kind: GeneratedAlways<string>;
    game: GeneratedAlways<string | null>;
    research_id: GeneratedAlways<string | null>;
    about_research_id: GeneratedAlways<string | null>;
    gap_research_id: GeneratedAlways<string | null>;
  };
  /** What the consent gate let in, by the version of the consent, or left out, and why. */
  'research.gate_decisions': {
    id: GeneratedAlways<string>;
    decided_on: string;
    played_in: 'room' | 'sent-game' | 'league' | 'alone';
    outcome: 'entered' | 'left-out';
    consent_version: number | null;
    reason: 'no-consent' | 'under-eighteen' | 'nobody-behind' | 'about-outside' | null;
    events: number;
  };
  analytics_events: {
    id: string;
    identity: string;
    kind: AnalyticsEventKind;
    occurred_at: Date;
    /** Written as JSON text, like the predictions. */
    fact: ColumnType<AnalyticsFact, string, string>;
  };
  /** What each identity told the team, kept 13 months. */
  feedback: {
    id: string;
    identity: string;
    given_at: Date;
    rating: number;
    /** Each once, in the order of the list; none for the feedback given before there was a list. */
    improvements: ColumnType<Improvement[], readonly Improvement[] | undefined, never>;
    comment: string | null;
    moment: FeedbackMoment;
    language: string;
    ambience: string | null;
    web_version: string | null;
  };
  /** The last version of each legal document each identity accepted, and when. */
  legal_acceptances: {
    identity: string;
    document: 'terms-of-use' | 'game-consent';
    version: number;
    accepted_at: Date;
    /** Only of the game consent, once withdrawn. */
    withdrawn_at: Date | null;
  };
}

/** The answers to each option of a version of a dilemma, by its position. */
interface WorldAnswers {
  dilemma_id: string;
  version: number;
  position: number;
  answers: number;
}

/** The tables of Identity: only its adapters read or write them. */
export type IdentityTables = Pick<
  Database,
  'first_accesses' | 'data_deletions' | 'account_identities'
>;

/** The tables of Consent: only its adapters read or write them. */
export type ConsentTables = Pick<
  Database,
  'legal_acceptances' | 'analytics_objections' | 'research_consents' | 'research_ids'
>;

/** The tables of Research: only its adapters read or write them. */
export type ResearchTables = Pick<Database, 'research.records' | 'research.gate_decisions'>;

/** The tables of Analytics: only its adapters read or write them. */
export type AnalyticsTables = Pick<Database, 'analytics_events'>;

/** The tables of Feedback: only its adapters read or write them. */
export type FeedbackTables = Pick<Database, 'feedback'>;

/** The tables of Moderation: only its adapters read or write them. */
export type ModerationTables = Pick<
  Database,
  | 'moderation_issues'
  | 'dilemma_reports'
  | 'nickname_reports'
  | 'illegal_content_notices'
  | 'filter_flags'
  | 'moderation_outbox'
  | 'moderation_notices'
>;

/**
 * The tables of Dilemmas: only its adapters read or write them. And the view Game publishes to it,
 * which is all it sees of Game.
 */
export type DilemmasTables = Pick<
  Database,
  | 'dilemmas'
  | 'dilemma_versions'
  | 'dilemma_version_options'
  | 'dilemma_version_tags'
  | 'dilemma_version_arguments'
  | 'dilemma_version_option_arguments'
  | 'dilemma_pending_versions'
  | 'dilemma_version_rejections'
  | 'world_counts'
  | 'world_results'
  | 'world_vote_receipts'
  | 'daily_dilemma_schedule'
  | 'daily_votes'
  | 'daily_reminders'
  | 'blocked_creators'
  | 'daily_requests'
  | 'world_points'
  | 'world_nicknames'
  | 'dilemma_likes_and_answers'
>;

/** The tables of Game: its adapters see only these, never those of another context (ADR 0001). */
export type GameTables = Pick<
  Database,
  | 'rooms'
  | 'room_players'
  | 'room_expelled_identities'
  | 'room_past_players'
  | 'room_rounds'
  | 'instances'
  | 'room_connections'
  | 'games'
  | 'game_dilemmas'
  | 'game_dilemma_options'
  | 'game_players'
  | 'history_entries'
  | 'history_ranking'
  | 'history_players'
  | 'history_forgotten_players'
  | 'game_player_dilemmas'
  | 'answers'
  | 'reactions'
  | 'dilemma_plays'
  | 'dilemma_likes'
  | 'sent_games'
  | 'sent_game_dilemmas'
  | 'sent_game_members'
  | 'sent_game_member_dilemmas'
  | 'sent_game_answers'
  | 'leagues'
  | 'league_members'
  | 'league_days'
  | 'league_day_answers'
  | 'league_day_predictions'
  | 'league_day_points'
  | 'league_day_hits'
  | 'league_day_reports'
>;

/** The database as the adapters and the room server get it. */
export type DatabaseClient = Kysely<Database>;
