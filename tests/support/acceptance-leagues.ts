import {
  type CastDailyVoteOutput,
  CastDailyVoteUseCase,
  Dilemma,
  GetDailyReminderUseCase,
  OfferDailyReminderUseCase,
  RecordDailyReminderOpenedUseCase,
  SendDailyRemindersUseCase,
  TurnOffDailyReminderUseCase,
  TurnOnDailyReminderUseCase,
  FindDailyVoteUseCase,
  FindScheduledDailyDilemmaUseCase,
  ForgetEndedDailyVotesUseCase,
  GetDailyClassicDilemmaUseCase,
  GetDailyDilemmasUseCase,
  PublishDailyWorldResultsUseCase,
  ReadDailyDilemmaUseCase,
  type DailyClassicDilemmaOutput,
  type DailyDilemmaOutput,
  CanPredictTheWorldUseCase,
  ChooseWorldNicknameUseCase,
  ForgetClosedWorldWeeksUseCase,
  GetWorldRankingUseCase,
  lastDayOf,
  PredictTheWorldUseCase,
  previousWeekOf,
  ReportWorldNicknameUseCase,
  ScoreWorldPointsUseCase,
  weekOf as worldWeekOf,
  WorldNickname,
  type WorldNicknameReports,
  type VoteAloneOutput,
  VoteAloneUseCase,
} from '@thelever-app/dilemmas';
import {
  InMemoryDailyReminderRepository,
  InMemoryDailySchedule,
  InMemoryDailyVoteRepository,
  InMemoryDilemmaRepository,
  InMemoryWorldNicknameRepository,
  InMemoryWorldPointsRepository,
  InMemoryWorldResultRepository,
  RecordingNotifier,
} from '@thelever-app/dilemmas/in-memory';
import {
  AdultsOnlyLeagueError,
  AlreadyAnsweredTheDayError,
  AnswerLeagueDayUseCase,
  BringBackToLeagueUseCase,
  FoundLeagueUseCase,
  GetLeaguePreviewUseCase,
  GetLeagueUseCase,
  InvalidRoomSettingError,
  JoinLeagueUseCase,
  League,
  LeagueDay,
  LeagueDayClosedError,
  LeagueFullError,
  LeagueNotFoundError,
  LeaveLeagueUseCase,
  ChangeLeagueProfileUseCase,
  ListYourLeaguesUseCase,
  NicknameInTheLeagueError,
  PredictLeagueDayUseCase,
  ReportLeagueDilemmaUseCase,
  RestInLeagueUseCase,
  SweepLeaguesUseCase,
  TakeOutOfLeagueUseCase,
  TakenOutOfTheLeagueError,
  addDays,
  dayOf,
  startOfDay,
  weekOf,
  type DilemmaReports,
  type PlayedLeagueDays,
  type LeagueTodayView,
  type LeagueView,
  type SealProvider,
  OptionNotInDilemmaError,
  PlayerNotPredictableError,
} from '@thelever-app/game';
import type { InMemoryDilemma } from '@thelever-app/game/in-memory';
import {
  InMemoryDilemmaLikes,
  InMemoryLeagueDayRepository,
  InMemoryLeagueRepository,
  InMemoryUsage,
  type ManualClock,
  SequentialIdGenerator,
  SequentialLinkIdGenerator,
} from '@thelever-app/game/in-memory';
import { LeaguesWaitingInGame } from '@thelever-app/integrations/dilemmas';
import { DilemmasDailyDilemmas } from '@thelever-app/integrations/game';
import { FirstAccessRequiredError } from '@thelever-app/integrations/first-access';
import type {
  DailyAmbience,
  DailyCardView,
  DailyDilemmaView,
  DailyReminderRefusal,
  DailyResultView,
  DailyVoteFromTheWidgetView,
  LeagueDailyDilemmaView,
  LeagueDayView,
  LeagueHomeView,
  LeagueRefusal,
  LeagueRevealView,
  LeagueSetup,
  MentalistCardView,
  NoticeView,
  RankingLineView,
  ReportedDilemma,
  ReportReason,
  SharedLink,
  WeekSide,
  WeekTitleView,
  WidgetEmbedding,
  WidgetLayoutView,
  WidgetView,
  WorldPointsSetup,
  WorldPointsView,
  WorldRankingView,
} from './driver.ts';
import { NEW_LEAGUE_AVATAR } from './driver.ts';

const MADRID = 'Europe/Madrid';
const QUARTER_OF_AN_HOUR_MS = 15 * 60 * 1000;
/** How far into its day a member opens the league on another day of the week: 10:00. */
const MORNING_MS = 10 * 60 * 60 * 1000;
/** The visitor of the public web, who votes alone or creates a room from it, or sees the widget. */
export const VISITOR = 'Visitor';
const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const;

/** An avatar as the views of the driver write it, «face/hair/colour», as the league takes it. */
function avatarOf(written: string): { face: string; hair: string; color: string } {
  const [face = '', hair = '', color = ''] = written.split('/');
  return { face, hair, color };
}

/** An avatar as the views of the driver write it. */
function writtenAvatarOf({
  face,
  hair,
  color,
}: {
  face: string;
  hair: string;
  color: string;
}): string {
  return `${face}/${hair}/${color}`;
}
/** The days the scenarios may reach from the clock, which starts on Monday 9 November 2026. */
const SCHEDULED_FROM = '2026-11-01';
const SCHEDULED_DAYS = 92;
const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;
/** The most world points a daily dilemma gives. */
const MOST_POINTS_A_DAY = 100;

/** When the day ends in the last place where it ends, at UTC−12, as Dilemas takes it. */
function endsEverywhereOf(day: string): Date {
  return new Date(Date.parse(`${addDays(day, 1)}T12:00:00Z`));
}

/** What the acceptance driver lends to the daily dilemma and the leagues. */
export interface AcceptanceLeaguesParts {
  readonly clock: ManualClock;
  readonly seals: SealProvider;
  readonly identityOf: (user: string) => string;
  /** Brings in the device of `user` with its first access done, if the scenario has not. */
  readonly ensureDevice: (user: string) => Promise<void>;
  /** As the room server does: nobody plays before the first access, consent included. */
  readonly ensureFirstAccess: (user: string) => Promise<void>;
  /** A link opens the app on the device of `user`: at its first access, if it never used TheLever. */
  readonly openTheAppFromALink: (user: string) => Promise<void>;
  /** Where the reports of the dilemmas go: the Moderation of the scenario. */
  readonly dilemmaReports: DilemmaReports;
  /** Tells Moderation the text of a dilemma only the leagues know. */
  readonly teachModeration: (dilemmaId: string, text: string) => void;
  /** Where the reports of the world nicknames go: the Moderation of the scenario. */
  readonly worldNicknameReports: WorldNicknameReports;
  /** The world ranking, which Moderation and the data of a player reach too. */
  readonly worldPoints: InMemoryWorldPointsRepository;
  readonly worldNicknames: InMemoryWorldNicknameRepository;
  /** Where the days of the leagues go before their answers are forgotten: the consent gate. */
  readonly playedLeagueDays: PlayedLeagueDays;
  /** A vote given from the link of the dilemma, as vote-alone.endpoint.ts takes it to the consent gate. */
  readonly votedFromItsLink: (identity: string, vote: VoteAloneOutput) => Promise<void>;
  /** The product analytics count a vote given alone and the consent gate takes it, as daily-dilemma.endpoints.ts does. */
  readonly votedAlone: (
    identity: string,
    ambience: DailyAmbience,
    vote: Omit<CastDailyVoteOutput, 'offerReminder'>,
  ) => Promise<void>;
}

/** The id of the daily dilemma of that ambience and day, as the scenarios schedule them. */
function dailyIdOf(ambience: DailyAmbience, day: string): string {
  return `daily-${ambience}-${day}`;
}

/**
 * A daily dilemma of those scheduled as the general catalog of Partida has it, for a game that plays
 * it: «daily-classic-2026-11-09» reads «classic 2026-11-09», for adults in spicy.
 */
export function scheduledInTheCatalog(dilemmaId: string): InMemoryDilemma {
  const [ambience, ...day] = dilemmaId.replace(/^daily-/, '').split('-');
  return {
    dilemmaId,
    text: `${ambience} ${day.join('-')}`,
    options: [
      { optionId: `${dilemmaId}-a`, text: 'Sí' },
      { optionId: `${dilemmaId}-b`, text: 'No' },
    ],
    category: 'honesty',
    minimumAge: ambience === 'classic' ? 16 : 18,
  };
}

/** The daily dilemma a text of the scheduled ones reads, in any language: «classic 2026-11-09 en». */
function dailyIdOfText(text: string): string {
  const [ambience, day] = text.split(' ');
  return dailyIdOf(ambience as DailyAmbience, day!);
}

function idsInOrder(...ids: string[]): { generate(): string } {
  return { generate: () => ids.shift() ?? 'none' };
}

/**
 * The daily dilemma and the leagues as the application runs them, with the adapters in memory:
 * Dilemas keeps the daily dilemmas and the votes of the day, Partida the leagues and their days.
 */
export class AcceptanceLeagues {
  readonly #parts: AcceptanceLeaguesParts;
  readonly #dilemmas = new InMemoryDilemmaRepository();
  readonly #schedule = new InMemoryDailySchedule();
  readonly #dailyVotes = new InMemoryDailyVoteRepository();
  readonly #dailyReminders = new InMemoryDailyReminderRepository();
  /** Where the notices of the daily reminder go, instead of the browsers. */
  readonly #notifier = new RecordingNotifier();
  /** Whether the last vote of each user offered them the daily reminder. */
  readonly #reminderOffers = new Map<string, boolean>();
  #world = this.#newWorld();
  readonly #days = new InMemoryLeagueDayRepository();
  readonly #leagues = new InMemoryLeagueRepository(this.#days);
  readonly #usage = new InMemoryUsage();
  readonly #ids = new SequentialIdGenerator();
  readonly #linkIds = new SequentialLinkIdGenerator('TestLeague');
  readonly #languages = new Map<string, string>();
  readonly #timeZones = new Map<string, string>();
  /** Whether the card of each user shows their vote. */
  readonly #cards = new Map<string, boolean>();
  readonly #invitations = new Map<string, SharedLink>();
  readonly #reminders = new Map<string, SharedLink>();
  readonly #refusals = new Map<string, LeagueRefusal>();
  readonly #previewMembers = new Map<string, readonly string[]>();
  readonly #leagueIds = new Map<string, string>();
  /** The device of each member, by their nickname: their own unless they joined from another. */
  readonly #devices = new Map<string, string>();
  readonly #mentalistCards = new Map<string, MentalistCardView>();
  /** The classic daily dilemma each user voted last, which a later step may ask about. */
  readonly #votedDilemmas = new Map<string, string>();
  /** The member id of each member who answered, by their nickname, which outlives their leaving. */
  readonly #memberIds = new Map<string, string>();
  #scenarioLeague: string | undefined;
  #lastViewer: string | undefined;
  /** The daily dilemmas the curation team scheduled. */
  #scheduled: readonly { day: string; ambience: DailyAmbience; dilemmaId: string }[] = [];
  /** What the widget each visitor sees shows: today's classic dilemma, or none. */
  readonly #widgets = new Map<
    string,
    {
      readonly shown: DailyClassicDilemmaOutput | null;
      readonly language: string;
      readonly source: string | undefined;
    }
  >();
  /**
   * The link of the widget each visitor followed: the position of the option it chose, from 1, the
   * language of the widget and where it was embedded.
   */
  readonly #fromTheWidget = new Map<
    string,
    { readonly position: number; readonly language: string; readonly source: string | undefined }
  >();
  /** The first day someone answered in the league of the scenario, and the last. */
  #firstAnsweredDay: string | undefined;
  #lastAnsweredDay: string | undefined;
  /** The world ranking each user has open. */
  readonly #worldRankings = new Map<string, DailyAmbience>();
  /** Whether the last answer in a league of each device offered to predict the world, and of what. */
  readonly #worldOffers = new Map<
    string,
    { readonly day: string; readonly ambience: DailyAmbience; readonly offered: boolean }
  >();
  /** How many players the scenario does not name have world points. */
  #worldPlayers = 0;

  constructor(parts: AcceptanceLeaguesParts) {
    this.#parts = parts;
  }

  /** The votes of the day, which deleting the data of a player forgets. */
  get dailyVotes(): InMemoryDailyVoteRepository {
    return this.#dailyVotes;
  }

  /** The daily reminders, which deleting the data of a player forgets. */
  get dailyReminders(): InMemoryDailyReminderRepository {
    return this.#dailyReminders;
  }

  /** The leagues and their days, which deleting the data of a player forgets. */
  get leagues(): {
    readonly leagues: InMemoryLeagueRepository;
    readonly days: InMemoryLeagueDayRepository;
  } {
    return { leagues: this.#leagues, days: this.#days };
  }

  // The daily dilemma

  async scheduleTheDailyDilemmas(): Promise<void> {
    const scheduled: { day: string; ambience: DailyAmbience; dilemmaId: string }[] = [];
    for (let offset = 0; offset < SCHEDULED_DAYS; offset++) {
      const day = addDays(SCHEDULED_FROM, offset);
      for (const ambience of ['classic', 'spicy'] as const) {
        const id = dailyIdOf(ambience, day);
        const original = Dilemma.create(
          {
            text: `${ambience} ${day}`,
            language: 'es',
            name: `Dilema ${ambience} ${day}`,
            options: ['Sí', 'No'],
            category: 'honesty',
            tags: [],
            minimumAge: ambience === 'classic' ? 16 : 18,
            type: 'standard',
            compromising: false,
            scale: 'everyday',
            fixedOrder: false,
          },
          idsInOrder(id, `${id}-a`, `${id}-b`, `${id}-public`),
        );
        await this.#dilemmas.save(original);
        await this.#dilemmas.save(
          Dilemma.translate(
            original,
            {
              language: 'en',
              name: `Dilemma ${day}`,
              text: `${ambience} ${day} en`,
              options: ['Yes', 'No'],
              tags: [],
            },
            idsInOrder(`${id}-en`, `${id}-en-a`, `${id}-en-b`, `${id}-en-public`),
          ),
        );
        scheduled.push({ day, ambience, dilemmaId: id });
      }
    }
    this.#scheduled = scheduled;
    await this.#schedule.replace(scheduled);
    await this.worldAnswersOfTheDailyDilemma({ answers: 30, firstOption: 60 });
  }

  async noDailyDilemmaToday(): Promise<void> {
    const today = dayOf(this.#parts.clock.now(), MADRID);
    await this.#schedule.replace(this.#scheduled.filter(({ day }) => day !== today));
  }

  async dailyDilemmaOfToday(ambience: DailyAmbience): Promise<string> {
    return dailyIdOf(ambience, dayOf(this.#parts.clock.now(), MADRID));
  }

  async deviceLanguage(user: string, language: string): Promise<void> {
    this.#languages.set(user, language);
  }

  async deviceTimeZone(user: string, timeZone: string): Promise<void> {
    this.#timeZones.set(user, timeZone);
  }

  async openTheHome(user: string): Promise<void> {
    await this.#parts.ensureDevice(user);
  }

  async dailyDilemmasSeenBy(user: string): Promise<readonly DailyDilemmaView[]> {
    return (await this.#dailyOf(user)).map(({ ambience, dilemmaId, language, yours }) => ({
      ambience,
      dilemmaId,
      language,
      voted: yours !== null,
    }));
  }

  async worldAnswersOfTheDailyDilemma({
    answers,
    firstOption = 50,
    published = true,
  }: {
    readonly answers: number;
    readonly firstOption?: number;
    readonly published?: boolean;
  }): Promise<void> {
    this.#world = this.#newWorld();
    const dilemmaId = await this.dailyDilemmaOfToday('classic');
    const first = Math.round((answers * firstOption) / 100);
    for (let voter = 0; voter < answers; voter++) {
      await this.#world.countVote(`TestWorldVoter${voter}`, {
        dilemmaId,
        version: 1,
        position: voter < first ? 0 : 1,
      });
    }
    if (published) await this.#world.publish(1);
  }

  async worldAnswersCountedOfTheDailyDilemma(): Promise<number> {
    const dilemmaId =
      [...this.#votedDilemmas.values()].at(-1) ?? (await this.dailyDilemmaOfToday('classic'));
    return [...this.#world.records().counts]
      .filter(([key]) => (JSON.parse(key) as unknown[])[0] === dilemmaId)
      .reduce((total, [, count]) => total + count, 0);
  }

  async voteTheDailyDilemma(
    user: string,
    {
      worldPrediction,
      option = 0,
      ambience = 'classic',
    }: {
      readonly worldPrediction: readonly number[];
      readonly option?: number;
      readonly ambience?: DailyAmbience;
    },
  ): Promise<void> {
    await this.#voteAlone(user, ambience, { worldPrediction, option });
  }

  async voteTheDailyDilemmaFromItsLink(user: string): Promise<void> {
    await this.#parts.ensureDevice(user);
    const dilemmaId = await this.dailyDilemmaOfToday('classic');
    const identity = this.#parts.identityOf(user);
    const vote = await new VoteAloneUseCase(this.#dilemmas, this.#world).execute({
      identity,
      publicId: `${dilemmaId}-public`,
      optionId: `${dilemmaId}-a`,
    });
    await this.#parts.votedFromItsLink(identity, vote);
  }

  /** As the screen of the daily dilemma votes it alone, with the clock of the device. */
  async #voteAlone(
    user: string,
    ambience: DailyAmbience,
    {
      worldPrediction,
      option,
    }: { readonly worldPrediction: readonly number[]; readonly option: number },
  ): Promise<void> {
    await this.#parts.ensureDevice(user);
    await this.#parts.ensureFirstAccess(user);
    const daily = (await this.#dailyOf(user)).find((each) => each.ambience === ambience);
    if (!daily) throw new Error(`No ${ambience} daily dilemma today`);
    if (ambience === 'classic') this.#votedDilemmas.set(user, daily.dilemmaId);
    const { offerReminder, ...vote } = await this.#castDailyVote().execute({
      identity: this.#parts.identityOf(user),
      day: this.#todayOf(user),
      ambience,
      language: daily.language,
      optionId: daily.options[option]!.optionId,
      worldPrediction: daily.options.map(({ optionId }, at) => ({
        optionId,
        share: worldPrediction[at] ?? 0,
      })),
      underEighteen: await this.#underEighteen(user),
      timeZone: this.#timeZoneOf(user),
    });
    await this.#parts.votedAlone(this.#parts.identityOf(user), ambience, vote);
    this.#reminderOffers.set(user, offerReminder);
  }

  // The daily reminder

  async turnDownTheDailyReminder(user: string): Promise<void> {
    await this.#voteAlone(user, 'spicy', { worldPrediction: [50, 50], option: 0 });
    if (!this.#reminderOffers.get(user)) throw new Error(`${user} was not offered the reminder`);
    this.#reminderOffers.set(user, false);
  }

  async dailyReminderOfferedTo(user: string): Promise<boolean> {
    return this.#reminderOffers.get(this.#devices.get(user) ?? user) ?? false;
  }

  async acceptTheDailyReminder(user: string): Promise<void> {
    if (!this.#reminderOffers.get(user)) throw new Error(`${user} was not offered the reminder`);
    this.#reminderOffers.set(user, false);
    await this.#turnOnTheDailyReminder(user);
  }

  async dailyReminderOnFor(user: string): Promise<boolean> {
    const { on } = await new GetDailyReminderUseCase(this.#dailyReminders).execute({
      identity: this.#parts.identityOf(user),
    });
    return on;
  }

  async switchTheDailyReminderInSettings(user: string, on: boolean): Promise<void> {
    await this.#parts.ensureDevice(user);
    if (on) await this.#turnOnTheDailyReminder(user);
    else {
      await new TurnOffDailyReminderUseCase(this.#dailyReminders).execute({
        identity: this.#parts.identityOf(user),
      });
    }
  }

  async dailyReminderRefusalSeenBy(): Promise<DailyReminderRefusal | undefined> {
    throw new Error('Only the browser refuses the notices: the scenario must be @screen');
  }

  async untilTheHourIn(timeZone: string, hour: number): Promise<void> {
    const clock = this.#parts.clock;
    // To the next quarter of an hour, and on by quarters until the clock there strikes that hour.
    clock.advance(QUARTER_OF_AN_HOUR_MS - (clock.now().getTime() % QUARTER_OF_AN_HOUR_MS));
    while (!strikes(clock.now(), timeZone, hour)) clock.advance(QUARTER_OF_AN_HOUR_MS);
  }

  async noticesOf(user: string): Promise<readonly NoticeView[]> {
    const endpoint = this.#endpointOf(user);
    const notices: NoticeView[] = [];
    for (const { endpoint: to, question, league } of this.#notifier.sent()) {
      if (to === endpoint) {
        notices.push({ dilemmaId: await this.#dailyDilemmaAsking(question), league });
      }
    }
    return notices;
  }

  async deviceWithoutNotices(): Promise<void> {
    throw new Error('Only the browser refuses the notices: the scenario must be @screen');
  }

  /** The classic daily dilemma that asks that, in any language. */
  async #dailyDilemmaAsking(question: string): Promise<string> {
    for (const { ambience, dilemmaId } of this.#scheduled) {
      if (ambience !== 'classic') continue;
      const original = await this.#dilemmas.findById(dilemmaId);
      if (!original) continue;
      const english = await this.#dilemmas.findTranslation(
        { dilemmaId, version: original.version },
        'en',
      );
      if (original.text === question || english?.text === question) return dilemmaId;
    }
    throw new Error(`No daily dilemma asks "${question}"`);
  }

  async openTheLastNotice(user: string): Promise<void> {
    if ((await this.noticesOf(user)).length === 0) throw new Error(`${user} got no notice`);
    await new RecordDailyReminderOpenedUseCase(this.#dailyReminders).execute({
      identity: this.#parts.identityOf(user),
    });
  }

  /** As the browser of the device subscribes when the player allows the notices. */
  async #turnOnTheDailyReminder(user: string): Promise<void> {
    await new TurnOnDailyReminderUseCase(this.#dailyReminders).execute({
      identity: this.#parts.identityOf(user),
      subscription: {
        endpoint: this.#endpointOf(user),
        keys: { p256dh: 'TestP256dh', auth: 'TestAuth' },
      },
      timeZone: this.#timeZoneOf(user),
      language: this.#languages.get(user) ?? 'es',
    });
  }

  /** Where the push service of the browser of `user` takes their notices. */
  #endpointOf(user: string): string {
    return `https://push.example/${encodeURIComponent(this.#parts.identityOf(user))}`;
  }

  async tryToVoteTheDailyDilemma(user: string): Promise<void> {
    try {
      await this.voteTheDailyDilemma(user, { worldPrediction: [50, 50] });
    } catch (error) {
      if (!(error instanceof FirstAccessRequiredError)) throw error;
    }
  }

  async dailyResultSeenBy(user: string): Promise<DailyResultView | undefined> {
    const [classic] = await this.#dailyOf(user);
    const world = classic?.yours?.world;
    if (!world) return undefined;
    if (!world.shown) return { shown: false };
    return {
      shown: true,
      answers: world.answers,
      options: world.options.map(({ percentage }) => percentage),
      yourPercentage: world.yours.percentage,
      predictionPoints: world.yours.points,
    };
  }

  async shareTheDailyResult(user: string): Promise<void> {
    this.#cards.set(user, false);
  }

  async showTheVoteOnTheDailyCard(user: string): Promise<void> {
    this.#cards.set(user, true);
  }

  async dailyCardOf(user: string): Promise<DailyCardView | undefined> {
    const showsVote = this.#cards.get(user);
    if (showsVote === undefined) return undefined;
    const [classic] = await this.#dailyOf(user);
    const world = classic?.yours?.world;
    if (!classic || !world?.shown) return undefined;
    const voted = classic.options.findIndex(({ optionId }) => optionId === classic.yours?.optionId);
    return {
      dilemmaId: classic.dilemmaId,
      percentages: world.options.map(({ percentage }) => percentage),
      markedOption: showsVote ? voted : null,
      thoughtLike: showsVote ? world.yours.percentage : null,
      warnedOfTheVote: showsVote,
    };
  }

  async dailyVoteKeptOf(user: string): Promise<boolean> {
    const dilemmaId = this.#votedDilemmas.get(user) ?? (await this.dailyDilemmaOfToday('classic'));
    const votes = await this.#dailyVotes.findOf(this.#parts.identityOf(user));
    return votes.some((vote) => vote.dilemmaId === dilemmaId);
  }

  async untilMidnightIn(timeZone: string): Promise<void> {
    const now = this.#parts.clock.now();
    const midnight = startOfDay(addDays(dayOf(now, timeZone), 1), timeZone);
    this.#parts.clock.advance(midnight.getTime() - now.getTime());
  }

  // The daily dilemma widget: what the public route gives for the day and language of the visitor.

  async noClassicDilemmaToday(): Promise<void> {
    const today = dayOf(this.#parts.clock.now(), MADRID);
    this.#scheduled = this.#scheduled.filter(
      ({ day, ambience }) => !(day === today && ambience === 'classic'),
    );
    await this.#schedule.replace(this.#scheduled);
  }

  async visitorWithTheFirstAccessDone(): Promise<void> {
    await this.#parts.ensureDevice(VISITOR);
  }

  async seeTheWidget(embedding: WidgetEmbedding = {}, visitor = VISITOR): Promise<void> {
    const language = embedding.language ?? 'es';
    const shown = await new GetDailyClassicDilemmaUseCase(this.#dilemmas, this.#schedule).execute({
      day: this.#todayOf(visitor),
      language,
    });
    this.#widgets.set(visitor, { shown, language, source: embedding.source });
  }

  async widgetSeenBy(visitor = VISITOR): Promise<WidgetView> {
    const { shown } = this.#widgetOf(visitor);
    return {
      dilemmaId: shown && dailyIdOfText(shown.text),
      language: shown?.language ?? null,
      options: shown?.options.length ?? 0,
      // Anything beyond the question and its options.
      showsTheWorld:
        shown !== null &&
        Object.keys(shown).some((key) => !['language', 'text', 'options'].includes(key)),
      // The page of the widget always offers it when it has no dilemma to show.
      opensTheApp: shown === null,
    };
  }

  async chooseInTheWidget(option: number, visitor = VISITOR): Promise<void> {
    const { shown, language, source } = this.#widgetOf(visitor);
    if (!shown?.options[option]) {
      throw new Error(`The widget of ${visitor} has no option ${option}`);
    }
    // The link opens the app in the language of the widget, unless the device chose one.
    if (!this.#languages.has(visitor)) this.#languages.set(visitor, language);
    this.#fromTheWidget.set(visitor, { position: option + 1, language, source });
    await this.#parts.openTheAppFromALink(visitor);
  }

  async dailyVoteOpenedFromTheWidget(
    visitor = VISITOR,
  ): Promise<DailyVoteFromTheWidgetView | undefined> {
    const opened = this.#fromTheWidget.get(visitor);
    if (!opened) return undefined;
    try {
      await this.#parts.ensureDevice(visitor);
      await this.#parts.ensureFirstAccess(visitor);
    } catch (error) {
      // The app is at the first access, and comes back to the dilemma after it.
      if (error instanceof FirstAccessRequiredError) return undefined;
      throw error;
    }
    const classic = (await this.#dailyOf(visitor)).find(({ ambience }) => ambience === 'classic');
    if (!classic) return undefined;
    // The app chooses the option at that position, the same in every translation.
    const chosen = opened.position - 1;
    return {
      dilemmaId: classic.dilemmaId,
      chosen: classic.options[chosen] ? chosen : null,
      readyToPredict: classic.yours === null,
    };
  }

  async campaignSourceOfTheApp(visitor = VISITOR): Promise<string | undefined> {
    return this.#fromTheWidget.get(visitor)?.source;
  }

  async storedOnTheDeviceOf(): Promise<boolean> {
    throw new Error('Only the browser keeps what is stored: the scenario must be @screen');
  }

  async widgetLayoutSeenBy(): Promise<WidgetLayoutView> {
    throw new Error('Only the screen lays out the widget: the scenario must be @screen');
  }

  #widgetOf(visitor: string): {
    readonly shown: DailyClassicDilemmaOutput | null;
    readonly language: string;
    readonly source: string | undefined;
  } {
    const seen = this.#widgets.get(visitor);
    if (!seen) throw new Error(`${visitor} has seen no widget`);
    return seen;
  }

  async timePasses(ms: number): Promise<void> {
    this.#parts.clock.advance(ms);
  }

  async sweep(): Promise<void> {
    await new SweepLeaguesUseCase(
      this.#leagues,
      this.#days,
      this.#parts.clock,
      this.#parts.playedLeagueDays,
    ).execute();
    await new SendDailyRemindersUseCase(
      this.#dailyReminders,
      this.#dailyVotes,
      this.#schedule,
      this.#dilemmas,
      new LeaguesWaitingInGame(this.#listYourLeagues()),
      this.#notifier,
      this.#parts.clock,
    ).execute();
    await new ForgetEndedDailyVotesUseCase(this.#dailyVotes, this.#parts.clock).execute();
    await new PublishDailyWorldResultsUseCase(
      this.#schedule,
      this.#dilemmas,
      this.#world,
      this.#parts.clock,
    ).execute();
    await new ScoreWorldPointsUseCase(
      this.#dailyVotes,
      this.#dilemmas,
      this.#world,
      this.#parts.worldPoints,
      this.#parts.clock,
    ).execute();
    await new ForgetClosedWorldWeeksUseCase(this.#parts.worldPoints, this.#parts.clock).execute();
  }

  // The world ranking of the daily dilemma

  async worldPointsOfTheWeek({ ambience, week, players }: WorldPointsSetup): Promise<void> {
    const thisWeek = worldWeekOf(dayOf(this.#parts.clock.now(), MADRID));
    const monday = week === 'this' ? thisWeek : previousWeekOf(thisWeek);
    // Last week is over once it ended everywhere: on Monday, at noon UTC.
    const over = endsEverywhereOf(lastDayOf(monday)).getTime() - this.#parts.clock.now().getTime();
    if (week === 'last' && over > 0) this.#parts.clock.advance(over);
    for (const { user, points, nickname } of players) {
      const identity = user
        ? this.#parts.identityOf(user)
        : `TestWorldPlayer${++this.#worldPlayers}`;
      if (user) await this.#parts.ensureDevice(user);
      await this.#parts.worldPoints.keep(
        Array.from({ length: Math.ceil(points / MOST_POINTS_A_DAY) }, (_, at) => ({
          identity,
          day: addDays(monday, at),
          ambience,
          points: Math.min(MOST_POINTS_A_DAY, points - at * MOST_POINTS_A_DAY),
        })),
      );
      if (nickname) {
        await this.#parts.worldNicknames.save(
          WorldNickname.choose({ id: this.#ids.generate(), identity, nickname, avatar: AVATAR }),
        );
      }
    }
  }

  async worldSplitOfToday(ambience: DailyAmbience, firstShare: number): Promise<void> {
    const dilemmaId = await this.dailyDilemmaOfToday(ambience);
    const counted = [0, 1].map((position) =>
      [...this.#world.records().counts]
        .filter(([key]) => {
          const [id, , at] = JSON.parse(key) as [string, number, number];
          return id === dilemmaId && at === position;
        })
        .reduce((total, [, count]) => total + count, 0),
    );
    const wanted = [firstShare, 100 - firstShare];
    for (const position of [0, 1]) {
      const more = wanted[position]! - counted[position]!;
      if (more < 0) throw new Error(`Already ${counted[position]} answers to option ${position}`);
      for (let voter = 0; voter < more; voter++) {
        await this.#world.countVote(`TestWorldSplit${position}-${voter}`, {
          dilemmaId,
          version: 1,
          position,
        });
      }
    }
  }

  async endTodayEverywhere(): Promise<void> {
    const ends = endsEverywhereOf(dayOf(this.#parts.clock.now(), MADRID)).getTime();
    this.#parts.clock.advance(ends - HOUR_MS - this.#parts.clock.now().getTime());
    await this.sweep();
    this.#parts.clock.advance(HOUR_MS);
    await this.sweep();
  }

  async endTheWeekEverywhere(): Promise<void> {
    const week = worldWeekOf(dayOf(this.#parts.clock.now(), MADRID));
    const ends = endsEverywhereOf(lastDayOf(week)).getTime();
    this.#parts.clock.advance(ends - this.#parts.clock.now().getTime());
    await this.sweep();
  }

  async weeksPassSinceLastWeekEnded(weeks: number): Promise<void> {
    const lastWeek = previousWeekOf(worldWeekOf(dayOf(this.#parts.clock.now(), MADRID)));
    const at = endsEverywhereOf(lastDayOf(lastWeek)).getTime() + weeks * WEEK_MS;
    this.#parts.clock.advance(at - this.#parts.clock.now().getTime());
    await this.sweep();
  }

  async worldPointsKeptOf(user: string): Promise<readonly WorldPointsView[]> {
    return (await this.#parts.worldPoints.findOf(this.#parts.identityOf(user))).map(
      ({ day, ambience, points }) => ({ day, ambience, points }),
    );
  }

  async openTheWorldRanking(user: string, ambience: DailyAmbience = 'classic'): Promise<void> {
    await this.#parts.ensureDevice(user);
    this.#worldRankings.set(user, ambience);
  }

  async worldRankingSeenBy(user: string): Promise<WorldRankingView> {
    const underEighteen = await this.#underEighteen(user);
    const ranking = await this.#getWorldRanking().execute({
      identity: this.#parts.identityOf(user),
      day: this.#todayOf(user),
      ambience: this.#worldRankings.get(user) ?? 'classic',
      underEighteen,
    });
    return {
      ambiences: underEighteen ? ['classic'] : ['classic', 'spicy'],
      players: ranking.players,
      place: ranking.mine?.place,
      points: ranking.mine?.points,
      nickname: ranking.nickname && {
        nickname: ranking.nickname.nickname,
        avatar: writtenAvatarOf(ranking.nickname.avatar),
      },
      first: ranking.first.map(({ place, points, nickname }) => ({
        place,
        points,
        nickname: nickname?.nickname ?? null,
      })),
      lastWeek: ranking.lastWeek,
    };
  }

  async chooseTheWorldNickname(user: string, nickname: string): Promise<void> {
    await this.#parts.ensureDevice(user);
    await new ChooseWorldNicknameUseCase(this.#parts.worldNicknames, this.#ids).execute({
      identity: this.#parts.identityOf(user),
      nickname,
      avatar: avatarOf(NEW_LEAGUE_AVATAR),
    });
  }

  async reportTheWorldNickname(user: string, nickname: string): Promise<void> {
    const ranking = await this.#getWorldRanking().execute({
      identity: this.#parts.identityOf(user),
      day: this.#todayOf(user),
      ambience: 'classic',
      underEighteen: await this.#underEighteen(user),
    });
    const reported = ranking.first.find((place) => place.nickname?.nickname === nickname);
    if (!reported?.nickname) throw new Error(`${user} sees no world nickname ${nickname}`);
    await new ReportWorldNicknameUseCase(
      this.#parts.worldNicknames,
      this.#parts.worldNicknameReports,
      this.#parts.clock,
    ).execute({
      identity: this.#parts.identityOf(user),
      nicknameId: reported.nickname.id,
      reason: 'offensive',
      comment: null,
    });
  }

  async worldPredictionOfferedTo(member: string): Promise<boolean> {
    return this.#worldOffers.get(this.#devices.get(member) ?? member)?.offered ?? false;
  }

  async predictTheWorldAfterTheLeague(
    member: string,
    worldPrediction: readonly number[],
  ): Promise<void> {
    const offer = this.#worldOffers.get(this.#devices.get(member) ?? member);
    if (!offer?.offered) throw new Error(`${member} was not offered to predict the world`);
    const today = todayOf(await this.#viewOf(member), offer.ambience);
    await new PredictTheWorldUseCase(this.#dilemmas, this.#dailyVotes, this.#parts.clock).execute({
      identity: this.#deviceIdentityOf(member),
      day: offer.day,
      ambience: offer.ambience,
      worldPrediction: today.reading.options.map(({ optionId }, at) => ({
        optionId,
        share: worldPrediction[at] ?? 0,
      })),
    });
  }

  async canPredictTheWorldAfterTheLeague(member: string): Promise<boolean> {
    const today = todayOf(await this.#viewOf(member), 'classic');
    return this.#canPredictTheWorld(member, today.day, 'classic');
  }

  async worldPointsPendingToldTo(user: string): Promise<boolean> {
    // The result says it whenever the vote of the day predicted the world.
    const vote = (await this.#dailyVotes.findOf(this.#parts.identityOf(user))).find(
      (given) => given.day === this.#todayOf(user) && given.ambience === 'classic',
    );
    return vote?.worldPrediction != null;
  }

  #getWorldRanking(): GetWorldRankingUseCase {
    return new GetWorldRankingUseCase(
      this.#parts.worldPoints,
      this.#parts.worldNicknames,
      this.#dailyVotes,
      this.#dilemmas,
      this.#world,
      this.#parts.clock,
    );
  }

  async #canPredictTheWorld(
    member: string,
    day: string,
    ambience: DailyAmbience,
  ): Promise<boolean> {
    return new CanPredictTheWorldUseCase(this.#dailyVotes, this.#parts.clock).execute({
      identity: this.#deviceIdentityOf(member),
      day,
      ambience,
    });
  }

  // The leagues

  /** The league given last is the one the scenario speaks of. */
  async leagueOf({
    name,
    founder,
    members,
    dailyDilemmas = ['classic'],
  }: LeagueSetup): Promise<void> {
    await this.#parts.ensureDevice(founder);
    const { leagueId } = await this.#found().execute({
      identity: this.#parts.identityOf(founder),
      nickname: founder,
      avatar: AVATAR,
      name,
      dailyDilemmas,
      timeZone: MADRID,
    });
    this.#leagueIds.set(name, leagueId);
    this.#scenarioLeague = leagueId;
    this.#devices.set(founder, founder);
    for (const member of members) {
      await this.#parts.ensureDevice(member);
      await this.#join().execute({
        leagueId,
        identity: this.#parts.identityOf(member),
        nickname: member,
        avatar: AVATAR,
      });
      this.#devices.set(member, member);
    }
  }

  async leagueTimeZone(timeZone: string): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    if (league.timeZone !== timeZone) throw new Error(`The league is in ${league.timeZone}`);
  }

  async playTheDailyDilemmaWithTheLeague(user: string): Promise<void> {
    await this.#parts.ensureDevice(user);
    const [leagueId] = await this.#leagues.findIdsWith(this.#parts.identityOf(user));
    if (leagueId) this.#scenarioLeague ??= leagueId;
  }

  async createTheLeague(
    user: string,
    {
      name,
      nickname,
      dailyDilemmas,
    }: {
      readonly name: string;
      readonly nickname: string;
      readonly dailyDilemmas: readonly DailyAmbience[];
    },
  ): Promise<boolean> {
    await this.#parts.ensureFirstAccess(user);
    let leagueId: string;
    try {
      ({ leagueId } = await this.#found().execute({
        identity: this.#parts.identityOf(user),
        nickname,
        avatar: AVATAR,
        name,
        dailyDilemmas,
        timeZone: this.#timeZones.get(user) ?? MADRID,
      }));
    } catch (error) {
      if (error instanceof InvalidRoomSettingError) return false;
      throw error;
    }
    this.#leagueIds.set(name, leagueId);
    this.#scenarioLeague = leagueId;
    this.#devices.set(nickname, user);
    this.#invitations.set(user, {
      message: `${nickname} te invita a «${name}» en TheLever. Un dilema al día, a ver quién os conoce mejor`,
      link: `https://thelever.app/league/${leagueId}`,
    });
    return true;
  }

  async spicyLeagueLockedFor(user: string): Promise<boolean> {
    return this.#underEighteen(user);
  }

  async canChangeTheDailyDilemmasOfTheLeague(): Promise<boolean> {
    // Nothing changes the daily dilemmas of a league once founded.
    return false;
  }

  async dailyDilemmasOfTheLeagueSeenBy(member: string): Promise<readonly LeagueDailyDilemmaView[]> {
    const view = await this.#viewOf(member);
    return view.today.map(({ ambience, dilemma, yourAnswer }) => ({
      ambience,
      dilemmaId: dilemma.dilemmaId,
      yourTurn: yourAnswer === null,
    }));
  }

  async leagueInvitationSharedBy(user: string): Promise<SharedLink | undefined> {
    return this.#invitations.get(user);
  }

  async membersOfTheLeague(name: string): Promise<readonly string[]> {
    const leagueId = this.#leagueIds.get(name);
    const league = leagueId && (await this.#leagues.findById(leagueId));
    return league ? league.members.map(({ nickname }) => nickname) : [];
  }

  async nicknameInTheLeague(user: string, name: string): Promise<string | undefined> {
    const leagueId = this.#leagueIds.get(name);
    const league = leagueId && (await this.#leagues.findById(leagueId));
    return (league && league.memberOf(this.#parts.identityOf(user))?.nickname) || undefined;
  }

  async leaguesOnTheHome(user: string): Promise<readonly string[]> {
    const yours = await this.#listYourLeagues().execute({
      identity: this.#parts.identityOf(user),
    });
    return yours.map(({ name }) => name);
  }

  async founderOfTheLeague(name: string): Promise<string | undefined> {
    const leagueId = this.#leagueIds.get(name);
    const league = leagueId && (await this.#leagues.findById(leagueId));
    return league ? league.members.find(({ id }) => id === league.founderId)?.nickname : undefined;
  }

  async openTheLeagueLink(user: string): Promise<void> {
    await this.#openLink(user, this.#scenarioLeague ?? 'TestUnknownLeague');
  }

  async openAnUnknownLeagueLink(user: string): Promise<void> {
    await this.#openLink(user, 'TestUnknownLeague');
  }

  async leagueMembersSeenBy(user: string): Promise<readonly string[]> {
    return this.#previewMembers.get(user) ?? [];
  }

  async joinTheLeague(user: string, nickname: string): Promise<void> {
    const refusal = this.#refusals.get(user);
    if (refusal === 'adults' || refusal === 'gone' || refusal === 'taken-out') return;
    try {
      await this.#join().execute({
        leagueId: this.#scenarioLeague!,
        identity: this.#parts.identityOf(user),
        nickname,
        avatar: AVATAR,
      });
      this.#devices.set(nickname, user);
    } catch (error) {
      if (error instanceof NicknameInTheLeagueError) this.#refusals.set(user, 'nickname-taken');
      else if (error instanceof LeagueFullError) this.#refusals.set(user, 'full');
      else if (error instanceof TakenOutOfTheLeagueError) this.#refusals.set(user, 'taken-out');
      else throw error;
    }
  }

  async changeTheLeagueProfile(member: string, nickname: string): Promise<boolean> {
    try {
      await new ChangeLeagueProfileUseCase(this.#leagues).execute({
        leagueId: this.#scenarioLeague!,
        identity: this.#deviceIdentityOf(member),
        nickname,
        avatar: avatarOf(NEW_LEAGUE_AVATAR),
      });
    } catch (error) {
      if (error instanceof NicknameInTheLeagueError) return false;
      throw error;
    }
    this.#devices.set(nickname, this.#devices.get(member) ?? member);
    return true;
  }

  async leagueMemberAvatarSeenBy(viewer: string, member: string): Promise<string | undefined> {
    const view = await this.#viewOf(viewer);
    const avatar = view.members.find(({ nickname }) => nickname === member)?.avatar;
    return avatar && `${avatar.face}/${avatar.hair}/${avatar.color}`;
  }

  async leagueRefusalSeenBy(user: string): Promise<LeagueRefusal | undefined> {
    return this.#refusals.get(user);
  }

  async joinTheLeagueOn(member: string, weekday: number): Promise<void> {
    await this.#parts.ensureDevice(member);
    const leagueId = this.#scenarioLeague!;
    await this.#join().execute({
      leagueId,
      identity: this.#parts.identityOf(member),
      nickname: member,
      avatar: AVATAR,
    });
    this.#devices.set(member, member);
    const league = await this.#leagueOfTheScenario();
    const joinedAt = startOfDay(this.#weekdayOf(league.timeZone, weekday), league.timeZone);
    const snapshot = league.toSnapshot();
    await this.#leagues.save(
      League.fromSnapshot({
        ...snapshot,
        members: snapshot.members.map((each) =>
          each.nickname === member ? { ...each, joinedAt } : each,
        ),
      }),
    );
  }

  async memberJoinsTheLeague(member: string): Promise<void> {
    await this.#parts.ensureDevice(member);
    await this.#join().execute({
      leagueId: this.#scenarioLeague!,
      identity: this.#parts.identityOf(member),
      nickname: member,
      avatar: AVATAR,
    });
    this.#devices.set(member, member);
  }

  async openTheLeague(member: string, name?: string): Promise<void> {
    await this.#viewOf(member, name);
  }

  async openTheLeagueFromTheHome(member: string): Promise<void> {
    await this.#viewOf(member);
  }

  /** The clock moves to that day, if it is not today, in the morning of the league. */
  async openTheLeagueOn(member: string, weekday: number): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const now = this.#parts.clock.now();
    const today = dayOf(now, league.timeZone);
    const day = this.#weekdayOf(league.timeZone, weekday);
    const target = day < today ? addDays(day, 7) : day;
    if (target > today) {
      const morning = startOfDay(target, league.timeZone).getTime() + MORNING_MS;
      this.#parts.clock.advance(morning - now.getTime());
    }
    await this.#viewOf(member);
  }

  /** What the league says of each daily dilemma today: whether answered, and who to predict. */
  async leagueHomeSeenBy(member: string): Promise<LeagueHomeView | undefined> {
    const view = await this.#viewOf(member);
    return {
      today: view.today.map(({ ambience, yourAnswer, toPredict, reveal }) => ({
        ambience,
        offers:
          reveal?.final || (yourAnswer && toPredict.length === 0)
            ? 'reveal'
            : yourAnswer
              ? 'predict'
              : 'answer',
      })),
      noDailyDilemma: view.today.length === 0,
      ranking: rankingLines(view, view.week.ranking),
      mentalists: view.lastWeek.justClosed
        ? view.lastWeek.ranking
            .filter(({ mentalist }) => mentalist)
            .map(({ playerId }) => nicknamesOf(view)(playerId))
        : [],
    };
  }

  async leaveTheLeagueReveal(member: string): Promise<void> {
    // The league has no screens here: what the member sees next is read from the league again.
    await this.#viewOf(member);
  }

  /** The daily dilemma of today the member has not answered yet, if any. */
  async goOnFromTheLeagueReveal(member: string): Promise<DailyAmbience | undefined> {
    const view = await this.#viewOf(member);
    return view.today.find(({ yourAnswer }) => yourAnswer === null)?.ambience;
  }

  async openTheClosedLeagueDay(member: string): Promise<void> {
    await this.#viewOf(member);
  }

  async startTheLeagueDay(member: string, name?: string): Promise<void> {
    await this.#viewOf(member, name);
  }

  async predictedInTheLeagueBy(member: string): Promise<readonly string[]> {
    const view = await this.#viewOf(member);
    return (await this.#othersPlaying(member, view, todayOf(view))).map(({ nickname }) => nickname);
  }

  /**
   * The others whose vote the member predicts on a daily dilemma of today. The application says it:
   * an answer that predicts each one, with a vote that is not of the dilemma, is refused for the
   * vote if they play and for the player if they do not, and so none is taken.
   */
  async #othersPlaying(
    member: string,
    view: LeagueView,
    today: LeagueTodayView,
  ): Promise<LeagueView['members']> {
    const playing: LeagueView['members'][number][] = [];
    for (const other of view.members) {
      if (other.memberId === view.youId) continue;
      const refusal = await this.#answer()
        .execute({
          leagueId: view.leagueId,
          identity: this.#deviceIdentityOf(member),
          ambience: today.ambience,
          optionId: today.dilemma.optionIds[1]!,
          votePredictions: [{ playerId: other.memberId, vote: 'TestNoOption' }],
        })
        .then(
          () => undefined,
          (error: unknown) => error,
        );
      if (refusal instanceof OptionNotInDilemmaError) playing.push(other);
      else if (!(refusal instanceof PlayerNotPredictableError)) throw refusal;
    }
    return playing;
  }

  async votesInTheLeague(member: string): Promise<boolean> {
    return (await this.#viewOf(member)).today[0]?.yourVoteOfTheDay === null;
  }

  async answerTheLeagueDay(
    member: string,
    name?: string,
    ambience: DailyAmbience = 'classic',
  ): Promise<void> {
    const view = await this.#viewOf(member, name);
    const today = todayOf(view, ambience);
    await this.#answer().execute({
      leagueId: view.leagueId,
      identity: this.#deviceIdentityOf(member),
      ambience: today.ambience,
      optionId: today.yourVoteOfTheDay === null ? today.dilemma.optionIds[1]! : null,
      votePredictions: (await this.#othersPlaying(member, view, today)).map(({ memberId }) => ({
        playerId: memberId,
        vote: today.dilemma.optionIds[1]!,
      })),
    });
    // As the route of the answer does after it, with the clock and the language of the device.
    const device = this.#devices.get(member) ?? member;
    const { offerReminder } = await new OfferDailyReminderUseCase(this.#dailyReminders).execute({
      identity: this.#deviceIdentityOf(member),
      timeZone: this.#timeZoneOf(device),
      language: 'es',
    });
    this.#reminderOffers.set(device, offerReminder);
    // As the screen asks once the answer is given.
    this.#worldOffers.set(device, {
      day: today.day,
      ambience: today.ambience,
      offered: await this.#canPredictTheWorld(member, today.day, today.ambience),
    });
    this.#memberIds.set(member, view.youId);
    if (view.leagueId === this.#scenarioLeague) {
      this.#firstAnsweredDay ??= today.day;
      this.#lastAnsweredDay = today.day;
    }
  }

  async toPredictInTheLeagueBy(member: string): Promise<readonly string[]> {
    const view = await this.#viewOf(member);
    return todayOf(view).toPredict.map(nicknamesOf(view));
  }

  async predictWhoJoinedTheLeague(member: string): Promise<void> {
    const view = await this.#viewOf(member);
    const today = todayOf(view);
    await new PredictLeagueDayUseCase(this.#leagues, this.#days, this.#parts.clock).execute({
      leagueId: view.leagueId,
      identity: this.#deviceIdentityOf(member),
      day: today.day,
      ambience: today.ambience,
      votePredictions: today.toPredict.map((playerId) => ({
        playerId,
        vote: today.dilemma.optionIds[1]!,
      })),
    });
  }

  async leagueVoteOf(member: string): Promise<number | undefined> {
    const today = (await this.#viewOf(member)).today[0];
    const vote = today?.yourAnswer?.vote;
    return vote === undefined ? undefined : today!.dilemma.optionIds.indexOf(vote);
  }

  async canChangeTheLeagueAnswer(member: string): Promise<boolean> {
    try {
      await this.answerTheLeagueDay(member);
      return true;
    } catch (error) {
      if (error instanceof AlreadyAnsweredTheDayError) return false;
      throw error;
    }
  }

  async leagueDaySeenBy(member: string): Promise<LeagueDayView | undefined> {
    const view = await this.#viewOf(member);
    this.#lastViewer = member;
    const [today] = view.today;
    if (!today) return undefined;
    const nicknameOf = nicknamesOf(view);
    return {
      leagueName: view.name,
      dilemmaId: today.dilemma.dilemmaId,
      answered: today.answered.map(nicknameOf),
      missing: today.missing.map(nicknameOf),
    };
  }

  async answerOfTheLeagueSeen(other: string): Promise<string | null> {
    const view = await this.#viewOf(this.#lastViewer ?? other);
    const memberId = view.members.find(({ nickname }) => nickname === other)?.memberId;
    if (memberId === view.youId) return view.today[0]?.yourAnswer?.vote ?? null;
    return view.today[0]?.reveal?.votes.find((vote) => vote.memberId === memberId)?.vote ?? null;
  }

  async reportTheLeagueDilemma(member: string, reason: ReportReason): Promise<ReportedDilemma> {
    const view = await this.#viewOf(member);
    const today = todayOf(view);
    this.#parts.teachModeration(today.dilemma.dilemmaId, today.reading.text);
    await new ReportLeagueDilemmaUseCase(
      this.#leagues,
      this.#days,
      this.#dailyDilemmas(),
      this.#parts.clock,
      this.#parts.dilemmaReports,
    ).execute({
      leagueId: view.leagueId,
      identity: this.#deviceIdentityOf(member),
      ambience: today.ambience,
      reason,
      language: 'es',
    });
    return { dilemmaId: today.dilemma.dilemmaId, text: today.reading.text };
  }

  async canReportTheLeagueDilemma(member: string): Promise<boolean> {
    return (await this.#viewOf(member)).today[0]?.reported === false;
  }

  async othersKnowingOfTheLeagueReport(reporter: string): Promise<readonly string[]> {
    const league = await this.#leagueOfTheScenario();
    const knowing: string[] = [];
    for (const { nickname } of league.members) {
      if (nickname === reporter) continue;
      if ((await this.#viewOf(nickname)).today[0]?.reported) knowing.push(nickname);
    }
    return knowing;
  }

  async tellTheLeague(member: string): Promise<void> {
    const view = await this.#viewOf(member);
    const missing = (view.today[0]?.missing ?? []).map(nicknamesOf(view));
    const names =
      missing.length > 1
        ? `${missing.slice(0, -1).join(', ')} y ${missing.at(-1)}`
        : missing.join('');
    this.#reminders.set(member, {
      message: `Faltan ${names} por el dilema de hoy en «${view.name}»`,
      link: `https://thelever.app/league/${view.leagueId}`,
    });
  }

  async leagueReminderSharedBy(member: string): Promise<SharedLink | undefined> {
    return this.#reminders.get(member);
  }

  async leagueDayClosed(): Promise<boolean> {
    const league = await this.#leagueOfTheScenario();
    await this.#viewOf(this.#founderNicknameOf(league));
    const day = await this.#days.find(
      league.id,
      this.#lastAnsweredDay ?? dayOf(this.#parts.clock.now(), league.timeZone),
      league.dailyDilemmas[0]!,
    );
    return day?.closedAt !== null && day?.closedAt !== undefined;
  }

  async untilTheLeagueDayCloses(): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    await this.untilMidnightIn(league.timeZone);
  }

  async answerCountsInTheClosedLeagueDay(member: string): Promise<boolean> {
    const league = await this.#leagueOfTheScenario();
    const closed = this.#lastAnsweredDay;
    if (!closed) throw new Error('Nobody answered in the league of the scenario');
    try {
      await this.answerTheLeagueDay(member);
    } catch (error) {
      if (!(error instanceof LeagueDayClosedError)) throw error;
    }
    const day = await this.#days.find(league.id, closed, league.dailyDilemmas[0]!);
    const memberId = league.members.find(({ nickname }) => nickname === member)?.id;
    return memberId !== undefined && day?.answerOf(memberId) != null;
  }

  async revealOfTheLeagueDay(
    member?: string,
    ambience?: DailyAmbience,
  ): Promise<LeagueRevealView | undefined> {
    const league = await this.#leagueOfTheScenario();
    const view = await this.#viewOf(member ?? this.#founderNicknameOf(league));
    const today = view.today.find((each) => each.ambience === (ambience ?? each.ambience));
    const reveal =
      today?.reveal ??
      (ambience === undefined && !today?.yourAnswer ? view.previous[0] : undefined);
    if (!reveal) return undefined;
    const nicknameOf = nicknamesOf(view);
    const votes = new Map(reveal.votes.map(({ memberId, vote }) => [memberId, vote]));
    const locked =
      today?.reveal === reveal && !reveal.final
        ? today.toPredict.filter((memberId) => today.answered.includes(memberId))
        : [];
    return {
      final: reveal.final,
      locked: locked.map(nicknameOf),
      voted: reveal.votes.map(({ memberId }) => nicknameOf(memberId)),
      guesses: reveal.votePredictions.map(({ memberId, playerId, vote }) => ({
        by: nicknameOf(memberId),
        about: nicknameOf(playerId),
        right: votes.get(playerId) === vote,
      })),
      yourPoints: reveal.points.find(({ memberId }) => memberId === view.youId)?.points ?? null,
      showsTheWorld: 'world' in reveal.reading,
    };
  }

  async inactiveInTheLeague(member: string, days: number): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const snapshot = league.toSnapshot();
    const joinedAt = new Date(this.#parts.clock.now().getTime() - days * 24 * 60 * 60 * 1000);
    await this.#leagues.save(
      League.fromSnapshot({
        ...snapshot,
        members: snapshot.members.map((each) =>
          each.nickname === member ? { ...each, joinedAt, lastAnsweredOn: null } : each,
        ),
      }),
    );
  }

  async pointsInTheLeague(
    member: string,
    weekday: number,
    points: number,
    ambience?: DailyAmbience,
  ): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const memberId = league.members.find(({ nickname }) => nickname === member)?.id;
    if (!memberId) throw new Error(`${member} is not in the league`);
    const day = this.#weekdayOf(league.timeZone, weekday);
    const played = ambience ?? league.dailyDilemmas[0]!;
    const kept = (await this.#days.find(league.id, day, played))?.toSnapshot();
    await this.#days.save(
      LeagueDay.fromSnapshot({
        leagueId: league.id,
        day,
        ambience: played,
        timeZone: league.timeZone,
        dilemma: kept?.dilemma ?? {
          dilemmaId: dailyIdOf(played, day),
          version: 1,
          optionIds: [`${dailyIdOf(played, day)}-a`, `${dailyIdOf(played, day)}-b`],
        },
        answers: [],
        closedAt: startOfDay(addDays(day, 1), league.timeZone),
        points: [...(kept?.points ?? []), { memberId, points }],
        tally: kept?.tally ?? { votes: [], hits: [] },
        didNotAnswer: [],
        reportedBy: [],
        version: (kept?.version ?? 0) + 1,
      }),
    );
  }

  async weeklyRankingSeenBy(member: string): Promise<readonly RankingLineView[]> {
    const view = await this.#viewOf(member);
    return rankingLines(view, view.week.ranking);
  }

  async lastWeekRankingSeenBy(member: string): Promise<readonly RankingLineView[]> {
    const view = await this.#viewOf(member);
    return rankingLines(view, view.lastWeek.ranking);
  }

  async mentalistsOfTheWeekSeenBy(member: string): Promise<readonly string[]> {
    const view = await this.#viewOf(member);
    return view.lastWeek.ranking
      .filter(({ mentalist }) => mentalist)
      .map(({ playerId }) => nicknamesOf(view)(playerId));
  }

  async weekVotedInTheLeague(sides: Readonly<Record<string, readonly WeekSide[]>>): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const played = league.dailyDilemmas[0]!;
    const memberIdOf = (nickname: string) => {
      const memberId = league.members.find((member) => member.nickname === nickname)?.id;
      if (!memberId) throw new Error(`${nickname} is not in the league`);
      return memberId;
    };
    const weekdays = Math.max(...Object.values(sides).map(({ length }) => length));
    for (let weekday = 0; weekday < weekdays; weekday++) {
      const day = this.#weekdayOf(league.timeZone, weekday);
      const voted = Object.entries(sides).flatMap(([nickname, each]) => {
        const side = each[weekday];
        return side ? [{ memberId: memberIdOf(nickname), side }] : [];
      });
      await this.#days.save(
        LeagueDay.fromSnapshot({
          leagueId: league.id,
          day,
          ambience: played,
          timeZone: league.timeZone,
          dilemma: {
            dilemmaId: dailyIdOf(played, day),
            version: 1,
            optionIds: [`${dailyIdOf(played, day)}-a`, `${dailyIdOf(played, day)}-b`],
          },
          answers: [],
          closedAt: startOfDay(addDays(day, 1), league.timeZone),
          points: voted.map(({ memberId }) => ({ memberId, points: 0 })),
          tally: {
            votes: voted.map(({ memberId, side }) => ({
              memberId,
              minority: side === 'minority',
              majority: side === 'majority',
            })),
            hits: [],
          },
          didNotAnswer: [],
          reportedBy: [],
          version: 1,
        }),
      );
    }
  }

  async titlesOfTheWeekSeenBy(member: string): Promise<readonly WeekTitleView[]> {
    const view = await this.#viewOf(member);
    const nicknameOf = nicknamesOf(view);
    return view.lastWeek.titles.map(({ title, winners }) => ({
      title,
      members: winners.flatMap(({ playerIds }) => playerIds.map(nicknameOf)),
      count: winners[0]!.count,
      of: winners[0]!.of,
    }));
  }

  async untilTheWeekCloses(): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const now = this.#parts.clock.now();
    const { sunday } = weekOf(dayOf(now, league.timeZone));
    const monday = startOfDay(addDays(sunday, 1), league.timeZone);
    this.#parts.clock.advance(monday.getTime() - now.getTime());
  }

  async shareTheMentalistOfTheWeek(member: string): Promise<void> {
    const view = await this.#viewOf(member);
    this.#mentalistCards.set(member, {
      league: view.name,
      mentalists: view.lastWeek.ranking
        .filter(({ mentalist }) => mentalist)
        .map(({ playerId }) => nicknamesOf(view)(playerId)),
      ranking: rankingLines(view, view.lastWeek.ranking),
      showsVotes: false,
    });
  }

  async mentalistCardOf(member: string): Promise<MentalistCardView | undefined> {
    return this.#mentalistCards.get(member);
  }

  async leaveTheLeague(member: string): Promise<void> {
    await this.#leave().execute({
      leagueId: this.#scenarioLeague!,
      identity: this.#deviceIdentityOf(member),
    });
  }

  /** Leaving it with nobody else in it deletes it. */
  async deleteTheLeague(member: string): Promise<void> {
    const { members } = await this.#leagueOfTheScenario();
    if (members.length > 1) throw new Error(`${member} is not the only one in the league`);
    await this.leaveTheLeague(member);
  }

  async restInTheLeague(member: string): Promise<void> {
    await new RestInLeagueUseCase(this.#leagues).execute({
      leagueId: this.#scenarioLeague!,
      identity: this.#deviceIdentityOf(member),
    });
  }

  async restsInTheLeague(member: string): Promise<boolean> {
    const view = await this.#viewOf(member);
    return view.members.find(({ memberId }) => memberId === view.youId)?.resting ?? false;
  }

  async restingLeaguesOnTheHome(user: string): Promise<readonly string[]> {
    const yours = await this.#listYourLeagues().execute({
      identity: this.#deviceIdentityOf(user),
    });
    return yours.filter(({ resting }) => resting).map(({ name }) => name);
  }

  leagueWaitingFor(user: string): Promise<string | undefined> {
    return new LeaguesWaitingInGame(this.#listYourLeagues()).waitingFor(
      this.#deviceIdentityOf(user),
    );
  }

  async leagueAnswerKeptOf(member: string): Promise<boolean> {
    const memberId = this.#memberIds.get(member);
    const leagueId = this.#scenarioLeague;
    if (!memberId || !leagueId) return false;
    const league = await this.#leagues.findById(leagueId);
    if (!league) return false;
    const day = await this.#days.find(
      leagueId,
      dayOf(this.#parts.clock.now(), league.timeZone),
      league.dailyDilemmas[0]!,
    );
    return day?.answerOf(memberId) != null;
  }

  async takeOutOfTheLeague(founder: string, member: string): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const memberId = league.members.find(({ nickname }) => nickname === member)?.id;
    if (!memberId) throw new Error(`${member} is not in the league`);
    await new TakeOutOfLeagueUseCase(this.#leagues, this.#usage).execute({
      leagueId: league.id,
      identity: this.#deviceIdentityOf(founder),
      memberId,
    });
  }

  async bringBackToTheLeague(founder: string, member: string): Promise<void> {
    const league = await this.#leagueOfTheScenario();
    const memberId = league.takenOut.find(({ nickname }) => nickname === member)?.id;
    if (!memberId) throw new Error(`${member} was not taken out`);
    await new BringBackToLeagueUseCase(this.#leagues, this.#usage).execute({
      leagueId: league.id,
      identity: this.#deviceIdentityOf(founder),
      memberId,
    });
  }

  async takenOutOfTheLeagueBy(member: string): Promise<string | undefined> {
    const league = await this.#leagueOfTheScenario();
    await this.#openLink(this.#devices.get(member) ?? member, league.id);
    return this.#refusals.get(this.#devices.get(member) ?? member) === 'taken-out'
      ? this.#founderNicknameOf(league)
      : undefined;
  }

  async canManageTheLeague(member: string): Promise<boolean> {
    const view = await this.#viewOf(member);
    return view.founderId === view.youId;
  }

  async keptOfTheLeagueDay(): Promise<
    { readonly answers: number; readonly points: number; readonly titles: number } | undefined
  > {
    const league = await this.#leagueOfTheScenario();
    const day =
      this.#firstAnsweredDay &&
      (await this.#days.find(league.id, this.#firstAnsweredDay, league.dailyDilemmas[0]!));
    if (!day) return undefined;
    return {
      answers: day.answeredMemberIds.length,
      points: day.points?.size ?? 0,
      titles: day.tally?.votes.length ?? 0,
    };
  }

  // What the driver keeps of each device

  #newWorld(): InMemoryWorldResultRepository {
    return new InMemoryWorldResultRepository(
      async (id) => (await this.#dilemmas.findById(id))?.version,
    );
  }

  #todayOf(user: string): string {
    return dayOf(this.#parts.clock.now(), this.#timeZoneOf(user));
  }

  #timeZoneOf(user: string): string {
    return this.#timeZones.get(user) ?? MADRID;
  }

  async #underEighteen(user: string): Promise<boolean> {
    return (await this.#parts.seals.sealFor(this.#parts.identityOf(user))).underEighteen;
  }

  async #dailyOf(user: string): Promise<DailyDilemmaOutput[]> {
    return new GetDailyDilemmasUseCase(
      this.#dilemmas,
      this.#schedule,
      this.#dailyVotes,
      this.#world,
      this.#parts.clock,
    ).execute({
      identity: this.#parts.identityOf(user),
      day: this.#todayOf(user),
      language: this.#languages.get(user) ?? 'es',
      underEighteen: await this.#underEighteen(user),
    });
  }

  #castDailyVote(): CastDailyVoteUseCase {
    return new CastDailyVoteUseCase(
      this.#dilemmas,
      this.#schedule,
      this.#dailyVotes,
      this.#world,
      this.#parts.clock,
      this.#dailyReminders,
    );
  }

  #dailyDilemmas(): DilemmasDailyDilemmas {
    return new DilemmasDailyDilemmas({
      findScheduled: new FindScheduledDailyDilemmaUseCase(this.#dilemmas, this.#schedule),
      findVote: new FindDailyVoteUseCase(this.#dailyVotes),
      read: new ReadDailyDilemmaUseCase(this.#dilemmas),
      cast: this.#castDailyVote(),
    });
  }

  #found(): FoundLeagueUseCase {
    return new FoundLeagueUseCase(
      this.#leagues,
      this.#linkIds,
      this.#ids,
      this.#parts.clock,
      this.#parts.seals,
      this.#usage,
    );
  }

  #join(): JoinLeagueUseCase {
    return new JoinLeagueUseCase(
      this.#leagues,
      this.#ids,
      this.#parts.clock,
      this.#parts.seals,
      this.#usage,
    );
  }

  #answer(): AnswerLeagueDayUseCase {
    return new AnswerLeagueDayUseCase(
      this.#leagues,
      this.#days,
      this.#dailyDilemmas(),
      this.#parts.clock,
      this.#parts.seals,
      this.#usage,
    );
  }

  #listYourLeagues(): ListYourLeaguesUseCase {
    return new ListYourLeaguesUseCase(
      this.#leagues,
      this.#days,
      this.#dailyDilemmas(),
      this.#parts.clock,
    );
  }

  #leave(): LeaveLeagueUseCase {
    return new LeaveLeagueUseCase(this.#leagues, this.#days, this.#parts.clock, this.#usage);
  }

  async #openLink(user: string, leagueId: string): Promise<void> {
    this.#refusals.delete(user);
    this.#previewMembers.delete(user);
    try {
      await this.#parts.ensureDevice(user);
      await this.#parts.ensureFirstAccess(user);
      const preview = await new GetLeaguePreviewUseCase(this.#leagues, this.#parts.seals).execute({
        leagueId,
        identity: this.#parts.identityOf(user),
      });
      this.#previewMembers.set(
        user,
        preview.members.map(({ nickname }) => nickname),
      );
      if (preview.takenOut) this.#refusals.set(user, 'taken-out');
      else if (preview.full && !preview.member) this.#refusals.set(user, 'full');
    } catch (error) {
      if (error instanceof LeagueNotFoundError) this.#refusals.set(user, 'gone');
      else if (error instanceof AdultsOnlyLeagueError) this.#refusals.set(user, 'adults');
      else if (!(error instanceof FirstAccessRequiredError)) throw error;
    }
  }

  async #leagueOfTheScenario(): Promise<League> {
    const league = this.#scenarioLeague && (await this.#leagues.findById(this.#scenarioLeague));
    if (!league) throw new Error('The scenario has no league');
    return league;
  }

  #founderNicknameOf(league: League): string {
    return league.members.find(({ id }) => id === league.founderId)?.nickname ?? 'Ana';
  }

  #deviceIdentityOf(member: string): string {
    return this.#parts.identityOf(this.#devices.get(member) ?? member);
  }

  /** The day of this week of the clock, from Monday (0), in that time zone. */
  #weekdayOf(timeZone: string, weekday: number): string {
    return addDays(weekOf(dayOf(this.#parts.clock.now(), timeZone)).monday, weekday);
  }

  /** The likes of the reveals of the leagues; none of the scenarios reads them across contexts. */
  readonly #likes = new InMemoryDilemmaLikes();

  async #viewOf(member: string, name?: string): Promise<LeagueView> {
    const identity = this.#deviceIdentityOf(member);
    const leagueId =
      (name && this.#leagueIds.get(name)) ??
      (await this.#leagueIdOf(identity)) ??
      this.#scenarioLeague;
    if (!leagueId) throw new Error(`${member} is in no league`);
    return new GetLeagueUseCase(
      this.#leagues,
      this.#days,
      this.#dailyDilemmas(),
      this.#parts.clock,
      this.#likes,
    ).execute({
      leagueId,
      identity,
      language: 'es',
    });
  }

  /** The league of the scenario if the device is in it, or its first league. */
  async #leagueIdOf(identity: string): Promise<string | undefined> {
    const ids = await this.#leagues.findIdsWith(identity);
    if (this.#scenarioLeague && ids.includes(this.#scenarioLeague)) return this.#scenarioLeague;
    return ids[0];
  }
}

/** Today's daily dilemma of that ambience the league plays, the first one unless said. */
function todayOf(view: LeagueView, ambience?: DailyAmbience): LeagueTodayView {
  const today = view.today.find((each) => each.ambience === (ambience ?? each.ambience));
  if (!today) throw new Error(`No ${ambience ?? ''} daily dilemma in the league today`);
  return today;
}

function nicknamesOf(view: LeagueView): (memberId: string) => string {
  const nicknames = new Map(
    [...view.members, ...view.takenOut].map(({ memberId, nickname }) => [memberId, nickname]),
  );
  return (memberId) => nicknames.get(memberId) ?? memberId;
}

function rankingLines(view: LeagueView, ranking: LeagueView['week']['ranking']): RankingLineView[] {
  const nicknameOf = nicknamesOf(view);
  return ranking.map(({ playerId, points }) => ({ nickname: nicknameOf(playerId), points }));
}

/** Whether the clock of that time zone shows that hour, on the hour, at that instant. */
function strikes(at: Date, timeZone: string, hour: number): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return value('hour') === hour && value('minute') === 0;
}
