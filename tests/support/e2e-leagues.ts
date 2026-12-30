import {
  type DatabaseClient,
  PostgresDailySchedule,
  PostgresDilemmaRepository,
  PostgresLeagueDayRepository,
  PostgresLeagueRepository,
  PostgresWorldNicknameRepository,
  PostgresWorldPointsRepository,
} from '@thelever-app/db';
import {
  lastDayOf,
  previousWeekOf,
  weekOf as worldWeekOf,
  WorldNickname,
} from '@thelever-app/dilemmas';
import { randomUUID } from 'node:crypto';
import {
  addDays,
  dayOf,
  League,
  LeagueDay,
  type LeagueDayAnswer,
  startOfDay,
  weekOf,
} from '@thelever-app/game';
import type { Locator, Page } from 'playwright';
import type {
  DailyAmbience,
  DailyCardView,
  DailyDilemmaView,
  DailyReminderRefusal,
  DailyResultView,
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
  SharedMessage,
  WeekSide,
  WeekTitleView,
  WorldPointsSetup,
  WorldPointsView,
  WorldRankingView,
} from './driver.ts';
import {
  chooseAvatarIn,
  spanish,
  steady,
  templateOf,
  unanchored,
  waitUntil,
  waitUntilAsync,
} from './e2e-driver.ts';
import { NEW_LEAGUE_AVATAR } from './driver.ts';
import type { E2eStack } from './e2e-stack.ts';
import { OPTION_TEXTS, TEST_DILEMMAS, testTextIn } from './test-catalog.ts';

/** The browser of a device, as the daily dilemma and the leagues use it. */
export interface DeviceScreen {
  readonly page: Page;
  /** What the page shared through the share sheet of the phone, in order. */
  readonly shares: readonly { readonly text: string; readonly url: string }[];
}

/** What the e2e driver lends to the daily dilemma and the leagues. */
export interface E2eLeaguesParts {
  readonly stack: E2eStack;
  /**
   * The browser of `user`, where they finished the first access as an adult unless the scenario
   * brought them in otherwise, with the share sheet of a phone.
   */
  readonly screenOf: (user: string) => Promise<DeviceScreen>;
  /** The identity the device of `user` signed in with. */
  readonly identityOf: (user: string) => Promise<string>;
  readonly withDatabase: <T>(work: (db: DatabaseClient) => Promise<T>) => Promise<T>;
  /** The scenario reported something, so Moderation is cleared after it. */
  readonly moderated: () => void;
}

/**
 * Test data: the daily dilemmas the scenarios schedule, from the test catalog of the run, two
 * options each (OPTION_TEXTS): a classic one suitable from 16 and a spicy one for adults. Each day
 * gets the next one of its list, so two days in a row never share a dilemma.
 */
const DAILY_DILEMMAS: Readonly<Record<DailyAmbience, readonly string[]>> = {
  classic: TEST_DILEMMAS.filter(({ dilemmaId }) => /^honesty-\d+$/.test(dilemmaId)).map(
    ({ dilemmaId }) => dilemmaId,
  ),
  spicy: TEST_DILEMMAS.filter(({ dilemmaId }) =>
    /^life-and-death-for-adults-\d+$/.test(dilemmaId),
  ).map(({ dilemmaId }) => dilemmaId),
};

/** The text each daily dilemma of the test data is read with, by its id. */
const DAILY_TEXTS: ReadonlyMap<string, string> = new Map(
  TEST_DILEMMAS.filter(({ dilemmaId }) =>
    [...DAILY_DILEMMAS.classic, ...DAILY_DILEMMAS.spicy].includes(dilemmaId),
  ).map(({ dilemmaId, text }) => [dilemmaId, text]),
);

/**
 * The days the scenarios schedule around today: those the week of a league may reach, and today
 * anywhere on Earth, which is what the room server takes as a day.
 */
const SCHEDULED_DAYS_AROUND_TODAY = 14;

/** Test data: Safari on an iPhone. */
const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

/** Test data: the id of a link that leads to no league. */
const UNKNOWN_LEAGUE_ID = 'TestUnknownLeague';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The most world points a daily dilemma gives. */
const MOST_POINTS_A_DAY = 100;
const HOUR_MS = 60 * 60 * 1000;

/** When the day ends in the last place where it ends, at UTC−12, as Dilemas takes it. */
function endsEverywhereOf(day: string): Date {
  return new Date(Date.parse(`${addDays(day, 1)}T12:00:00Z`));
}

/** Test data: the avatar of the world nicknames the scenarios give others. */
const WORLD_AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const;

/** Where a device is in a league, by what its screen shows. */
type LeagueStep =
  'join' | 'refused' | 'vote' | 'predict' | 'home' | 'reveal' | 'week' | 'none' | 'consent';

/**
 * The time zone of the browsers of the run, which Playwright gives them from this machine, so the
 * day of a device and the day of a league founded on one are those of the clock here.
 */
function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** The daily dilemma of that ambience and day, as the scenarios schedule them. */
function dailyIdOf(ambience: DailyAmbience, day: string): string {
  const list = DAILY_DILEMMAS[ambience];
  const index = Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS) % list.length;
  return list[index]!;
}

/**
 * The daily dilemma and the leagues on screen: each device plays them in its own browser, and the
 * driver reads what its screen shows. What happened in the past (points of other days, a member
 * who stopped answering, a week that closed) it writes in the database of the run, as the room
 * server would have kept it, and what is kept it reads there.
 */
export class E2eLeagues {
  readonly #parts: E2eLeaguesParts;
  readonly #leagueIds = new Map<string, string>();
  /** The device of each member, by their nickname: their own unless they joined from another. */
  readonly #devices = new Map<string, string>();
  /** Where in the shares of each device the invitation it shared on creating a league is. */
  readonly #invitations = new Map<string, number>();
  /** Where in the shares of each member their last word to the league is. */
  readonly #reminders = new Map<string, number>();
  /** The member id of each member who left, by their nickname, which outlives their leaving. */
  readonly #memberIds = new Map<string, string>();
  #scenarioLeague: string | undefined;
  #lastViewer: string | undefined;
  /** Today's daily dilemma of each ambience the scenario changed: another one, or none. */
  readonly #today = new Map<DailyAmbience, string | null>();
  /** Whether the last vote of each device offered the daily reminder. */
  readonly #reminderOffers = new Map<string, boolean>();
  /** Whether the last answer in a league of each device offered to predict the world. */
  readonly #worldOffers = new Map<string, boolean>();

  constructor(parts: E2eLeaguesParts) {
    this.#parts = parts;
  }

  // The daily dilemma

  /** The schedule around today, and the world result of today's classic dilemma as the acceptance one. */
  async scheduleTheDailyDilemmas(): Promise<void> {
    await this.#replaceTheSchedule();
    await this.worldAnswersOfTheDailyDilemma({ answers: 30, firstOption: 60 });
  }

  async dailyDilemmaOfToday(ambience: DailyAmbience): Promise<string> {
    return this.#today.get(ambience) ?? dailyIdOf(ambience, dayOf(new Date(), deviceTimeZone()));
  }

  /** Today's classic daily dilemma is taken off the schedule. */
  async noClassicDilemmaToday(): Promise<void> {
    this.#today.set('classic', null);
    await this.#replaceTheSchedule();
  }

  /**
   * Today's classic daily dilemma is one of the test data translated into that language: those of
   * the schedule are only in Spanish, and translating them would change the rooms of other scenarios.
   */
  async classicOfTodayIn(language: string): Promise<void> {
    const translated = TEST_DILEMMAS.find(
      (dilemma) =>
        dilemma.status === 'in-catalog' &&
        dilemma.minimumAge === 16 &&
        dilemma.translations.some((translation) => translation.language === language),
    );
    if (!translated) throw new Error(`The test data has no dilemma translated into ${language}`);
    this.#today.set('classic', translated.dilemmaId);
    await this.#replaceTheSchedule();
  }

  /** Each day around today gets the next dilemma of its list, but today what the scenario said. */
  async #replaceTheSchedule(): Promise<void> {
    const today = dayOf(new Date(), deviceTimeZone());
    const scheduled: { day: string; ambience: DailyAmbience; dilemmaId: string }[] = [];
    for (
      let offset = -SCHEDULED_DAYS_AROUND_TODAY;
      offset <= SCHEDULED_DAYS_AROUND_TODAY;
      offset++
    ) {
      const day = addDays(today, offset);
      for (const ambience of ['classic', 'spicy'] as const) {
        const dilemmaId = day === today ? this.#today.get(ambience) : undefined;
        if (dilemmaId === null) continue;
        scheduled.push({ day, ambience, dilemmaId: dilemmaId ?? dailyIdOf(ambience, day) });
      }
    }
    await this.#parts.withDatabase((db) => new PostgresDailySchedule(db).replace(scheduled));
  }

  async deviceLanguage(): Promise<void> {
    throw new Error('The browsers of the run speak Spanish: the scenario must not be @ui');
  }

  async deviceTimeZone(): Promise<void> {
    throw new Error(
      'The browsers of the run are in the time zone of the machine: the scenario must not be @ui',
    );
  }

  async openTheHome(user: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/app`);
    await page.getByRole('heading', { name: spanish('home.withYourGroup') }).waitFor();
  }

  /** The card of the daily dilemmas of the home, at each of its tabs, once it has loaded. */
  async dailyDilemmasSeenBy(user: string): Promise<readonly DailyDilemmaView[]> {
    const { page } = await this.#parts.screenOf(user);
    if (!(await page.getByRole('heading', { name: spanish('home.withYourGroup') }).isVisible())) {
      await this.openTheHome(user);
    }
    return atEachDailyTab(page, async (card) => {
      const dilemmaId = (await dilemmaShownIn(card)) ?? '';
      return {
        ambience: (await card.getAttribute('data-ambience')) as DailyAmbience,
        dilemmaId,
        language: languageOf(dilemmaId),
        voted: (await card.getAttribute('data-voted')) === 'true',
      };
    });
  }

  /** As the job that publishes the world results leaves them, once a day. */
  async worldAnswersOfTheDailyDilemma({
    answers,
    firstOption = 50,
    published = true,
  }: {
    readonly answers: number;
    readonly firstOption?: number;
    readonly published?: boolean;
  }): Promise<void> {
    const dilemmaId = await this.dailyDilemmaOfToday('classic');
    const first = Math.round((answers * firstOption) / 100);
    await this.#parts.withDatabase(async (db) => {
      const version = await versionOf(db, dilemmaId);
      const rows = [
        { dilemma_id: dilemmaId, version, position: 0, answers: first },
        { dilemma_id: dilemmaId, version, position: 1, answers: answers - first },
      ].filter((row) => row.answers > 0);
      for (const table of ['world_counts', 'world_results'] as const) {
        await db
          .deleteFrom(table)
          .where('dilemma_id', '=', dilemmaId)
          .where('version', '=', version)
          .execute();
        const counted = table === 'world_counts' || published;
        if (counted && rows.length > 0) await db.insertInto(table).values(rows).execute();
      }
    });
  }

  /** As the database of the run keeps them, published or not. */
  async worldAnswersCountedOfTheDailyDilemma(): Promise<number> {
    const dilemmaId = await this.dailyDilemmaOfToday('classic');
    return this.#parts.withDatabase(async (db) => {
      const rows = await db
        .selectFrom('world_counts')
        .select('answers')
        .where('dilemma_id', '=', dilemmaId)
        .where('version', '=', await versionOf(db, dilemmaId))
        .execute();
      return rows.reduce((total, { answers }) => total + answers, 0);
    });
  }

  /**
   * On the screen of today's classic dilemma: the option, the prediction and «Ver cómo votó el
   * mundo». The offer of the daily reminder it may bring stays open, for the next step to answer.
   */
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
    await this.#voteTheDailyDilemma(user, ambience, worldPrediction, option);
  }

  async #voteTheDailyDilemma(
    user: string,
    ambience: DailyAmbience,
    worldPrediction: readonly number[],
    option: number,
  ): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/daily/${ambience}`);
    const form = page.getByTestId('daily-vote');
    await form.waitFor();
    const text = OPTION_TEXTS[option];
    if (text === undefined) throw new Error(`The daily dilemmas have no option ${option}`);
    await form.getByRole('radio', { name: text, exact: true }).click();
    await form.getByRole('button', { name: spanish('dilemma.continue') }).click();
    // As in an anonymous room: with two options one slider sets the first, else one per option.
    const sliders = await form.getByRole('slider').all();
    for (const [at, slider] of sliders.entries()) {
      await slider.fill(String(worldPrediction[at] ?? 0));
    }
    await form.getByRole('button', { name: spanish('daily.see') }).click();
    await page.getByTestId('daily-result').waitFor();
    // The result and the offer arrive together, from the answer to the vote.
    this.#reminderOffers.set(user, await reminderOfferOn(page).isVisible());
  }

  /** From the home, «Votar» of today's classic dilemma, if the app gets there. */
  async tryToVoteTheDailyDilemma(user: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/app`);
    const vote = page
      .locator('[data-testid="daily-dilemma"][data-ambience="classic"]')
      .getByRole('link', { name: spanish('daily.vote') });
    const consent = page.getByRole('heading', { name: spanish('firstAccess.consent.title') });
    await vote.or(consent).first().waitFor();
    if (await vote.isVisible()) {
      await vote.click();
      await page.getByTestId('daily-vote').waitFor();
    }
  }

  /** The result on the screen of today's classic dilemma. */
  async dailyResultSeenBy(user: string): Promise<DailyResultView | undefined> {
    const { page } = await this.#parts.screenOf(user);
    const result = page.getByTestId('daily-result');
    if (!(await result.isVisible())) {
      await page.goto(`${this.#parts.stack.webUrl}/daily/classic`);
      await result.or(page.getByTestId('daily-vote')).first().waitFor();
      if (!(await result.isVisible())) return undefined;
    }
    if (await page.getByTestId('daily-few').isVisible()) return { shown: false };
    const percentages = await page.getByTestId('daily-percentage').allTextContents();
    const same = (await page.getByTestId('daily-same').textContent()) ?? '';
    const points = page.getByTestId('daily-prediction-points');
    const answers = (await page.getByTestId('daily-answers').textContent()) ?? '';
    return {
      shown: true,
      // «1.234 respuestas en todo el mundo…»: the figures before the first space.
      answers: Number(answers.split(/\s/)[0]!.replace(/\D/g, '')),
      options: percentages.map(percentageIn),
      yourPercentage: percentageIn(same),
      predictionPoints:
        (await points.count()) > 0 ? Number(await points.getAttribute('data-points')) : null,
    };
  }

  /**
   * «Compartir el dilema» of today's dilemma, with the share sheet of the phone: on the step to
   * vote it or on its result, which says there are too few answers.
   */
  async shareTheDailyDilemma(
    user: string,
    ambience: DailyAmbience,
    from: 'vote' | 'result',
  ): Promise<SharedMessage> {
    const { page, shares } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/daily/${ambience}`);
    await page.getByTestId(from === 'vote' ? 'daily-vote' : 'daily-few').waitFor();
    await notNowToTheReminder(page);
    const before = shares.length;
    await page
      .locator('footer')
      .getByRole('button', { name: spanish('shareDilemma.button'), exact: true })
      .click();
    await waitUntilAsync(async () => shares.length > before);
    const { text, url } = shares.at(-1)!;
    return { text, link: url };
  }

  async dailyDilemmaToVoteOn(user: string): Promise<boolean> {
    const { page } = await this.#parts.screenOf(user);
    const form = page.getByTestId('daily-vote');
    return (await form.isVisible()) && (await form.getByRole('radio').count()) > 1;
  }

  /** «Compartir el resultado», once the card is drawn and can be shared. */
  async shareTheDailyResult(user: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    if (!(await page.getByTestId('daily-result').isVisible())) await this.dailyResultSeenBy(user);
    await notNowToTheReminder(page);
    await page.getByRole('button', { name: spanish('daily.share') }).click();
    await untilTheCardIsDrawn(page);
  }

  async showTheVoteOnTheDailyCard(user: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    const card = page.getByTestId('share-card');
    const before = await card.getAttribute('aria-label');
    await page.getByTestId('daily-show-vote').check();
    await waitUntilAsync(async () => (await card.getAttribute('aria-label')) !== before);
    await untilTheCardIsDrawn(page);
  }

  /** What the card says, read from the words it gives who cannot see it. */
  async dailyCardOf(user: string): Promise<DailyCardView | undefined> {
    const { page } = await this.#parts.screenOf(user);
    const card = page.getByRole('dialog').getByTestId('share-card');
    if (!(await card.isVisible())) return undefined;
    const lines = ((await card.getAttribute('aria-label')) ?? '').split('. ');
    const bars = lines.flatMap((line) => {
      const bar = /^(?<text>.+), (?<percent>\d+)\s?%$/.exec(line)?.groups;
      return bar ? [{ text: bar.text ?? '', percent: Number(bar.percent) }] : [];
    });
    const yourVote = templateOf('daily.card.yourVote');
    const marked = bars.findIndex(({ text }) => yourVote.test(text));
    const thoughtLike = lines
      .map((line) => templateOf('daily.card.thoughtLike').exec(line)?.groups?.percentage)
      .find((percentage) => percentage !== undefined);
    return {
      dilemmaId: [...DAILY_TEXTS].find(([, text]) => lines.includes(text))?.[0] ?? '',
      percentages: bars.map(({ percent }) => percent),
      markedOption: marked === -1 ? null : marked,
      thoughtLike: thoughtLike === undefined ? null : percentageIn(thoughtLike),
      warnedOfTheVote: await page.getByTestId('daily-vote-warning').isVisible(),
    };
  }

  /** As the database of the run keeps it. */
  async dailyVoteKeptOf(user: string): Promise<boolean> {
    const identity = await this.#parts.identityOf(user);
    const dilemmaId = await this.dailyDilemmaOfToday('classic');
    const row = await this.#parts.withDatabase((db) =>
      db
        .selectFrom('daily_votes')
        .select('identity')
        .where('identity', '=', identity)
        .where('dilemma_id', '=', dilemmaId)
        .executeTakeFirst(),
    );
    return row !== undefined;
  }

  async untilMidnightIn(): Promise<void> {
    throw new Error('The clock of the room server does not move: the scenario must not be @ui');
  }

  async timePasses(): Promise<void> {
    throw new Error('The clock of the room server does not move: the scenario must not be @ui');
  }

  async sweep(): Promise<void> {
    throw new Error('The hourly job runs in the application: the scenario must not be @ui');
  }

  // The world ranking of the daily dilemma

  /**
   * As the hourly job would have kept them, in the database of the run: the week of the ambience
   * starts with nobody else in it.
   */
  async worldPointsOfTheWeek({ ambience, week, players }: WorldPointsSetup): Promise<void> {
    let today = dayOf(new Date(), deviceTimeZone());
    // Last week is over once it ended everywhere, on Monday at noon UTC. Before, the devices of
    // the players named stay on Sunday at 23:00, still today somewhere, whose last week is over.
    if (
      week === 'last' &&
      endsEverywhereOf(lastDayOf(previousWeekOf(worldWeekOf(today)))) > new Date()
    ) {
      today = addDays(today, -1);
      const sunday =
        startOfDay(worldWeekOf(addDays(today, 1)), deviceTimeZone()).getTime() - HOUR_MS;
      for (const { user } of players) {
        if (user) await (await this.#parts.screenOf(user)).page.clock.setFixedTime(sunday);
      }
    }
    const thisWeek = worldWeekOf(today);
    const monday = week === 'this' ? thisWeek : previousWeekOf(thisWeek);
    const rows: { identity: string; day: string; ambience: DailyAmbience; points: number }[] = [];
    const nicknames: { identity: string; nickname: string }[] = [];
    for (const { user, points, nickname } of players) {
      const identity = user
        ? await this.#parts.identityOf(user)
        : `TestWorldPlayer-${randomUUID()}`;
      for (let at = 0; at * MOST_POINTS_A_DAY < points; at++) {
        rows.push({
          identity,
          day: addDays(monday, at),
          ambience,
          points: Math.min(MOST_POINTS_A_DAY, points - at * MOST_POINTS_A_DAY),
        });
      }
      if (nickname) nicknames.push({ identity, nickname });
    }
    await this.#parts.withDatabase(async (db) => {
      await db
        .deleteFrom('world_points')
        .where('ambience', '=', ambience)
        .where('day', '>=', monday)
        .where('day', '<=', lastDayOf(monday))
        .execute();
      await new PostgresWorldPointsRepository(db).keep(rows);
      const repository = new PostgresWorldNicknameRepository(db);
      for (const { identity, nickname } of nicknames) {
        await repository.save(
          WorldNickname.choose({ id: randomUUID(), identity, nickname, avatar: WORLD_AVATAR }),
        );
      }
    });
  }

  async worldSplitOfToday(): Promise<void> {
    throw new Error('The world ends the day only in the application: the scenario must not be @ui');
  }

  async endTodayEverywhere(): Promise<void> {
    throw new Error(
      'The day ends everywhere only in the application: the scenario must not be @ui',
    );
  }

  async endTheWeekEverywhere(): Promise<void> {
    throw new Error(
      'The week ends everywhere only in the application: the scenario must not be @ui',
    );
  }

  async weeksPassSinceLastWeekEnded(): Promise<void> {
    throw new Error('The clock of the room server does not move: the scenario must not be @ui');
  }

  async worldPointsKeptOf(): Promise<readonly WorldPointsView[]> {
    throw new Error('What is kept is read only in the application: the scenario must not be @ui');
  }

  /** From the card of the daily dilemma on the home, at the tab of that ambience. */
  async openTheWorldRanking(user: string, ambience: DailyAmbience = 'classic'): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/`);
    const card = page.getByTestId('daily-dilemma');
    await card.waitFor();
    if (ambience === 'spicy') await card.locator('[role="tab"][data-ambience="spicy"]').click();
    await page.locator(`[data-testid="home-world-ranking"][href$="ambience=${ambience}"]`).click();
    await page.getByTestId('world-ranking-mine').waitFor();
  }

  async worldRankingSeenBy(user: string): Promise<WorldRankingView> {
    const { page } = await this.#parts.screenOf(user);
    const screen = page.getByTestId('world-ranking');
    if (!(await screen.isVisible())) await this.openTheWorldRanking(user);
    const mine = page.getByTestId('world-ranking-mine');
    await mine.waitFor();
    const tabs = await screen
      .getByRole('tab')
      .evaluateAll((each) => each.map((tab) => tab.getAttribute('data-ambience') ?? ''));
    const place = page.getByTestId('world-ranking-place');
    const placed = (await place.count()) > 0;
    const face = mine.locator('[data-face]').first();
    const named = (await face.count()) > 0;
    const lastWeek = page.getByTestId('world-ranking-last-week');
    const numberOf = async (locator: Locator, name: string) =>
      Number(await locator.getAttribute(name));
    return {
      ambiences: (tabs.length > 0
        ? tabs
        : [(await screen.getAttribute('data-ambience')) ?? '']) as DailyAmbience[],
      players: await numberOf(mine, 'data-players'),
      place: placed ? await numberOf(place, 'data-place') : undefined,
      points: placed ? await numberOf(place, 'data-points') : undefined,
      nickname: named
        ? {
            nickname: (await page.getByTestId('world-ranking-nickname').textContent()) ?? '',
            avatar: [
              await face.getAttribute('data-face'),
              await face.getAttribute('data-hair'),
              await face.getAttribute('data-color'),
            ].join('/'),
          }
        : null,
      first: await page.getByTestId('world-ranking-row').evaluateAll((rows) =>
        rows.map((row) => ({
          place: Number(row.getAttribute('data-place')),
          points: Number(row.getAttribute('data-points')),
          nickname: row.getAttribute('data-nickname'),
        })),
      ),
      lastWeek:
        (await lastWeek.count()) > 0
          ? {
              place: await numberOf(lastWeek, 'data-place'),
              players: await numberOf(lastWeek, 'data-players'),
            }
          : null,
    };
  }

  /** «Elegir nombre y avatar», or «Cambiar», in the world ranking it has open, or the classic one. */
  async chooseTheWorldNickname(user: string, nickname: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    if (!(await page.getByTestId('world-ranking').isVisible())) {
      await this.openTheWorldRanking(user);
    }
    await page
      .getByTestId('world-ranking-mine')
      .getByRole('button', {
        name: new RegExp(`^(${spanish('worldRanking.choose')}|${spanish('worldRanking.change')})$`),
      })
      .click();
    const sheet = page.getByRole('dialog', { name: spanish('profile.title') });
    await sheet.getByLabel(spanish('profile.nickname')).fill(nickname);
    await chooseAvatarIn(sheet, NEW_LEAGUE_AVATAR);
    await sheet.getByRole('button', { name: spanish('profile.save') }).click();
    await sheet.waitFor({ state: 'hidden' });
    await page.getByTestId('world-ranking-nickname').getByText(nickname, { exact: true }).waitFor();
  }

  /** From «Menú de …» of its row among the first 20 of the classic world ranking, as offensive. */
  async reportTheWorldNickname(user: string, nickname: string): Promise<void> {
    this.#parts.moderated();
    await this.openTheWorldRanking(user);
    const { page } = await this.#parts.screenOf(user);
    await page
      .getByRole('button', {
        name: spanish('worldRanking.menuOf', { name: nickname }),
        exact: true,
      })
      .click();
    await page.getByRole('menuitem', { name: spanish('worldRanking.report') }).click();
    await page
      .getByRole('radio', { name: spanish('report.reasons.offensive'), exact: true })
      .click();
    await page.getByRole('button', { name: spanish('report.send') }).click();
    await page.getByRole('status').getByText(spanish('reportSent.thanks')).waitFor();
  }

  async worldPredictionOfferedTo(member: string): Promise<boolean> {
    return this.#worldOffers.get(this.#deviceOf(member)) ?? false;
  }

  async predictTheWorldAfterTheLeague(): Promise<void> {
    throw new Error('Predicting the world after the league is checked in the application');
  }

  async canPredictTheWorldAfterTheLeague(): Promise<boolean> {
    throw new Error('Predicting the world after the league is checked in the application');
  }

  /** The line of the world ranking on the result of today's classic dilemma. */
  async worldPointsPendingToldTo(user: string): Promise<boolean> {
    const { page } = await this.#parts.screenOf(user);
    if (!(await page.getByTestId('daily-result').isVisible())) await this.dailyResultSeenBy(user);
    const pending = page.getByTestId('daily-world-ranking-pending');
    await page.getByTestId('daily-world-ranking').waitFor();
    return pending.isVisible();
  }

  // The daily reminder

  /** On today's spicy dilemma, the vote and «Ahora no» to the offer it brings. */
  async turnDownTheDailyReminder(user: string): Promise<void> {
    await this.#voteTheDailyDilemma(user, 'spicy', [50, 50], 0);
    const { page } = await this.#parts.screenOf(user);
    await notNowToTheReminder(page);
  }

  async dailyReminderOfferedTo(user: string): Promise<boolean> {
    return this.#reminderOffers.get(this.#deviceOf(user)) ?? false;
  }

  /** «Activar el recordatorio» on the offer, until it closes or says why the device cannot. */
  async acceptTheDailyReminder(user: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    const offer = reminderOfferOn(page);
    await offer.getByRole('button', { name: spanish('dailyReminder.offer.turnOn') }).click();
    await offer.waitFor({ state: 'hidden' });
  }

  /** As the switch of Settings shows it, once it has loaded. */
  async dailyReminderOnFor(user: string): Promise<boolean> {
    return (await this.#reminderSwitchOf(user)).isChecked();
  }

  /** The switch of Settings, until it shows what was asked or the sheet that says why it cannot. */
  async switchTheDailyReminderInSettings(user: string, on: boolean): Promise<void> {
    const toggle = await this.#reminderSwitchOf(user);
    if ((await toggle.isChecked()) === on) return;
    await toggle.click();
    const { page } = await this.#parts.screenOf(user);
    await waitUntilAsync(
      async () => (await toggle.isChecked()) === on || (await refusalOn(page)) !== undefined,
    );
  }

  async dailyReminderRefusalSeenBy(user: string): Promise<DailyReminderRefusal | undefined> {
    const { page } = await this.#parts.screenOf(user);
    return refusalOn(page);
  }

  async untilTheHourIn(): Promise<void> {
    throw new Error('The clock of the room server does not move: the scenario must not be @ui');
  }

  async noticesOf(): Promise<readonly NoticeView[]> {
    throw new Error('The notices go out from the hourly job: the scenario must not be @ui');
  }

  async openTheLastNotice(): Promise<void> {
    throw new Error('The notices go out from the hourly job: the scenario must not be @ui');
  }

  /**
   * From the next page it opens, the browser of `user` cannot take the notices: Safari on an iPhone
   * that opened the web outside the home screen, or a browser where the player blocked them.
   */
  async deviceWithoutNotices(user: string, why: DailyReminderRefusal): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    await page.context().addInitScript({
      content:
        why === 'blocked'
          ? `Object.defineProperty(Notification, 'permission', { get: () => 'denied', configurable: true });
             Notification.requestPermission = async () => 'denied';`
          : `Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ${JSON.stringify(IPHONE_USER_AGENT)}, configurable: true });`,
    });
  }

  /** The switch of the daily reminder in Settings, once it says how the room server keeps it. */
  async #reminderSwitchOf(user: string): Promise<Locator> {
    const { page } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/settings`);
    const toggle = page.getByRole('switch', { name: spanish('dailyReminder.settings.title') });
    await toggle.waitFor();
    await waitUntilAsync(() => toggle.isEnabled());
    return toggle;
  }

  // The leagues

  /** The founder creates it on screen, and each member joins it from its link, in order. */
  async leagueOf({
    name,
    founder,
    members,
    dailyDilemmas = ['classic'],
  }: LeagueSetup): Promise<void> {
    const { page } = await this.#parts.screenOf(founder);
    await page.goto(`${this.#parts.stack.webUrl}/leagues/new?ambience=${dailyDilemmas[0]}`);
    if (!(await this.#create(founder, { name, nickname: founder, dailyDilemmas }))) {
      throw new Error(`${founder} could not create ${name}`);
    }
    for (const member of members) {
      await this.openTheLeagueLink(member, this.#leagueIds.get(name));
      await this.joinTheLeague(member, member);
      if (this.#devices.get(member) !== member) throw new Error(`${member} could not join ${name}`);
    }
  }

  /** As the database of the run keeps it. */
  async leagueTimeZone(timeZone: string): Promise<void> {
    const kept = await this.#parts.withDatabase((db) =>
      db
        .selectFrom('leagues')
        .select('time_zone')
        .where('id', '=', this.#scenarioLeagueId())
        .executeTakeFirstOrThrow(),
    );
    if (kept.time_zone !== timeZone) throw new Error(`The league is in ${kept.time_zone}`);
  }

  /** From «Tus ligas» on the home: the row of the league that plays the classic dilemma, or «Crear una liga». */
  async playTheDailyDilemmaWithTheLeague(user: string): Promise<void> {
    await this.openTheHome(user);
    const { page } = await this.#parts.screenOf(user);
    await page.locator('[data-testid="daily-dilemma"][data-ambience="classic"]').waitFor();
    // Your leagues arrive on their own, after the dilemma or before it.
    await page
      .getByRole('region', { name: spanish('daily.title') })
      .and(page.locator('[aria-busy="false"]'))
      .waitFor();
    const league = page.locator('[data-testid="your-league"][data-plays~="classic"]');
    if ((await league.count()) > 0) {
      await league.first().click();
      await untilTheLeagueShows(page);
      // The row opens the home of the league, whose card of today's classic dilemma plays it.
      const card = page.locator('[data-testid="league-today"][data-ambience="classic"]');
      if (await page.getByTestId('league-home').isVisible()) {
        await card.getByRole('button', { name: spanish('league.home.answer') }).click();
        await untilTheLeagueShows(page);
      }
      return;
    }
    await page.getByRole('link', { name: spanish('daily.createLeague') }).click();
    await page.getByTestId('create-league').waitFor();
  }

  async createTheLeague(
    user: string,
    league: {
      readonly name: string;
      readonly nickname: string;
      readonly dailyDilemmas: readonly DailyAmbience[];
    },
  ): Promise<boolean> {
    const { page, shares } = await this.#parts.screenOf(user);
    if (!(await page.getByTestId('create-league').isVisible())) {
      await page.goto(`${this.#parts.stack.webUrl}/leagues/new`);
    }
    const before = shares.length;
    if (!(await this.#create(user, league))) return false;
    await waitUntil(() => shares[before], `${user} shares the invitation`);
    this.#invitations.set(user, before);
    return true;
  }

  async spicyLeagueLockedFor(user: string): Promise<boolean> {
    const { page } = await this.#parts.screenOf(user);
    const spicy = page.getByTestId('create-league').locator('[data-ambience="spicy"]');
    await spicy.waitFor();
    return (
      (await spicy.getByRole('checkbox').isDisabled()) &&
      ((await spicy.textContent()) ?? '').includes(spanish('league.dailyDilemmas.spicy.locked'))
    );
  }

  /** Nothing of the league, nor of its menu, offers to change its daily dilemmas. */
  async canChangeTheDailyDilemmasOfTheLeague(user: string): Promise<boolean> {
    await this.#open(user, this.#scenarioLeagueId());
    const { page } = await this.#parts.screenOf(user);
    const offers = async () =>
      (await page.locator('input[name="dailyDilemmas"]').count()) +
      (await page.getByText(spanish('league.create.dailyDilemmas'), { exact: true }).count());
    const onTheScreen = await offers();
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    const menu = page.getByRole('dialog');
    await menu.waitFor();
    const inTheMenu = await offers();
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    return onTheScreen + inTheMenu > 0;
  }

  /**
   * The daily dilemmas of today the league plays, from its row under «Tus ligas», which sums up its
   * whole day, and from the card of the home at each tab, which shows each dilemma.
   */
  async dailyDilemmasOfTheLeagueSeenBy(member: string): Promise<readonly LeagueDailyDilemmaView[]> {
    const device = this.#deviceOf(member);
    await this.openTheHome(device);
    const { page } = await this.#parts.screenOf(device);
    const ofTheLeague = `[data-testid="your-league"][href="/league/${encodeURIComponent(this.#scenarioLeagueId())}"]`;
    const row = page.locator(ofTheLeague).first();
    await row.waitFor();
    const listOf = async (attribute: string) =>
      ((await row.getAttribute(attribute)) ?? '').split(' ').filter(Boolean);
    const plays = await listOf('data-plays');
    const toAnswer = await listOf('data-to-answer');
    const seen = await atEachDailyTab(page, async (card) => {
      const ambience = (await card.getAttribute('data-ambience')) as DailyAmbience;
      if (!plays.includes(ambience)) return undefined;
      return {
        ambience,
        dilemmaId: (await dilemmaShownIn(card)) ?? '',
        yourTurn: toAnswer.includes(ambience),
      };
    });
    return seen.filter((each) => each !== undefined);
  }

  async leagueInvitationSharedBy(user: string): Promise<SharedLink | undefined> {
    const at = this.#invitations.get(user);
    const shared = at === undefined ? undefined : (await this.#parts.screenOf(user)).shares[at];
    return shared && { message: shared.text, link: shared.url };
  }

  /** As the database of the run keeps them. */
  async membersOfTheLeague(name: string): Promise<readonly string[]> {
    const leagueId = this.#leagueIds.get(name);
    if (!leagueId) return [];
    const rows = await this.#parts.withDatabase((db) =>
      db
        .selectFrom('league_members')
        .select('nickname')
        .where('league_id', '=', leagueId)
        .where('taken_out', '=', false)
        .orderBy('position')
        .execute(),
    );
    return rows.map(({ nickname }) => nickname);
  }

  async nicknameInTheLeague(): Promise<string | undefined> {
    throw new Error(
      'The nickname of a device in a league is read in the application: the scenario must not be @ui',
    );
  }

  /** The names of the rows of «Tus ligas» on the home, once it has asked for them. */
  leaguesOnTheHome(user: string): Promise<readonly string[]> {
    return this.#leagueRowsOnTheHome(user);
  }

  /** Those whose row says the player rests, and asks for nothing. */
  restingLeaguesOnTheHome(user: string): Promise<readonly string[]> {
    return this.#leagueRowsOnTheHome(user, '[data-resting="true"][data-asks="false"]');
  }

  async #leagueRowsOnTheHome(user: string, which = '*'): Promise<readonly string[]> {
    const { page } = await this.#parts.screenOf(user);
    await page.goto(`${this.#parts.stack.webUrl}/app`);
    // The account of the device, if it has one, is read before the leagues are asked for.
    await page.waitForLoadState('networkidle');
    const block = page
      .locator('section[aria-busy="false"]')
      .filter({ has: page.getByRole('heading', { name: spanish('daily.title') }) });
    await block.waitFor();
    return steady(() =>
      block
        .getByTestId('your-league')
        .and(page.locator(which))
        .evaluateAll((rows) =>
          rows.map((row) => row.children[1]?.children[0]?.children[0]?.textContent ?? ''),
        ),
    );
  }

  /** As the database of the run keeps it. */
  async founderOfTheLeague(name: string): Promise<string | undefined> {
    const leagueId = this.#leagueIds.get(name);
    if (!leagueId) return undefined;
    const row = await this.#parts.withDatabase((db) =>
      db
        .selectFrom('leagues')
        .innerJoin('league_members', (join) =>
          join
            .onRef('league_members.league_id', '=', 'leagues.id')
            .onRef('league_members.id', '=', 'leagues.founder_member_id'),
        )
        .select('league_members.nickname')
        .where('leagues.id', '=', leagueId)
        .executeTakeFirst(),
    );
    return row?.nickname;
  }

  /** The link to the league of the scenario, as its members share it. */
  leagueLink(): string {
    return `${this.#parts.stack.webUrl}/league/${encodeURIComponent(this.#scenarioLeagueId())}`;
  }

  async openTheLeagueLink(user: string, leagueId = this.#scenarioLeague): Promise<void> {
    await this.#open(user, leagueId ?? UNKNOWN_LEAGUE_ID);
  }

  async openAnUnknownLeagueLink(user: string): Promise<void> {
    await this.#open(user, UNKNOWN_LEAGUE_ID);
  }

  /** The members the screen of the link shows by their avatars, before joining. */
  async leagueMembersSeenBy(user: string): Promise<readonly string[]> {
    const { page } = await this.#parts.screenOf(user);
    const members = page.getByTestId('league-preview-members');
    if (!(await members.isVisible())) return [];
    return members
      .locator('[data-member]')
      .evaluateAll((faces) => faces.map((face) => face.getAttribute('data-member') ?? ''));
  }

  /** On the screen of the link, if it lets them in: the nickname and «Entrar en la liga». */
  async joinTheLeague(user: string, nickname: string): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    const form = page.getByTestId('join-league');
    if (!(await form.isVisible())) return;
    await form.getByRole('textbox', { name: spanish('league.create.nickname') }).fill(nickname);
    await form.getByRole('button', { name: spanish('league.join.submit') }).click();
    const taken = page.getByTestId('league-nickname-taken');
    await taken.or(page.getByTestId('league-refused')).or(form).first().waitFor();
    await waitUntilAsync(async () => (await taken.isVisible()) || !(await form.isVisible()));
    if (await taken.isVisible()) return;
    await untilTheLeagueShows(page);
    if ((await stepOn(page)) !== 'refused') this.#devices.set(nickname, user);
  }

  /** What the screen of the link says: the nickname taken, or why it does not let them in. */
  async leagueRefusalSeenBy(user: string): Promise<LeagueRefusal | undefined> {
    const { page } = await this.#parts.screenOf(user);
    return steady(async () => {
      if (await page.getByTestId('league-nickname-taken').isVisible()) return 'nickname-taken';
      const refused = page.getByTestId('league-refused');
      if (!(await refused.isVisible())) return undefined;
      return ((await refused.getAttribute('data-refusal')) ?? undefined) as LeagueRefusal;
    });
  }

  /** Joins on screen, and the database of the run keeps that it joined on that day of this week. */
  async joinTheLeagueOn(member: string, weekday: number): Promise<void> {
    await this.openTheLeagueLink(member);
    await this.joinTheLeague(member, member);
    const leagueId = this.#scenarioLeagueId();
    await this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      await db
        .updateTable('league_members')
        .set({ joined_at: startOfDay(weekdayOf(league.timeZone, weekday), league.timeZone) })
        .where('league_id', '=', leagueId)
        .where('nickname', '=', member)
        .execute();
    });
  }

  /** From the link of the league, with their nickname. */
  async memberJoinsTheLeague(member: string): Promise<void> {
    await this.openTheLeagueLink(member);
    await this.joinTheLeague(member, member);
    if (this.#devices.get(member) !== member) throw new Error(`${member} could not join`);
  }

  async openTheLeague(member: string, name?: string): Promise<void> {
    await this.#open(this.#deviceOf(member), this.#leagueIdOf(name));
  }

  /** From «Tus ligas» on the home of the app: the row of the league, to its home. */
  async openTheLeagueFromTheHome(member: string): Promise<void> {
    const device = this.#deviceOf(member);
    await this.openTheHome(device);
    const { page } = await this.#parts.screenOf(device);
    await page
      .locator(
        `[data-testid="your-league"][href="/league/${encodeURIComponent(this.#scenarioLeagueId())}"]`,
      )
      .first()
      .click();
    await page.getByTestId('league-home').waitFor();
  }

  async openTheLeagueOn(): Promise<void> {
    throw new Error('The clock of the room server does not move: the scenario must not be @ui');
  }

  /** The home of the league on screen: each card of today, the ranking and the Mentalist. */
  async leagueHomeSeenBy(member: string): Promise<LeagueHomeView | undefined> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    if ((await stepOn(page)) !== 'home') return undefined;
    const home = page.getByTestId('league-home');
    const today = await home.getByTestId('league-today').evaluateAll((cards) =>
      cards.map((card) => ({
        ambience: card.getAttribute('data-ambience') as DailyAmbience,
        offers: card.getAttribute('data-card') as 'answer' | 'predict' | 'reveal',
      })),
    );
    const mentalist = home.getByTestId('league-mentalist');
    return {
      today,
      noDailyDilemma: await home.getByTestId('league-no-dilemma').isVisible(),
      ranking: await rankingOn(home.getByTestId('league-this-week-ranking')),
      mentalists: (await mentalist.isVisible())
        ? [(await mentalist.getAttribute('data-member')) ?? '']
        : [],
    };
  }

  /** The arrow of the reveal of today's dilemma, back to the home of the league. */
  async leaveTheLeagueReveal(member: string): Promise<void> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const reveal = page.getByTestId('league-reveal');
    if (!(await reveal.isVisible())) await this.#toTheFirstDailyDilemma(member);
    await reveal
      .locator('header')
      .getByRole('button', { name: spanish('league.back') })
      .click();
    await page.getByTestId('league-home').waitFor();
  }

  /** The way on of the reveal on screen: «Responder el …», to that daily dilemma, or «Volver a la liga». */
  async goOnFromTheLeagueReveal(member: string): Promise<DailyAmbience | undefined> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    await page.getByTestId('league-reveal').waitFor();
    for (const ambience of ['classic', 'spicy'] as const) {
      const next = page.getByRole('button', {
        name: spanish(`league.reveal.answerNext.${ambience}`),
        exact: true,
      });
      if (!(await next.isVisible())) continue;
      await next.click();
      await waitUntilAsync(async () => {
        const step = await stepOn(page);
        return step === 'vote' || step === 'predict';
      });
      return new URL(page.url()).searchParams.get('dilemma') === ambience ? ambience : undefined;
    }
    return undefined;
  }

  /**
   * From the home of the league: the row of yesterday's reveal or, as the room server cannot be told
   * the time and today's day closes in its place, «Ver la revelación» on today's.
   */
  async openTheClosedLeagueDay(member: string): Promise<void> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const yesterday = page.getByTestId('league-yesterday');
    if ((await yesterday.count()) > 0) await yesterday.first().click();
    else {
      await page
        .getByTestId('league-today')
        .first()
        .getByRole('button', { name: spanish('league.home.seeReveal'), exact: true })
        .click();
    }
    await page.getByTestId('league-reveal').waitFor();
  }

  /** As the curation team leaves today out of the schedule, and the league has not drawn it yet. */
  async noDailyDilemmaToday(): Promise<void> {
    const today = dayOf(new Date(), deviceTimeZone());
    const scheduled: { day: string; ambience: DailyAmbience; dilemmaId: string }[] = [];
    for (
      let offset = -SCHEDULED_DAYS_AROUND_TODAY;
      offset <= SCHEDULED_DAYS_AROUND_TODAY;
      offset++
    ) {
      const day = addDays(today, offset);
      if (day === today) continue;
      for (const ambience of ['classic', 'spicy'] as const) {
        scheduled.push({ day, ambience, dilemmaId: dailyIdOf(ambience, day) });
      }
    }
    const leagueId = this.#scenarioLeague;
    await this.#parts.withDatabase(async (db) => {
      await new PostgresDailySchedule(db).replace(scheduled);
      if (leagueId) {
        await db
          .deleteFrom('league_days')
          .where('league_id', '=', leagueId)
          .where('day', '=', today)
          .execute();
      }
    });
  }

  /** From the home of the league: «Responder» on its first daily dilemma still to answer. */
  async startTheLeagueDay(member: string, name?: string): Promise<void> {
    await this.openTheLeague(member, name);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    await toAnswerOn(page)
      .getByRole('button', { name: spanish('league.home.answer') })
      .click();
    await waitUntilAsync(async () => {
      const step = await stepOn(page);
      return step === 'vote' || step === 'predict';
    });
  }

  /** On the predictions, past the vote: the second option, as answerTheLeagueDay votes. */
  async predictedInTheLeagueBy(member: string): Promise<readonly string[]> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    if ((await stepOn(page)) === 'vote') await voteOn(page);
    await page
      .getByRole('button', { name: spanish('predict.next'), exact: true })
      .or(page.getByRole('radiogroup', { name: unanchored(templateOf('predict.voteOf')) }))
      .first()
      .waitFor();
    const voteOf = templateOf('predict.voteOf');
    const labels = await page
      .getByRole('radiogroup', { name: unanchored(voteOf) })
      .evaluateAll((groups) => groups.map((group) => group.getAttribute('aria-label') ?? ''));
    return labels.map((label) => voteOf.exec(label)?.groups?.name ?? label);
  }

  /** Whether the day opens on the vote, or on the predictions with the vote of the day given. */
  async votesInTheLeague(member: string): Promise<boolean> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const step = await stepOn(page);
    if (step !== 'vote' && step !== 'predict') {
      throw new Error(`${member} is not answering the day`);
    }
    return step === 'vote';
  }

  /** On screen: the second option unless the vote of the day is given, and the second predicted of everyone. */
  async answerTheLeagueDay(member: string, name?: string, ambience?: DailyAmbience): Promise<void> {
    const device = this.#deviceOf(member);
    if (ambience) await this.#open(device, this.#leagueIdOf(name), ambience);
    else await this.startTheLeagueDay(member, name);
    const { page } = await this.#parts.screenOf(device);
    await answerOn(page, member);
    // The answer and the offers arrive together; «Ahora no» to each leaves the league on screen.
    this.#reminderOffers.set(device, await reminderOfferOn(page).isVisible());
    await notNowToTheReminder(page);
    const world = page.getByTestId('league-world-prediction');
    this.#worldOffers.set(device, await world.isVisible());
    if (await world.isVisible()) {
      await world.getByRole('button', { name: spanish('worldRanking.notNow') }).click();
      await page.getByTestId('league-reveal').waitFor();
    }
  }

  /** Those the home of the league says came in after the member answered, to predict them. */
  async toPredictInTheLeagueBy(member: string): Promise<readonly string[]> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    if ((await stepOn(page)) !== 'home') return [];
    const newcomers = page.getByTestId('league-today').getByTestId('league-newcomers');
    if ((await newcomers.count()) === 0) return [];
    return ((await newcomers.first().getAttribute('data-members')) ?? '')
      .split(',')
      .filter(Boolean);
  }

  /**
   * «Predecir a …», from the reveal on screen or else from the home of the league, the second
   * option of each and «Ver su voto».
   */
  async predictWhoJoinedTheLeague(member: string): Promise<void> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const inTheReveal = page.getByTestId('league-reveal').getByTestId('league-newcomers');
    if (await inTheReveal.isVisible()) {
      await inTheReveal.getByRole('button').click();
    } else {
      await this.openTheLeague(member);
      await page
        .locator('[data-testid="league-today"][data-card="predict"]')
        .getByRole('button')
        .first()
        .click();
    }
    const groups = page.getByRole('radiogroup', { name: unanchored(templateOf('predict.voteOf')) });
    await groups.first().waitFor();
    const count = await groups.count();
    for (const group of await groups.all()) {
      await group.getByRole('radio', { name: OPTION_TEXTS[1], exact: true }).click();
    }
    // «Ver su voto» when any of them has answered; «Listo» while none has.
    await page
      .getByRole('button', { name: spanish('league.newcomers.see', { count }) })
      .or(page.getByRole('button', { name: spanish('predict.next'), exact: true }))
      .click();
    await page.getByTestId('league-reveal').waitFor();
  }

  /** As the database of the run keeps the answer. */
  async leagueVoteOf(member: string): Promise<number | undefined> {
    const leagueId = this.#scenarioLeagueId();
    const identity = await this.#parts.identityOf(this.#deviceOf(member));
    const row = await this.#parts.withDatabase((db) =>
      db
        .selectFrom('league_day_answers')
        .innerJoin('league_members', (join) =>
          join
            .onRef('league_members.league_id', '=', 'league_day_answers.league_id')
            .onRef('league_members.id', '=', 'league_day_answers.member_id'),
        )
        .innerJoin('league_days', (join) =>
          join
            .onRef('league_days.league_id', '=', 'league_day_answers.league_id')
            .onRef('league_days.day', '=', 'league_day_answers.day')
            .onRef('league_days.ambience', '=', 'league_day_answers.ambience'),
        )
        .select(['league_day_answers.vote', 'league_days.option_ids'])
        .where('league_day_answers.league_id', '=', leagueId)
        .where('league_members.identity', '=', identity)
        .orderBy('league_day_answers.day', 'desc')
        .executeTakeFirst(),
    );
    return row && row.option_ids.indexOf(row.vote);
  }

  /** Whether the home of the league, opened again, offers to answer a daily dilemma of today. */
  async canChangeTheLeagueAnswer(member: string): Promise<boolean> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    await page.getByTestId('league-home').waitFor();
    return (await toAnswerOn(page).count()) > 0;
  }

  /**
   * What the screen of the league shows of today: once answered, who is missing; on its home, what
   * its members say of each one. The dilemma itself shows nobody.
   */
  async leagueDaySeenBy(member: string): Promise<LeagueDayView | undefined> {
    const device = this.#deviceOf(member);
    const { page } = await this.#parts.screenOf(device);
    if (!new URL(page.url()).pathname.startsWith('/league/')) await this.openTheLeague(member);
    this.#lastViewer = device;
    const step = await stepOn(page);
    if (step === 'none' || step === 'join' || step === 'refused' || step === 'consent') {
      return undefined;
    }
    if (step === 'home') {
      const members = await this.#membersSeenOn(page);
      return {
        leagueName: (await page.getByTestId('league-home').getAttribute('data-league')) ?? '',
        dilemmaId: '',
        answered: members.answered,
        missing: members.missing,
      };
    }
    const playing = step === 'vote' || step === 'predict';
    const label = templateOf('league.play.label');
    const leagueName = playing
      ? (label.exec((await page.getByText(label).first().textContent()) ?? '')?.groups?.name ?? '')
      : step === 'reveal'
        ? await revealedLeagueNameOn(page)
        : ((await page.getByTestId('league-week').getAttribute('data-league')) ?? '');
    return {
      leagueName,
      dilemmaId: (await dilemmaShownIn(page)) ?? '',
      answered: [],
      missing:
        step === 'reveal'
          ? await page
              .getByTestId('league-missing')
              .locator('[data-member]')
              .evaluateAll((items) => items.map((item) => item.getAttribute('data-member') ?? ''))
          : [],
    };
  }

  /** What the screen the member looked at last shows of the vote of `other`. */
  async answerOfTheLeagueSeen(other: string): Promise<string | null> {
    const viewer = this.#lastViewer;
    if (!viewer) throw new Error('Nobody has looked at the league');
    const { page } = await this.#parts.screenOf(viewer);
    const vote = page.locator(`[data-testid="reveal-vote"][data-member="${other}"]`);
    if ((await vote.count()) === 0) return null;
    return vote.first().getAttribute('data-option');
  }

  /** «Avisar a la liga» once they answered. */
  async reportTheLeagueDilemma(member: string, reason: ReportReason): Promise<ReportedDilemma> {
    this.#parts.moderated();
    const page = await this.#toTheFirstDailyDilemma(member);
    await this.#fromTheMenu(page, spanish('gameMenu.report'));
    await page
      .getByRole('radio', { name: spanish(`report.reasons.${reason}`), exact: true })
      .click();
    await page.getByRole('button', { name: spanish('report.send') }).click();
    await page.getByRole('status').getByText(spanish('reportSent.thanks')).waitFor();
    const leagueId = this.#scenarioLeagueId();
    const dilemmaId = await this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      return dailyIdOf(league.dailyDilemmas[0]!, dayOf(new Date(), league.timeZone));
    });
    return { dilemmaId, text: testTextIn(dilemmaId, 'es') };
  }

  async canReportTheLeagueDilemma(member: string): Promise<boolean> {
    return !(await this.#reportedOnScreen(member));
  }

  async othersKnowingOfTheLeagueReport(reporter: string): Promise<readonly string[]> {
    const leagueId = this.#scenarioLeagueId();
    const others = await this.#parts.withDatabase(async (db) =>
      (await leagueIn(db, leagueId)).members
        .map(({ nickname }) => nickname)
        .filter((nickname) => nickname !== reporter),
    );
    const knowing: string[] = [];
    for (const other of others) if (await this.#reportedOnScreen(other)) knowing.push(other);
    return knowing;
  }

  /** Whether the menu of today's dilemma of the league of `member` says that it was reported. */
  async #reportedOnScreen(member: string): Promise<boolean> {
    const page = await this.#toTheFirstDailyDilemma(member);
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    const menu = page.getByRole('dialog');
    await menu.getByRole('button', { name: spanish('league.back') }).waitFor();
    const reported = await menu.getByText(spanish('gameMenu.reported')).isVisible();
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    return reported;
  }

  async tellTheLeague(member: string): Promise<void> {
    const { page, shares } = await this.#parts.screenOf(this.#deviceOf(member));
    if (!(await page.getByTestId('league-missing').isVisible())) await this.openTheLeague(member);
    const before = shares.length;
    await page
      .getByRole('button', { name: spanish('league.menu.tell') })
      .first()
      .click();
    await waitUntil(() => shares[before], `${member} tells the league`);
    this.#reminders.set(member, before);
  }

  async leagueReminderSharedBy(member: string): Promise<SharedLink | undefined> {
    const at = this.#reminders.get(member);
    const { shares } = await this.#parts.screenOf(this.#deviceOf(member));
    const shared = at === undefined ? undefined : shares[at];
    return shared && { message: shared.text, link: shared.url };
  }

  /** As the database of the run keeps today's day of the league. */
  async leagueDayClosed(): Promise<boolean> {
    const leagueId = this.#scenarioLeagueId();
    return this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      const day = await new PostgresLeagueDayRepository(db).find(
        leagueId,
        dayOf(new Date(), league.timeZone),
        league.dailyDilemmas[0]!,
      );
      return day?.closedAt !== null && day?.closedAt !== undefined;
    });
  }

  /**
   * The room server cannot be told the time: today's days of the league close in the database of
   * the run as they would at midnight, with the points of who answered.
   */
  async untilTheLeagueDayCloses(): Promise<void> {
    const leagueId = this.#scenarioLeagueId();
    await this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      const days = new PostgresLeagueDayRepository(db);
      for (const ambience of league.dailyDilemmas) {
        const day = await days.find(leagueId, dayOf(new Date(), league.timeZone), ambience);
        if (!day) continue;
        day.close(
          new Date(),
          league.members.map(({ id }) => id),
          league.playingMemberIds(day.day, day.answeredMemberIds),
        );
        await days.save(day);
      }
    });
  }

  async answerCountsInTheClosedLeagueDay(): Promise<boolean> {
    throw new Error('The clock of the room server does not move: the scenario must not be @ui');
  }

  /**
   * The reveal on the screen of the league, opened again: of that daily dilemma of today if said;
   * else of its first one, or of yesterday's while today's is to answer.
   */
  async revealOfTheLeagueDay(
    member?: string,
    ambience?: DailyAmbience,
  ): Promise<LeagueRevealView | undefined> {
    const viewer = member ?? (await this.#founderOfTheScenario());
    const device = this.#deviceOf(viewer);
    const leagueId = this.#scenarioLeagueId();
    const first =
      ambience ??
      (await this.#parts.withDatabase(
        async (db) => (await leagueIn(db, leagueId)).dailyDilemmas[0]!,
      ));
    await this.#open(device, leagueId, first);
    const { page } = await this.#parts.screenOf(device);
    const reveal = page.getByTestId('league-reveal');
    if (!(await reveal.isVisible()) && ambience === undefined) {
      await this.#open(device, leagueId, first, 'yesterday');
    }
    if (!(await reveal.isVisible())) return undefined;
    const order = await this.membersOfTheLeague(this.#scenarioLeagueName());
    const voted = (
      await reveal
        .getByTestId('reveal-vote')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-member')))
    ).filter((nickname): nickname is string => nickname !== null);
    voted.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const guessed = await reveal.getByTestId('league-guesses').evaluateAll((items) =>
      items.map((item) => ({
        by: item.getAttribute('data-member') ?? '',
        right: (item.getAttribute('data-right') ?? '').split(',').filter(Boolean),
      })),
    );
    const points = reveal.getByTestId('league-your-points');
    const locked = await reveal
      .getByTestId('league-locked')
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-member') ?? ''));
    return {
      final: (await reveal.getAttribute('data-final')) === 'true',
      voted,
      locked,
      // «Acertó a …» names those they got right; the others who voted, they did not.
      guesses: guessed.flatMap(({ by, right }) =>
        voted
          .filter((about) => about !== by)
          .map((about) => ({ by, about, right: right.includes(about) })),
      ),
      yourPoints:
        (await points.count()) > 0 ? Number(await points.getAttribute('data-points')) : null,
      showsTheWorld:
        (await reveal.getByTestId('daily-percentage').count()) +
          (await reveal.getByTestId('daily-few').count()) >
        0,
    };
  }

  /** As the database of the run would keep someone who joined that many days ago and never answered. */
  async inactiveInTheLeague(member: string, days: number): Promise<void> {
    const leagueId = this.#scenarioLeagueId();
    await this.#parts.withDatabase((db) =>
      db
        .updateTable('league_members')
        .set({ joined_at: new Date(Date.now() - days * DAY_MS), last_answered_on: null })
        .where('league_id', '=', leagueId)
        .where('nickname', '=', member)
        .execute(),
    );
  }

  /**
   * As the database of the run keeps a day of this week that closed with those points: with the
   * answer that got them, the first option, as its answers are kept while it is today's or
   * yesterday's.
   */
  async pointsInTheLeague(
    member: string,
    weekday: number,
    points: number,
    ambience?: DailyAmbience,
  ): Promise<void> {
    const leagueId = this.#scenarioLeagueId();
    await this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      const memberId = league.members.find(({ nickname }) => nickname === member)?.id;
      if (!memberId) throw new Error(`${member} is not in the league`);
      const day = weekdayOf(league.timeZone, weekday);
      const days = new PostgresLeagueDayRepository(db);
      const played = ambience ?? league.dailyDilemmas[0]!;
      const kept = (await days.find(leagueId, day, played))?.toSnapshot();
      const dilemma = kept?.dilemma ?? (await scheduledDilemmaOf(db, day, played));
      const midnight = startOfDay(addDays(day, 1), league.timeZone);
      const closedAt = new Date(Math.min(Date.now(), midnight.getTime()));
      const answer: LeagueDayAnswer = {
        memberId,
        vote: dilemma.optionIds[0]!,
        votePredictions: [],
        answeredAt: new Date(
          Math.min(Date.now(), startOfDay(day, league.timeZone).getTime() + DAY_MS / 2),
        ),
      };
      await days.save(
        LeagueDay.fromSnapshot({
          leagueId,
          day,
          ambience: played,
          timeZone: league.timeZone,
          dilemma,
          answers: [...(kept?.answers ?? []), answer],
          closedAt,
          points: [...(kept?.points ?? []), { memberId, points }],
          tally: kept?.tally ?? { votes: [], hits: [] },
          didNotAnswer: [],
          reportedBy: [],
          version: (kept?.version ?? 0) + 1,
        }),
      );
    });
  }

  /** On the home of the league, «Esta semana». */
  async weeklyRankingSeenBy(member: string): Promise<readonly RankingLineView[]> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    return rankingOn(page.getByTestId('league-home').getByTestId('league-this-week-ranking'));
  }

  async lastWeekRankingSeenBy(member: string): Promise<readonly RankingLineView[]> {
    const page = await this.#toTheWeek(member);
    const last = page.getByTestId('league-last-week');
    if (!(await last.isVisible())) return [];
    return rankingOn(last);
  }

  async mentalistsOfTheWeekSeenBy(member: string): Promise<readonly string[]> {
    const page = await this.#toTheWeek(member);
    const mentalist = page.getByTestId('league-mentalist');
    if (!(await mentalist.isVisible())) return [];
    return [(await mentalist.getAttribute('data-member')) ?? ''];
  }

  /**
   * The room server cannot be told the time: the days the league kept go back a week in the
   * database of the run, so this week closed with them and the new one has none.
   */
  async weekVotedInTheLeague(sides: Readonly<Record<string, readonly WeekSide[]>>): Promise<void> {
    const leagueId = this.#scenarioLeagueId();
    await this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      const days = new PostgresLeagueDayRepository(db);
      const played = league.dailyDilemmas[0]!;
      const memberIdOf = (nickname: string) => {
        const memberId = league.members.find((member) => member.nickname === nickname)?.id;
        if (!memberId) throw new Error(`${nickname} is not in the league`);
        return memberId;
      };
      const weekdays = Math.max(...Object.values(sides).map(({ length }) => length));
      for (let weekday = 0; weekday < weekdays; weekday++) {
        const day = weekdayOf(league.timeZone, weekday);
        const voted = Object.entries(sides).flatMap(([nickname, each]) => {
          const side = each[weekday];
          return side ? [{ memberId: memberIdOf(nickname), side }] : [];
        });
        const midnight = startOfDay(addDays(day, 1), league.timeZone);
        await days.save(
          LeagueDay.fromSnapshot({
            leagueId,
            day,
            ambience: played,
            timeZone: league.timeZone,
            dilemma: await scheduledDilemmaOf(db, day, played),
            answers: [],
            closedAt: new Date(Math.min(Date.now(), midnight.getTime())),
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
    });
  }

  /** On the screen of the week that closed, «Títulos de la semana». */
  async titlesOfTheWeekSeenBy(member: string): Promise<readonly WeekTitleView[]> {
    const page = await this.#toTheWeek(member);
    const section = page.getByTestId('league-week-titles');
    if (!(await section.isVisible())) return [];
    const rows = await section.getByRole('listitem').all();
    return Promise.all(
      rows.map(async (row) => {
        const of = await row.getAttribute('data-of');
        return {
          title: (await row.getAttribute('data-title')) ?? '',
          members: ((await row.getAttribute('data-members')) ?? '').split(','),
          count: Number(await row.getAttribute('data-count')),
          of: of === null ? null : Number(of),
        };
      }),
    );
  }

  async untilTheWeekCloses(): Promise<void> {
    const leagueId = this.#scenarioLeagueId();
    await this.#parts.withDatabase(async (db) => {
      const days = new PostgresLeagueDayRepository(db);
      const kept = await days.findBetween(leagueId, '0000-01-01', '9999-12-31');
      await db.deleteFrom('league_days').where('league_id', '=', leagueId).execute();
      for (const day of kept) {
        const snapshot = day.toSnapshot();
        await days.save(
          LeagueDay.fromSnapshot({
            ...snapshot,
            day: addDays(snapshot.day, -7),
            closedAt: snapshot.closedAt && new Date(snapshot.closedAt.getTime() - 7 * DAY_MS),
            answers: snapshot.answers.map((answer) => ({
              ...answer,
              answeredAt: new Date(answer.answeredAt.getTime() - 7 * DAY_MS),
            })),
          }),
        );
      }
    });
  }

  /** «Compartir» on the Mentalist of the week, once the card is drawn. */
  async shareTheMentalistOfTheWeek(member: string): Promise<void> {
    const page = await this.#toTheWeek(member);
    await page
      .getByTestId('league-week')
      .getByRole('button', { name: spanish('league.week.share') })
      .click();
    await untilTheCardIsDrawn(page);
  }

  /** What the card says, read from the words it gives who cannot see it. */
  async mentalistCardOf(member: string): Promise<MentalistCardView | undefined> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const card = page.getByRole('dialog').getByTestId('share-card');
    if (!(await card.isVisible())) return undefined;
    const lines = ((await card.getAttribute('aria-label')) ?? '').split('. ');
    const [eyebrow = '', headline = ''] = lines;
    // Each line of the ranking, «1. Marta, 90 puntos», is split at its «1. » with the rest.
    const ranking = lines.flatMap((line, at) => {
      const ranked = /^(?<name>.+), (?<points>\d+) puntos?$/.exec(line)?.groups;
      if (!ranked || !/^\d+$/.test(lines[at - 1] ?? '')) return [];
      return [{ nickname: ranked.name ?? '', points: Number(ranked.points) }];
    });
    return {
      league: templateOf('league.card.eyebrow').exec(eyebrow)?.groups?.name ?? '',
      mentalists: [headline],
      ranking,
      // A vote would be an option of the dilemma, or the bars of how it was voted.
      showsVotes: lines.some(
        (line) => OPTION_TEXTS.some((option) => line.includes(option)) || / \d+ %$/.test(line),
      ),
    };
  }

  /** From the menu: «Salir de la liga», and the same on the dialog that asks. */
  leaveTheLeague(member: string): Promise<void> {
    return this.#leave(member, 'league.menu.leave', 'league.leave.confirm');
  }

  /** From the menu, with nobody else in it: «Eliminar la liga», and the same on the dialog. */
  deleteTheLeague(member: string): Promise<void> {
    return this.#leave(member, 'league.menu.delete', 'league.menu.delete');
  }

  async #leave(member: string, item: string, confirm: string): Promise<void> {
    const device = this.#deviceOf(member);
    this.#memberIds.set(member, await this.#memberIdOf(device));
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(device);
    await this.#fromTheMenu(page, spanish(item));
    await page
      .getByRole('alertdialog')
      .or(page.getByRole('dialog'))
      .getByRole('button', { name: spanish(confirm), exact: true })
      .click();
    await page.getByRole('heading', { name: spanish('home.withYourGroup') }).waitFor();
  }

  /** From the menu: «Descansar», which applies on the tap. */
  async restInTheLeague(member: string): Promise<void> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    await this.#fromTheMenu(page, spanish('league.menu.rest'));
    await page.getByTestId('league-resting').waitFor();
  }

  /** On the home of the league, «Estás descansando». */
  async restsInTheLeague(member: string): Promise<boolean> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    await page.getByTestId('league-home').waitFor();
    return page.getByTestId('league-resting').isVisible();
  }

  async leagueWaitingFor(): Promise<string | undefined> {
    throw new Error(
      'The league that waits is read in the application: the scenario must not be @ui',
    );
  }

  /** As the database of the run keeps the answers of today. */
  async leagueAnswerKeptOf(member: string): Promise<boolean> {
    const leagueId = this.#scenarioLeagueId();
    const memberId =
      this.#memberIds.get(member) ?? (await this.#memberIdOf(this.#deviceOf(member)));
    return this.#parts.withDatabase(async (db) => {
      const league = await leagueIn(db, leagueId);
      const answer = await db
        .selectFrom('league_day_answers')
        .select('member_id')
        .where('league_id', '=', leagueId)
        .where('day', '=', dayOf(new Date(), league.timeZone))
        .where('member_id', '=', memberId)
        .executeTakeFirst();
      return answer !== undefined;
    });
  }

  /** From the menu, «Miembros»: «Sacar» on the member, and «Sacar a …» on the dialog that asks. */
  async takeOutOfTheLeague(founder: string, member: string): Promise<void> {
    const sheet = await this.#membersSheetOf(founder);
    await sheet
      .locator(`[data-member="${member}"]`)
      .getByRole('button', {
        name: spanish('league.members.takeOut'),
      })
      .click();
    const { page } = await this.#parts.screenOf(this.#deviceOf(founder));
    await page
      .getByRole('dialog', { name: spanish('league.takeOut.title', { nickname: member }) })
      .getByRole('button', { name: spanish('league.takeOut.confirm', { nickname: member }) })
      .click();
    await sheet.locator(`[data-taken-out="${member}"]`).waitFor();
  }

  /** From the menu, «Miembros»: «Volver a meter» on the member taken out. */
  async bringBackToTheLeague(founder: string, member: string): Promise<void> {
    const sheet = await this.#membersSheetOf(founder);
    await sheet
      .locator(`[data-taken-out="${member}"]`)
      .getByRole('button', {
        name: spanish('league.members.bringBack'),
      })
      .click();
    await sheet.locator(`[data-member="${member}"]`).waitFor();
  }

  /** What the link of the league tells the member who was taken out: who can bring them back. */
  async takenOutOfTheLeagueBy(member: string): Promise<string | undefined> {
    const device = this.#deviceOf(member);
    await this.openTheLeagueLink(device);
    const { page } = await this.#parts.screenOf(device);
    if ((await stepOn(page)) !== 'refused') return undefined;
    const refused = page.getByTestId('league-refused');
    const title = await refused.getByRole('heading').textContent();
    if (!templateOf('league.refused.taken-outTitle').test(title ?? '')) return undefined;
    const said = templateOf('league.refused.taken-outBody');
    return said.exec((await refused.getByText(said).textContent()) ?? '')?.groups?.founder;
  }

  /** Whether «Miembros de la liga» offers «Sacar», to take members out. */
  async canManageTheLeague(member: string): Promise<boolean> {
    const sheet = await this.#membersSheetOf(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const manages =
      (await sheet
        .getByRole('button', { name: new RegExp(`^${spanish('league.members.takeOut')}`) })
        .count()) > 0;
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    return manages;
  }

  async keptOfTheLeagueDay(): Promise<
    { readonly answers: number; readonly points: number; readonly titles: number } | undefined
  > {
    throw new Error(
      'What is kept of a past day needs the clock to move: the scenario must not be @ui',
    );
  }

  // What the driver keeps of each device and league

  /**
   * On the screen to create a league: its name, nickname and daily dilemmas, and «Crear e
   * invitar»; whether it let them, which it does not without a daily dilemma.
   */
  async #create(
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
    const { page } = await this.#parts.screenOf(user);
    const form = page.getByTestId('create-league');
    await form.waitFor();
    await form.getByRole('textbox', { name: spanish('league.create.name') }).fill(name);
    await form.getByRole('textbox', { name: spanish('league.create.nickname') }).fill(nickname);
    for (const ambience of ['classic', 'spicy'] as const) {
      const choice = form.locator(`[data-ambience="${ambience}"]`);
      const box = choice.getByRole('checkbox');
      if ((await box.isChecked()) !== dailyDilemmas.includes(ambience)) {
        await choice.click();
        await waitUntilAsync(
          async () => (await box.isChecked()) === dailyDilemmas.includes(ambience),
        );
      }
    }
    if (dailyDilemmas.length === 0) {
      await form
        .getByRole('button', { name: spanish('league.create.missingDailyDilemma') })
        .and(page.locator(':disabled'))
        .waitFor();
      return false;
    }
    await form.getByRole('button', { name: spanish('league.create.submit') }).click();
    await page.waitForURL(/\/league\/[^/]+$/);
    const leagueId = decodeURIComponent(new URL(page.url()).pathname.split('/').at(-1) ?? '');
    this.#leagueIds.set(name, leagueId);
    this.#scenarioLeague = leagueId;
    this.#devices.set(nickname, user);
    await untilTheLeagueShows(page);
    return true;
  }

  /**
   * The league on that device: its home or, as its home and the rows of the result of the daily
   * dilemma open it, today's daily dilemma said, or yesterday's.
   */
  async #open(
    user: string,
    leagueId: string,
    dilemma?: DailyAmbience,
    day?: 'yesterday',
  ): Promise<void> {
    const { page } = await this.#parts.screenOf(user);
    const at = dilemma ? `?dilemma=${dilemma}${day ? `&day=${day}` : ''}` : '';
    const path = `/league/${encodeURIComponent(leagueId)}${at}`;
    await page.goto(`${this.#parts.stack.webUrl}${path}`);
    await untilTheLeagueShows(page);
  }

  /**
   * The week that has just closed, at its own address: the home of the league leads to it only on
   * Monday, and the room server cannot be told the day.
   */
  async #toTheWeek(member: string): Promise<Page> {
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const path = `/league/${encodeURIComponent(this.#scenarioLeagueId())}?week=last`;
    await page.goto(`${this.#parts.stack.webUrl}${path}`);
    await page.getByTestId('league-week').waitFor();
    return page;
  }

  async changeTheLeagueProfile(member: string, nickname: string): Promise<boolean> {
    const device = this.#deviceOf(member);
    const members = await this.#membersSheetOf(member);
    await members.getByRole('button', { name: templateOf('lobby.toChangeProfile') }).click();
    const { page } = await this.#parts.screenOf(device);
    const sheet = page.getByRole('dialog', { name: spanish('profile.title') });
    await sheet.getByLabel(spanish('profile.nickname')).fill(nickname);
    await chooseAvatarIn(sheet, NEW_LEAGUE_AVATAR);
    const save = sheet.getByRole('button', { name: spanish('profile.save') });
    if (await save.isDisabled()) return false;
    await save.click();
    const taken = sheet.getByRole('alert');
    const outcome = await Promise.race([
      sheet.waitFor({ state: 'hidden' }).then(() => true),
      taken.waitFor().then(() => false),
    ]);
    if (outcome) this.#devices.set(nickname, device);
    return outcome;
  }

  async leagueMemberAvatarSeenBy(viewer: string, member: string): Promise<string | undefined> {
    const sheet = await this.#membersSheetOf(viewer);
    const face = sheet.locator(`[data-member="${member}"] [data-face]`).first();
    if ((await face.count()) === 0) return undefined;
    const [faceId, hair, color] = await Promise.all([
      face.getAttribute('data-face'),
      face.getAttribute('data-hair'),
      face.getAttribute('data-color'),
    ]);
    return `${faceId}/${hair}/${color}`;
  }

  /** «Miembros de la liga», from the row of the members on the home of the league. */
  async #membersSheetOf(member: string): Promise<Locator> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    await page.getByTestId('league-members-row').click();
    const sheet = page.getByTestId('league-members');
    await sheet.waitFor();
    return sheet;
  }

  /** Who the members of the league have answered today, as its sheet says; closed after. */
  async #membersSeenOn(
    page: Page,
  ): Promise<{ readonly answered: string[]; readonly missing: string[] }> {
    await page.getByTestId('league-members-row').click();
    const sheet = page.getByTestId('league-members');
    await sheet.waitFor();
    const lines = await sheet.locator('[data-member]').evaluateAll((items) =>
      items.map((item) => ({
        nickname: item.getAttribute('data-member') ?? '',
        text: item.textContent ?? '',
      })),
    );
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    const saying = (key: string) =>
      lines.filter(({ text }) => text.includes(spanish(key))).map(({ nickname }) => nickname);
    return {
      answered: saying('league.members.answered'),
      missing: saying('league.members.missing'),
    };
  }

  /** Today's first daily dilemma of the league of `member`, from its home. */
  async #toTheFirstDailyDilemma(member: string): Promise<Page> {
    await this.openTheLeague(member);
    const { page } = await this.#parts.screenOf(this.#deviceOf(member));
    const first = page.getByTestId('league-today').first();
    await first.waitFor();
    const ambience = (await first.getAttribute('data-ambience')) as DailyAmbience;
    await this.#open(this.#deviceOf(member), this.#scenarioLeagueId(), ambience);
    return page;
  }

  async #fromTheMenu(page: Page, item: string): Promise<void> {
    await page.getByRole('button', { name: spanish('gameMenu.open') }).click();
    await page.getByRole('dialog').getByRole('button', { name: item, exact: true }).click();
  }

  /** The member id of the device in the league of the scenario, as the database of the run keeps it. */
  async #memberIdOf(device: string): Promise<string> {
    const identity = await this.#parts.identityOf(device);
    const leagueId = this.#scenarioLeagueId();
    const row = await this.#parts.withDatabase((db) =>
      db
        .selectFrom('league_members')
        .select('id')
        .where('league_id', '=', leagueId)
        .where('identity', '=', identity)
        .executeTakeFirstOrThrow(),
    );
    return row.id;
  }

  async #founderOfTheScenario(): Promise<string> {
    const founder = await this.founderOfTheLeague(this.#scenarioLeagueName());
    if (!founder) throw new Error('The league of the scenario has no founder');
    return founder;
  }

  #deviceOf(member: string): string {
    return this.#devices.get(member) ?? member;
  }

  #leagueIdOf(name?: string): string {
    const leagueId = name === undefined ? this.#scenarioLeague : this.#leagueIds.get(name);
    if (!leagueId) throw new Error(`The scenario has no league ${name ?? ''}`.trim());
    return leagueId;
  }

  #scenarioLeagueId(): string {
    return this.#leagueIdOf();
  }

  #scenarioLeagueName(): string {
    const leagueId = this.#scenarioLeagueId();
    const name = [...this.#leagueIds].find(([, id]) => id === leagueId)?.[0];
    if (!name) throw new Error('The league of the scenario has no name');
    return name;
  }
}

/** The day of this week of the clock, from Monday (0), in that time zone. */
function weekdayOf(timeZone: string, weekday: number): string {
  return addDays(weekOf(dayOf(new Date(), timeZone)).monday, weekday);
}

async function leagueIn(db: DatabaseClient, leagueId: string): Promise<League> {
  const league = await new PostgresLeagueRepository(db).findById(leagueId);
  if (!league) throw new Error(`The league ${leagueId} is not in the database of the run`);
  return league;
}

async function versionOf(db: DatabaseClient, dilemmaId: string): Promise<number> {
  const dilemma = await new PostgresDilemmaRepository(db).findById(dilemmaId);
  if (!dilemma) throw new Error(`${dilemmaId} is not in the database of the run`);
  return dilemma.version;
}

/** The daily dilemma scheduled for that day and ambience, as a league plays it. */
async function scheduledDilemmaOf(
  db: DatabaseClient,
  day: string,
  ambience: DailyAmbience,
): Promise<{ dilemmaId: string; version: number; optionIds: string[] }> {
  const dilemmaId = await new PostgresDailySchedule(db).find(day, ambience);
  const dilemma = dilemmaId && (await new PostgresDilemmaRepository(db).findById(dilemmaId));
  if (!dilemma) throw new Error(`No daily dilemma is scheduled on ${day}`);
  return {
    dilemmaId: dilemma.id,
    version: dilemma.version,
    optionIds: dilemma.options.map(({ id }) => id),
  };
}

/** The dilemma of the test data that reads so, in its language or in a translation. */
export function testDilemmaReading(text: string): string | undefined {
  return TEST_DILEMMAS.find(
    (dilemma) =>
      dilemma.text === text ||
      dilemma.translations.some((translation) => translation.text === text),
  )?.dilemmaId;
}

function languageOf(dilemmaId: string): string {
  return TEST_DILEMMAS.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.language ?? '';
}

/**
 * What the card of the daily dilemmas of the home shows at each of its tabs, once steady: the
 * classic one and, from 18, the spicy one; the one of the day alone when there are no tabs.
 */
async function atEachDailyTab<T>(page: Page, read: (card: Locator) => Promise<T>): Promise<T[]> {
  const card = page.getByTestId('daily-dilemma');
  await card.waitFor();
  const tabs = await card.getByRole('tab').all();
  if (tabs.length === 0) return [await steady(() => read(card))];
  const seen: T[] = [];
  for (const tab of tabs) {
    const ambience = await tab.getAttribute('data-ambience');
    await tab.click();
    await page.locator(`[data-testid="daily-dilemma"][data-ambience="${ambience}"]`).waitFor();
    seen.push(await steady(() => read(card)));
  }
  return seen;
}

/** The daily dilemma of the test data whose text the page, or a part of it, shows. */
async function dilemmaShownIn(within: Page | Locator): Promise<string | undefined> {
  for (const [dilemmaId, text] of DAILY_TEXTS) {
    if (await within.getByText(text, { exact: true }).first().isVisible()) return dilemmaId;
  }
  return undefined;
}

/** «El 63 % votó lo mismo que tú», «63 %»: the percentage it says. */
function percentageIn(text: string): number {
  const found = /(\d+)\s?%/.exec(text)?.[1];
  if (found === undefined) throw new Error(`"${text}" says no percentage`);
  return Number(found);
}

/** The card of a share sheet, once drawn, when its button can share it. */
export async function untilTheCardIsDrawn(page: Page): Promise<void> {
  const sheet = page.getByRole('dialog');
  await sheet.getByTestId('share-card').waitFor();
  await sheet
    .getByRole('button', { name: spanish('card.share'), exact: true })
    .and(page.locator(':enabled'))
    .waitFor();
}

/** The page of a league shows something other than that it is loading it. */
async function untilTheLeagueShows(page: Page): Promise<void> {
  await [
    page.getByTestId('join-league'),
    page.getByTestId('league-refused'),
    page.getByTestId('league-reveal'),
    page.getByTestId('league-week'),
    page.getByTestId('league-home'),
    voteButtonOn(page),
    page.getByRole('button', { name: spanish('predict.next'), exact: true }),
    page.getByRole('radiogroup', { name: unanchored(templateOf('predict.voteOf')) }),
    page.getByText(spanish('daily.none')),
    page.getByRole('heading', { name: spanish('firstAccess.consent.title') }),
  ]
    .reduce((any, locator) => any.or(locator))
    .first()
    .waitFor();
}

/** Where the device is in the league, by what its screen shows. */
async function stepOn(page: Page): Promise<LeagueStep> {
  await untilTheLeagueShows(page);
  return steady(async () => {
    const visible = (locator: Locator) => locator.first().isVisible();
    if (await visible(page.getByRole('heading', { name: spanish('firstAccess.consent.title') }))) {
      return 'consent';
    }
    if (await visible(page.getByTestId('join-league'))) return 'join';
    if (await visible(page.getByTestId('league-refused'))) return 'refused';
    if (await visible(page.getByTestId('league-week'))) return 'week';
    if (await visible(page.getByTestId('league-home'))) return 'home';
    if (await visible(page.getByTestId('league-reveal'))) return 'reveal';
    if (await visible(voteButtonOn(page))) {
      return 'vote';
    }
    if (
      (await visible(page.getByRole('button', { name: spanish('predict.next'), exact: true }))) ||
      (await visible(
        page.getByRole('radiogroup', { name: unanchored(templateOf('predict.voteOf')) }),
      ))
    ) {
      return 'predict';
    }
    return 'none';
  });
}

/** The button under the vote: «Elige una opción» until one is chosen, «Continuar» then. */
function voteButtonOn(page: Page): Locator {
  return page
    .getByRole('button', { name: spanish('dilemma.choose'), exact: true })
    .or(page.getByRole('button', { name: spanish('dilemma.continue'), exact: true }));
}

/** The daily dilemmas of today the home of the league offers to answer, the first one first. */
function toAnswerOn(page: Page): Locator {
  return page.locator('[data-testid="league-today"][data-card="answer"]').first();
}

/** The second option and «Continuar». */
async function voteOn(page: Page): Promise<void> {
  await page.getByRole('radio', { name: OPTION_TEXTS[1], exact: true }).click();
  await page.getByRole('button', { name: spanish('dilemma.continue'), exact: true }).click();
}

/**
 * Today's dilemma of the league on screen: the second option unless the vote of the day is given,
 * the second predicted of everyone and «Listo»; done once the league shows its reveal, at once
 * when there is nobody to predict.
 */
async function answerOn(page: Page, member: string): Promise<void> {
  const step = await stepOn(page);
  if (step === 'vote') await voteOn(page);
  else if (step !== 'predict') throw new Error(`${member} has nothing to answer in the league`);
  const done = page.getByRole('button', { name: spanish('predict.next'), exact: true });
  // With nobody to predict the answer goes at once: to the reveal, or first to the offer to
  // predict the world.
  const answered = page
    .getByTestId('league-reveal')
    .or(page.getByTestId('league-world-prediction'));
  await done
    .or(page.getByRole('radiogroup', { name: unanchored(templateOf('predict.voteOf')) }))
    .or(answered)
    .first()
    .waitFor();
  if (await answered.first().isVisible()) return;
  for (const group of await page
    .getByRole('radiogroup', { name: unanchored(templateOf('predict.voteOf')) })
    .all()) {
    await group.getByRole('radio', { name: OPTION_TEXTS[1], exact: true }).click();
  }
  await done.click();
  // The reveal, or first the offer to predict the world.
  await page
    .getByTestId('league-reveal')
    .or(page.getByTestId('league-world-prediction'))
    .first()
    .waitFor();
}

/** The name of the league the label of its reveal says: «… · Revelación en curso» or of the day. */
async function revealedLeagueNameOn(page: Page): Promise<string> {
  for (const key of ['league.reveal.stageOpen', 'league.reveal.stage']) {
    const stage = spanish(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const label = new RegExp(`^(?<name>.+?) · ${stage}$`);
    const shown = page.getByTestId('league-reveal').getByText(label);
    if ((await shown.count()) > 0) {
      return label.exec((await shown.first().textContent()) ?? '')?.groups?.name ?? '';
    }
  }
  return '';
}

/** The lines of a ranking of the week, from the first. */
async function rankingOn(list: Locator): Promise<RankingLineView[]> {
  await list.waitFor();
  return (await list.getByRole('listitem').allTextContents()).map(rankingLineOf);
}

/** «1.ºAna (tú)100 puntos», as a row of a ranking reads: the nickname and the points. */
function rankingLineOf(text: string): RankingLineView {
  const row = /^\d+\.º(?<name>.+?)(?<points>[\d.]+) puntos?$/.exec(text)?.groups;
  if (!row?.name || !row.points) throw new Error(`"${text}" is not a row of a ranking`);
  return {
    nickname: templateOf('league.you').exec(row.name)?.groups?.nickname ?? row.name,
    points: Number(row.points.replaceAll('.', '')),
  };
}

/** The offer of the daily reminder, over the result of the vote. */
function reminderOfferOn(page: Page): Locator {
  return page.getByRole('dialog', { name: spanish('dailyReminder.offer.title') });
}

/** «Ahora no» to the offer of the daily reminder, if it is open. */
async function notNowToTheReminder(page: Page): Promise<void> {
  const offer = reminderOfferOn(page);
  if (!(await offer.isVisible())) return;
  await offer.getByRole('button', { name: spanish('dailyReminder.offer.notNow') }).click();
  await offer.waitFor({ state: 'hidden' });
}

/** The sheet that says why the device takes no notices, if one is open. */
async function refusalOn(page: Page): Promise<DailyReminderRefusal | undefined> {
  const sheet = (key: string) => page.getByRole('dialog', { name: spanish(key) });
  if (await sheet('dailyReminder.iphone.title').isVisible()) return 'not-on-the-home-screen';
  if (await sheet('dailyReminder.blocked.title').isVisible()) return 'blocked';
  return undefined;
}
