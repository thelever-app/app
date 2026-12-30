import { describe, expect, it } from 'vitest';
import { InMemoryDailyDilemmas } from '../../../adapters/in-memory/in-memory-daily-dilemmas.ts';
import { InMemoryLeagueDayRepository } from '../../../adapters/in-memory/in-memory-league-day-repository.ts';
import { InMemoryPlayedGames } from '../../../adapters/in-memory/in-memory-played-games.ts';
import { InMemoryLeagueRepository } from '../../../adapters/in-memory/in-memory-league-repository.ts';
import { InMemorySealProvider } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { ManualClock } from '../../../adapters/in-memory/manual-clock.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import { SequentialLinkIdGenerator } from '../../../adapters/in-memory/sequential-link-id-generator.ts';
import { AdultsOnlyLeagueError } from '../../../domain/errors/adults-only-league.error.ts';
import { AlreadyAnsweredTheDayError } from '../../../domain/errors/already-answered-the-day.error.ts';
import { LeagueDayClosedError } from '../../../domain/errors/league-day-closed.error.ts';
import { LeagueNotFoundError } from '../../../domain/errors/league-not-found.error.ts';
import { NicknameInTheLeagueError } from '../../../domain/errors/nickname-in-the-league.error.ts';
import { NoDailyDilemmaTodayError } from '../../../domain/errors/no-daily-dilemma-today.error.ts';
import { PredictionsMissingError } from '../../../domain/errors/predictions-missing.error.ts';
import { NotInTheLeagueError } from '../../../domain/errors/not-in-the-league.error.ts';
import type { Seal } from '../../../domain/vos/answer.vo.ts';
import { AnswerLeagueDayUseCase } from '../../use-cases/answer-league-day.use-case.ts';
import { EraseGameDataUseCase } from '../../use-cases/erase-game-data.use-case.ts';
import { ExportLeaguesUseCase } from '../../use-cases/export-leagues.use-case.ts';
import { InMemoryGameRepository } from '../../../adapters/in-memory/in-memory-game-repository.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { InMemoryRoomRepository } from '../../../adapters/in-memory/in-memory-room-repository.ts';
import { SequentialRandomness } from '../../../adapters/in-memory/sequential-randomness.ts';
import { BringBackToLeagueUseCase } from '../../use-cases/bring-back-to-league.use-case.ts';
import { FoundLeagueUseCase } from '../../use-cases/found-league.use-case.ts';
import { GetLeaguePreviewUseCase } from '../../use-cases/get-league-preview.use-case.ts';
import { RecordLeagueReminderUseCase } from '../../use-cases/record-league-reminder.use-case.ts';
import { InMemoryUsage } from '../../../adapters/in-memory/in-memory-usage.ts';
import { InMemoryDilemmaReports } from '../../../adapters/in-memory/in-memory-dilemma-reports.ts';
import { ReportLeagueDilemmaUseCase } from '../../use-cases/report-league-dilemma.use-case.ts';
import { LikeLeagueDilemmaUseCase } from '../../use-cases/like-league-dilemma.use-case.ts';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { LeagueDayNotRevealedError } from '../../../domain/errors/league-day-not-revealed.error.ts';
import { DilemmaAlreadyReportedError } from '../../../domain/errors/dilemma-already-reported.error.ts';
import { GetLeagueUseCase } from '../../use-cases/get-league.use-case.ts';
import { JoinLeagueUseCase } from '../../use-cases/join-league.use-case.ts';
import { ChangeLeagueProfileUseCase } from '../../use-cases/change-league-profile.use-case.ts';
import { LeaveLeagueUseCase } from '../../use-cases/leave-league.use-case.ts';
import { PredictLeagueDayUseCase } from '../../use-cases/predict-league-day.use-case.ts';
import { ListYourLeaguesUseCase } from '../../use-cases/list-your-leagues.use-case.ts';
import { RestInLeagueUseCase } from '../../use-cases/rest-in-league.use-case.ts';
import { SweepLeaguesUseCase } from '../../use-cases/sweep-leagues.use-case.ts';
import { TakeOutOfLeagueUseCase } from '../../use-cases/take-out-of-league.use-case.ts';

const ADULT: Seal = {
  gameConsentVersion: 'TestGameConsentVersion',
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};
const MINOR: Seal = { ...ADULT, underEighteen: true };
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' };
/** Thursday 10 December 2026, 10:00 in Madrid. */
const THURSDAY_MORNING = new Date('2026-12-10T09:00:00Z');
const DILEMMA = { dilemmaId: 'truth', version: 1, optionIds: ['a', 'b'] };

function arrange() {
  const leagues = new InMemoryLeagueRepository();
  const days = new InMemoryLeagueDayRepository();
  const daily = new InMemoryDailyDilemmas();
  for (let day = 1; day <= 31; day++) {
    const date = `2026-12-${String(day).padStart(2, '0')}`;
    daily.schedule(date, 'classic', { ...DILEMMA, dilemmaId: `classic-${date}` });
    daily.schedule(date, 'spicy', { ...DILEMMA, dilemmaId: `spicy-${date}` });
  }
  const clock = new ManualClock(THURSDAY_MORNING);
  const seals = new InMemorySealProvider(
    new Map([
      ['ana-device', ADULT],
      ['luis-device', ADULT],
      ['marta-device', ADULT],
      ['pablo-device', ADULT],
      ['minor-device', MINOR],
    ]),
  );
  const ids = new SequentialIdGenerator();
  const usage = new InMemoryUsage();
  const reports = new InMemoryDilemmaReports();
  const found = new FoundLeagueUseCase(
    leagues,
    new SequentialLinkIdGenerator(),
    ids,
    clock,
    seals,
    usage,
  );
  const join = new JoinLeagueUseCase(leagues, ids, clock, seals, usage);
  const likes = new InMemoryDilemmaLikes();
  const played = new InMemoryPlayedGames();
  const get = new GetLeagueUseCase(leagues, days, daily, clock, likes);
  const answer = new AnswerLeagueDayUseCase(leagues, days, daily, clock, seals, usage);
  return {
    reports,
    like: new LikeLeagueDilemmaUseCase(leagues, days, likes, seals, clock),
    report: new ReportLeagueDilemmaUseCase(leagues, days, daily, clock, reports),
    usage,
    remind: new RecordLeagueReminderUseCase(leagues, usage),
    clock,
    daily,
    days,
    get,
    answer,
    predict: new PredictLeagueDayUseCase(leagues, days, clock),
    join,
    leave: new LeaveLeagueUseCase(leagues, days, clock, usage),
    changeProfile: new ChangeLeagueProfileUseCase(leagues),
    takeOut: new TakeOutOfLeagueUseCase(leagues, usage),
    rest: new RestInLeagueUseCase(leagues),
    bringBack: new BringBackToLeagueUseCase(leagues, usage),
    list: new ListYourLeaguesUseCase(leagues, days, daily, clock),
    played,
    sweep: new SweepLeaguesUseCase(leagues, days, clock, played),
    /** «Los del insti» of Ana, with Luis and Marta, in Madrid. */
    async losDelInsti(dailyDilemmas: readonly ('classic' | 'spicy')[] = ['classic']) {
      const { leagueId } = await found.execute({
        identity: 'ana-device',
        nickname: 'Ana',
        avatar: AVATAR,
        name: 'Los del insti',
        dailyDilemmas,
        timeZone: 'Europe/Madrid',
      });
      await join.execute({ leagueId, identity: 'luis-device', nickname: 'Luis', avatar: AVATAR });
      await join.execute({ leagueId, identity: 'marta-device', nickname: 'Marta', avatar: AVATAR });
      return leagueId;
    },
    found,
    preview: new GetLeaguePreviewUseCase(leagues, seals),
  };
}

/** The member ids by nickname, as the league gives them. */
async function membersOf(get: GetLeagueUseCase, leagueId: string): Promise<Record<string, string>> {
  const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
  return Object.fromEntries(league.members.map(({ nickname, memberId }) => [nickname, memberId]));
}

describe('a league', () => {
  it('is founded by an adult or, if it plays only the classic dilemma, by anyone', async () => {
    const { found } = arrange();
    const minor = {
      identity: 'minor-device',
      nickname: 'Menor',
      avatar: AVATAR,
      name: 'Los peques',
      timeZone: 'Europe/Madrid',
    };

    await expect(found.execute({ ...minor, dailyDilemmas: ['classic', 'spicy'] })).rejects.toThrow(
      AdultsOnlyLeagueError,
    );
    await expect(found.execute({ ...minor, dailyDilemmas: ['classic'] })).resolves.toBeDefined();
  });

  it('shows its members and today’s dilemma it plays to its members only', async () => {
    const { get, losDelInsti } = arrange();
    const leagueId = await losDelInsti();

    const league = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });

    expect(league.name).toBe('Los del insti');
    expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(league.dailyDilemmas).toEqual(['classic']);
    expect(league.today).toMatchObject([
      {
        ambience: 'classic',
        day: '2026-12-10',
        endsAt: new Date('2026-12-10T23:00:00Z'),
        dilemma: { dilemmaId: 'classic-2026-12-10' },
        answered: [],
        yourVoteOfTheDay: null,
        toPredict: [],
        reveal: null,
      },
    ]);
    await expect(
      get.execute({ leagueId, identity: 'stranger-device', language: 'es' }),
    ).rejects.toThrow(NotInTheLeagueError);
    await expect(
      get.execute({ leagueId: 'nowhere', identity: 'ana-device', language: 'es' }),
    ).rejects.toThrow(LeagueNotFoundError);
  });

  it('says on Monday only that the week before has just closed', async () => {
    const { clock, get, losDelInsti } = arrange();
    const leagueId = await losDelInsti();
    const lastWeekOn = async () =>
      (await get.execute({ leagueId, identity: 'luis-device', language: 'es' })).lastWeek;

    const thursday = await lastWeekOn();
    clock.advance(4 * DAY_MS);
    const monday = await lastWeekOn();
    clock.advance(DAY_MS);
    const tuesday = await lastWeekOn();

    expect(thursday).toMatchObject({ monday: '2026-11-30', justClosed: false });
    expect(monday).toMatchObject({ monday: '2026-12-07', justClosed: true });
    expect(tuesday).toMatchObject({ monday: '2026-12-07', justClosed: false });
  });

  it('gives the week that closed its titles, with the members in the league', async () => {
    const { answer, clock, get, losDelInsti, sweep } = arrange();
    const leagueId = await losDelInsti();
    const { Ana, Luis, Marta } = await membersOf(get, leagueId);
    for (let day = 0; day < 3; day++) {
      for (const [identity, vote, others] of [
        ['ana-device', 'a', [Luis!, Marta!]],
        ['luis-device', 'a', [Ana!, Marta!]],
        ['marta-device', 'b', [Ana!, Luis!]],
      ] as const) {
        await answer.execute({
          leagueId,
          identity,
          ambience: 'classic',
          optionId: vote,
          votePredictions: others.map((playerId) => ({ playerId, vote: 'a' })),
        });
      }
      clock.advance(DAY_MS);
      await sweep.execute();
    }

    const thisWeek = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
    clock.advance(2 * DAY_MS);
    const { lastWeek } = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });

    expect(thisWeek.lastWeek.titles).toEqual([]);
    expect(lastWeek.titles.find(({ title }) => title === 'verso-suelto')).toEqual({
      title: 'verso-suelto',
      winners: [{ playerIds: [Marta], count: 3, of: 3 }],
      runnersUp: [],
    });
  });

  it('adds to the week the points of today so far, as each member sees them in the reveal', async () => {
    const { answer, get, list, losDelInsti } = arrange();
    const leagueId = await losDelInsti();
    const { Ana, Luis, Marta } = await membersOf(get, leagueId);
    await answer.execute({
      leagueId,
      identity: 'ana-device',
      ambience: 'classic',
      optionId: 'b',
      votePredictions: [
        { playerId: Luis!, vote: 'a' },
        { playerId: Marta!, vote: 'a' },
      ],
    });
    await answer.execute({
      leagueId,
      identity: 'luis-device',
      ambience: 'classic',
      optionId: 'a',
      votePredictions: [
        { playerId: Ana!, vote: 'b' },
        { playerId: Marta!, vote: 'b' },
      ],
    });
    const pointsOf = async (identity: string) => {
      const { week } = await get.execute({ leagueId, identity, language: 'es' });
      return Object.fromEntries(week.ranking.map(({ playerId, points }) => [playerId, points]));
    };

    const ofLuis = await pointsOf('luis-device');
    const ofMarta = await pointsOf('marta-device');
    const [rowOfLuis] = await list.execute({ identity: 'luis-device' });

    expect(ofLuis).toEqual({ [Ana!]: 55, [Luis!]: 55, [Marta!]: 0 });
    expect(ofMarta).toEqual({ [Ana!]: 0, [Luis!]: 0, [Marta!]: 0 });
    expect(rowOfLuis?.week).toEqual({ position: 1, points: 55, closed: false });
  });

  describe('playing the day', () => {
    it('casts the vote of the day of a member who had not voted, and takes their predictions', async () => {
      const { answer, daily, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta } = await membersOf(get, leagueId);

      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      expect(
        await daily.voteOf('luis-device', { ...DILEMMA, dilemmaId: 'classic-2026-12-10' }),
      ).toBe('a');
      const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      expect(league.today[0]?.answered).toHaveLength(1);
      expect(league.today[0]?.yourAnswer).toBeNull();
      expect(
        league.members.map(({ nickname, lastAnsweredOn }) => [nickname, lastAnsweredOn]),
      ).toEqual([
        ['Ana', null],
        ['Luis', '2026-12-10'],
        ['Marta', null],
      ]);
    });

    it('takes the vote given alone, so the member only predicts', async () => {
      const { answer, daily, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta, Luis } = await membersOf(get, leagueId);
      daily.voteAlone('luis-device', { ...DILEMMA, dilemmaId: 'classic-2026-12-10' }, 'b');

      expect(
        (await get.execute({ leagueId, identity: 'luis-device', language: 'es' })).today[0]
          ?.yourVoteOfTheDay,
      ).toBe('b');
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: null,
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      const league = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      expect(league.today[0]?.yourAnswer).toEqual({
        vote: 'b',
        votePredictions: [
          { playerId: Ana, vote: 'b' },
          { playerId: Marta, vote: 'a' },
        ],
      });
      expect(Luis).toBeDefined();
    });

    it('takes an answer once', async () => {
      const { answer, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta } = await membersOf(get, leagueId);
      const luisAnswers = () =>
        answer.execute({
          leagueId,
          identity: 'luis-device',
          ambience: 'classic',
          optionId: 'a',
          votePredictions: [
            { playerId: Ana!, vote: 'b' },
            { playerId: Marta!, vote: 'a' },
          ],
        });
      await luisAnswers();

      await expect(luisAnswers()).rejects.toThrow(AlreadyAnsweredTheDayError);
    });

    it('stays open when everyone has answered, with the reveal so far, final at midnight', async () => {
      const { answer, clock, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'b' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'marta-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'a' },
          { playerId: Luis!, vote: 'a' },
        ],
      });

      const open = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      clock.advance(14 * HOUR_MS);
      const { previous, week } = await get.execute({
        leagueId,
        identity: 'luis-device',
        language: 'es',
      });

      expect(open.today[0]?.reveal).toMatchObject({
        final: false,
        points: [
          { memberId: Ana, points: 80 },
          { memberId: Luis, points: 70 },
          { memberId: Marta, points: 40 },
        ],
      });
      expect(open.week.ranking.map(({ playerId, points }) => [playerId, points])).toEqual([
        [Ana, 80],
        [Luis, 70],
        [Marta, 40],
      ]);
      expect(previous[0]?.final).toBe(true);
      expect(previous[0]?.points).toEqual([
        { memberId: Ana, points: 80 },
        { memberId: Luis, points: 70 },
        { memberId: Marta, points: 40 },
      ]);
      expect(previous[0]?.votes).toEqual([
        { memberId: Ana, vote: 'b' },
        { memberId: Luis, vote: 'a' },
        { memberId: Marta, vote: 'a' },
      ]);
      expect(week.ranking.map(({ playerId, points }) => [playerId, points])).toEqual([
        [Ana, 80],
        [Luis, 70],
        [Marta, 40],
      ]);
    });

    it('lets a member like the dilemma of a reveal, and take it back, once they answered it', async () => {
      const { answer, get, like, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta } = await membersOf(get, leagueId);
      const day = '2026-12-10';

      await expect(
        like.execute({ leagueId, identity: 'luis-device', day, ambience: 'classic', liked: true }),
      ).rejects.toThrow(LeagueDayNotRevealedError);
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [Ana!, Marta!].map((playerId) => ({ playerId, vote: 'a' })),
      });
      await like.execute({
        leagueId,
        identity: 'luis-device',
        day,
        ambience: 'classic',
        liked: true,
      });
      const liked = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      await like.execute({
        leagueId,
        identity: 'luis-device',
        day,
        ambience: 'classic',
        liked: false,
      });
      const unliked = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });

      expect(liked.today[0]?.reveal?.youLiked).toBe(true);
      expect(unliked.today[0]?.reveal?.youLiked).toBe(false);
    });

    it('lets a member like the dilemma of a closed day they did not answer', async () => {
      const { answer, clock, get, like, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [Luis!, Marta!].map((playerId) => ({ playerId, vote: 'a' })),
      });

      await expect(
        like.execute({
          leagueId,
          identity: 'luis-device',
          day: '2026-12-10',
          ambience: 'classic',
          liked: true,
        }),
      ).rejects.toThrow(LeagueDayNotRevealedError);
      clock.advance(14 * HOUR_MS);
      await like.execute({
        leagueId,
        identity: 'luis-device',
        day: '2026-12-10',
        ambience: 'classic',
        liked: true,
      });
      const seen = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });

      expect(seen.previous[0]?.youLiked).toBe(true);
    });

    it('closes at the midnight of the league, and the next day shows its reveal', async () => {
      const { answer, clock, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      clock.advance(14 * HOUR_MS);
      const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });

      expect(league.today[0]?.day).toBe('2026-12-11');
      expect(league.today[0]?.dilemma?.dilemmaId).toBe('classic-2026-12-11');
      expect(league.previous[0]?.day).toBe('2026-12-10');
      expect(league.previous[0]?.votes.map(({ vote }) => vote)).toEqual(['b']);
    });
  });

  it('plays only the daily dilemmas chosen, and takes nobody under 18 if it plays the spicy one', async () => {
    const { answer, get, join, losDelInsti } = arrange();
    const leagueId = await losDelInsti(['spicy']);

    const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });

    expect(league.today.map(({ dilemma }) => dilemma.dilemmaId)).toEqual(['spicy-2026-12-10']);
    await expect(
      answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [],
      }),
    ).rejects.toThrow(NoDailyDilemmaTodayError);
    await expect(
      join.execute({ leagueId, identity: 'minor-device', nickname: 'Menor', avatar: AVATAR }),
    ).rejects.toThrow(AdultsOnlyLeagueError);
  });

  it('plays each daily dilemma on its own, and the week adds up both', async () => {
    const { answer, clock, daily, get, list, losDelInsti } = arrange();
    const leagueId = await losDelInsti(['classic', 'spicy']);
    const { Ana, Luis, Marta } = await membersOf(get, leagueId);
    const everyoneAnswers = async (ambience: 'classic' | 'spicy') => {
      for (const [identity, others] of [
        ['ana-device', [Luis!, Marta!]],
        ['luis-device', [Ana!, Marta!]],
        ['marta-device', [Ana!, Luis!]],
      ] as const) {
        await answer.execute({
          leagueId,
          identity,
          ambience,
          optionId: 'a',
          votePredictions: others.map((playerId) => ({ playerId, vote: 'a' })),
        });
      }
    };

    await answer.execute({
      leagueId,
      identity: 'luis-device',
      ambience: 'classic',
      optionId: 'b',
      votePredictions: [
        { playerId: Ana!, vote: 'a' },
        { playerId: Marta!, vote: 'a' },
      ],
    });
    const { today } = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
    const [ofLuis] = await list.execute({ identity: 'luis-device' });

    expect(today.map(({ ambience, yourAnswer }) => [ambience, yourAnswer?.vote ?? null])).toEqual([
      ['classic', 'b'],
      ['spicy', null],
    ]);
    expect(today[0]?.reveal?.final).toBe(false);
    expect(today[1]?.reveal).toBeNull();
    expect(await daily.voteOf('luis-device', { ...DILEMMA, dilemmaId: 'classic-2026-12-10' })).toBe(
      'b',
    );
    expect(ofLuis?.today).toEqual([
      { ambience: 'classic', answered: true, missing: 2, toPredict: [] },
      { ambience: 'spicy', answered: false, missing: 3, toPredict: [] },
    ]);

    clock.advance(14 * HOUR_MS);
    await everyoneAnswers('classic');
    await everyoneAnswers('spicy');
    clock.advance(DAY_MS);
    const { week } = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });

    expect(week.ranking.map(({ points }) => points)).toEqual([40, 40, 40]);
  });

  describe('who joins during the day', () => {
    async function pabloJoinsAfterAnaAnswered() {
      const arranged = arrange();
      const { answer, get, join, losDelInsti } = arranged;
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'b' },
        ],
      });
      await join.execute({ leagueId, identity: 'pablo-device', nickname: 'Pablo', avatar: AVATAR });
      const { Pablo } = await membersOf(get, leagueId);
      return { ...arranged, leagueId, Ana: Ana!, Luis: Luis!, Marta: Marta!, Pablo: Pablo! };
    }

    it('plays it, predicting every other member', async () => {
      const { answer, get, leagueId, Ana, Luis, Marta } = await pabloJoinsAfterAnaAnswered();

      await answer.execute({
        leagueId,
        identity: 'pablo-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Ana, vote: 'a' },
          { playerId: Luis, vote: 'a' },
          { playerId: Marta, vote: 'a' },
        ],
      });

      const league = await get.execute({ leagueId, identity: 'pablo-device', language: 'es' });
      expect(league.today[0]?.yourAnswer?.vote).toBe('b');
    });

    it('is predicted later by whoever had answered, whose reveal hides their vote until then', async () => {
      const { answer, get, leagueId, list, predict, Ana, Luis, Marta, Pablo } =
        await pabloJoinsAfterAnaAnswered();
      await answer.execute({
        leagueId,
        identity: 'pablo-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Ana, vote: 'a' },
          { playerId: Luis, vote: 'a' },
          { playerId: Marta, vote: 'a' },
        ],
      });

      const before = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      const [ofAna] = await list.execute({ identity: 'ana-device' });
      await predict.execute({
        leagueId,
        identity: 'ana-device',
        day: '2026-12-10',
        ambience: 'classic',
        votePredictions: [{ playerId: Pablo, vote: 'b' }],
      });
      const after = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });

      expect(before.today[0]?.toPredict).toEqual([Pablo]);
      expect(before.today[0]?.answered).toEqual([Ana, Pablo]);
      expect(before.today[0]?.reveal?.votes).toEqual([{ memberId: Ana, vote: 'a' }]);
      expect(ofAna?.today[0]?.toPredict).toEqual(['Pablo']);
      expect(after.today[0]?.toPredict).toEqual([]);
      expect(after.today[0]?.reveal?.votes).toEqual([
        { memberId: Ana, vote: 'a' },
        { memberId: Pablo, vote: 'b' },
      ]);
      expect(after.today[0]?.yourAnswer?.votePredictions).toEqual([
        { playerId: Luis, vote: 'a' },
        { playerId: Marta, vote: 'b' },
        { playerId: Pablo, vote: 'b' },
      ]);
    });

    it('is not predicted once the day closed', async () => {
      const { clock, leagueId, predict, Pablo } = await pabloJoinsAfterAnaAnswered();
      clock.advance(14 * HOUR_MS);

      await expect(
        predict.execute({
          leagueId,
          identity: 'ana-device',
          day: '2026-12-10',
          ambience: 'classic',
          votePredictions: [{ playerId: Pablo, vote: 'b' }],
        }),
      ).rejects.toThrow(LeagueDayClosedError);
    });
  });

  it('shows whoever opens its link its name, its founder and its members, but not to someone under 18 when it plays the spicy dilemma', async () => {
    const { losDelInsti, preview } = arrange();
    const classic = await losDelInsti();
    const spicy = await losDelInsti(['spicy']);

    expect(await preview.execute({ leagueId: classic, identity: 'stranger-device' })).toMatchObject(
      {
        name: 'Los del insti',
        dailyDilemmas: ['classic'],
        founder: 'Ana',
        members: [{ nickname: 'Ana' }, { nickname: 'Luis' }, { nickname: 'Marta' }],
        full: false,
        member: false,
        takenOut: false,
      },
    );
    expect((await preview.execute({ leagueId: classic, identity: 'luis-device' })).member).toBe(
      true,
    );
    await expect(preview.execute({ leagueId: spicy, identity: 'minor-device' })).rejects.toThrow(
      AdultsOnlyLeagueError,
    );
  });

  describe('its members', () => {
    it('leave it, forgetting their answer of the open day', async () => {
      const { answer, get, leave, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      await leave.execute({ leagueId, identity: 'luis-device' });

      const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Marta']);
      expect(league.today[0]?.answered).toEqual([]);
    });

    it('leave it, and once nobody is left but those taken out, it is deleted', async () => {
      const { get, leave, losDelInsti, preview, takeOut } = arrange();
      const leagueId = await losDelInsti();
      const { Marta } = await membersOf(get, leagueId);
      await takeOut.execute({ leagueId, identity: 'ana-device', memberId: Marta! });

      await leave.execute({ leagueId, identity: 'luis-device' });
      await leave.execute({ leagueId, identity: 'ana-device' });

      await expect(preview.execute({ leagueId, identity: 'marta-device' })).rejects.toThrow(
        LeagueNotFoundError,
      );
    });

    it('change their nickname and their avatar, which everyone in the league sees', async () => {
      const { changeProfile, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const avatar = { face: 'face-07', hair: 'hair-49', color: 'coral' };

      await changeProfile.execute({
        leagueId,
        identity: 'luis-device',
        nickname: 'Luisito',
        avatar,
      });

      const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luisito', 'Marta']);
      expect(league.members[1]?.avatar).toEqual(avatar);
    });

    it('never take the nickname of another member', async () => {
      const { changeProfile, losDelInsti } = arrange();
      const leagueId = await losDelInsti();

      await expect(
        changeProfile.execute({
          leagueId,
          identity: 'luis-device',
          nickname: 'marta',
          avatar: AVATAR,
        }),
      ).rejects.toThrow(NicknameInTheLeagueError);
    });

    it('are taken out by the founder and brought back', async () => {
      const { bringBack, get, losDelInsti, takeOut } = arrange();
      const leagueId = await losDelInsti();
      const { Luis } = await membersOf(get, leagueId);

      await takeOut.execute({ leagueId, identity: 'ana-device', memberId: Luis! });
      const out = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      await expect(
        get.execute({ leagueId, identity: 'luis-device', language: 'es' }),
      ).rejects.toThrow(NotInTheLeagueError);
      await bringBack.execute({ leagueId, identity: 'ana-device', memberId: Luis! });

      expect(out.takenOut.map(({ nickname }) => nickname)).toEqual(['Luis']);
      expect(
        (await get.execute({ leagueId, identity: 'luis-device', language: 'es' })).members,
      ).toHaveLength(3);
    });

    it('find their leagues, with what is waiting for them', async () => {
      const { list, losDelInsti } = arrange();
      await losDelInsti();

      const leagues = await list.execute({ identity: 'luis-device' });

      expect(leagues).toEqual([
        expect.objectContaining({
          name: 'Los del insti',
          dailyDilemmas: ['classic'],
          today: [{ ambience: 'classic', answered: false, missing: 3, toPredict: [] }],
          revealReady: false,
          week: { position: 1, points: 0, closed: false },
          lastAnsweredOn: null,
        }),
      ]);
    });

    it('find their place in the ranking of the week once a day closed', async () => {
      const { answer, clock, get, list, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'b' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'marta-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'a' },
          { playerId: Luis!, vote: 'a' },
        ],
      });

      clock.advance(14 * HOUR_MS);
      const [losDelInstiOfLuis] = await list.execute({ identity: 'luis-device' });

      expect(losDelInstiOfLuis).toEqual(
        expect.objectContaining({
          revealReady: true,
          week: { position: 2, points: 70, closed: false },
          lastAnsweredOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        }),
      );
    });

    it('find their place in the week of the reveal, closed on a Monday', async () => {
      const { answer, clock, get, list, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      clock.advance(3 * DAY_MS);
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'a' },
          { playerId: Marta!, vote: 'b' },
        ],
      });

      clock.advance(DAY_MS);
      const [losDelInstiOfAna] = await list.execute({ identity: 'ana-device' });

      expect(losDelInstiOfAna).toEqual(
        expect.objectContaining({
          revealReady: true,
          week: { position: 1, points: expect.any(Number), closed: true },
        }),
      );
      expect(losDelInstiOfAna?.week.points).toBeGreaterThan(0);
    });

    it('find their place with the points of a day that closed at midnight', async () => {
      const { answer, clock, get, list, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'a' },
          { playerId: Marta!, vote: 'b' },
        ],
      });

      clock.advance(14 * HOUR_MS);
      const [losDelInstiOfLuis] = await list.execute({ identity: 'luis-device' });

      expect(losDelInstiOfLuis).toEqual(
        expect.objectContaining({
          revealReady: true,
          week: { position: 2, points: 0, closed: false },
        }),
      );
    });
  });

  describe('a member who rests', () => {
    it('is neither missing nor predicted, and says so to the league and on their home', async () => {
      const { get, list, losDelInsti, rest } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);

      await rest.execute({ leagueId, identity: 'marta-device' });

      const league = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      expect(league.members.map(({ resting, inactive }) => [resting, inactive])).toEqual([
        [false, false],
        [false, false],
        [true, false],
      ]);
      expect(league.today[0]?.missing).toEqual([Ana, Luis]);
      expect(league.today[0]?.missing).not.toContain(Marta);
      expect((await list.execute({ identity: 'marta-device' }))[0]?.resting).toBe(true);
      const [home] = await list.execute({ identity: 'luis-device' });
      expect(home).toMatchObject({ resting: false, today: [{ missing: 2 }] });
    });

    it('still did not answer the day that had closed, unlike who joins once it has', async () => {
      const { answer, clock, get, join, losDelInsti, rest } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await rest.execute({ leagueId, identity: 'luis-device' });
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [{ playerId: Marta!, vote: 'a' }],
      });
      clock.advance(14 * HOUR_MS);
      await join.execute({ leagueId, identity: 'pablo-device', nickname: 'Pablo', avatar: AVATAR });
      const seen = () => get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      const closed = (await seen()).previous[0];

      await rest.execute({ leagueId, identity: 'marta-device' });

      const { previous } = await seen();
      expect(closed?.votes).toEqual([{ memberId: Ana, vote: 'b' }]);
      expect(closed?.didNotAnswer).toEqual([Marta]);
      expect(closed?.didNotAnswer).not.toContain(Luis);
      expect(previous[0]?.didNotAnswer).toEqual([Marta]);
    });

    it('comes back by answering, without a prediction of anyone who rests', async () => {
      const { answer, get, losDelInsti, rest } = arrange();
      const leagueId = await losDelInsti();
      const { Ana } = await membersOf(get, leagueId);
      await rest.execute({ leagueId, identity: 'marta-device' });
      await rest.execute({ leagueId, identity: 'luis-device' });

      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [{ playerId: Ana!, vote: 'a' }],
      });

      const league = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      expect(league.members.map(({ resting }) => resting)).toEqual([false, false, true]);
    });

    it('is still predicted in the dilemma they had answered, and not waited for in the other', async () => {
      const { answer, get, losDelInsti, predict, join, rest } = arrange();
      const leagueId = await losDelInsti(['classic', 'spicy']);
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [Ana!, Marta!].map((playerId) => ({ playerId, vote: 'a' })),
      });

      await rest.execute({ leagueId, identity: 'luis-device' });

      const { today } = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      expect(today.map(({ missing }) => missing)).toEqual([
        [Ana, Marta],
        [Ana, Marta],
      ]);
      await expect(
        answer.execute({
          leagueId,
          identity: 'ana-device',
          ambience: 'classic',
          optionId: 'a',
          votePredictions: [{ playerId: Marta!, vote: 'a' }],
        }),
      ).rejects.toThrow(PredictionsMissingError);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'a',
        votePredictions: [Luis!, Marta!].map((playerId) => ({ playerId, vote: 'a' })),
      });
      await join.execute({ leagueId, identity: 'pablo-device', nickname: 'Pablo', avatar: AVATAR });
      const { Pablo } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'pablo-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [Ana!, Luis!, Marta!].map((playerId) => ({ playerId, vote: 'a' })),
      });
      await rest.execute({ leagueId, identity: 'pablo-device' });
      await predict.execute({
        leagueId,
        identity: 'ana-device',
        day: '2026-12-10',
        ambience: 'classic',
        votePredictions: [{ playerId: Pablo!, vote: 'b' }],
      });
    });
  });

  describe('what is kept', () => {
    it('forgets the answers of a day 23 hours after it closes, keeping the points', async () => {
      const { answer, clock, days, get, losDelInsti, sweep } = arrange();
      const leagueId = await losDelInsti();
      const { Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        ambience: 'classic',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      clock.advance((14 + 23) * HOUR_MS - 1);
      await sweep.execute();
      const kept = await days.find(leagueId, '2026-12-10', 'classic');
      expect(kept?.answeredMemberIds).toHaveLength(1);
      clock.advance(1);

      await sweep.execute();

      const day = await days.find(leagueId, '2026-12-10', 'classic');
      expect(day?.answeredMemberIds).toEqual([]);
      expect([...(day?.points?.values() ?? [])]).toEqual([0]);
    });

    it('hands over what was played a day just before forgetting its answers, once', async () => {
      const { answer, clock, get, leave, losDelInsti, played, sweep } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      for (const identity of ['ana-device', 'luis-device']) {
        await answer.execute({
          leagueId,
          identity,
          ambience: 'classic',
          optionId: identity === 'ana-device' ? 'b' : 'a',
          votePredictions: [Ana!, Luis!, Marta!]
            .filter((id) => id !== (identity === 'ana-device' ? Ana : Luis))
            .map((playerId) => ({ playerId, vote: 'a' })),
        });
      }
      clock.advance(14 * HOUR_MS);
      await sweep.execute();
      expect(played.alone).toEqual([]);
      await leave.execute({ leagueId, identity: 'luis-device' });
      clock.advance(DAY_MS);

      await sweep.execute();
      await sweep.execute();

      expect(played.alone).toHaveLength(1);
      const [game] = played.alone;
      expect(game).toMatchObject({
        day: '2026-12-10',
        variant: 'nominal',
        ambience: 'classic',
        dilemmaLanguage: null,
        timePerDilemmaSeconds: null,
        dilemmas: [{ dilemmaId: 'classic-2026-12-10', origin: 'daily', position: 0 }],
      });
      expect(game?.players).toEqual([
        { playerId: Ana, identity: 'ana-device', underEighteen: false },
        { playerId: Luis, identity: null, underEighteen: false },
        { playerId: Marta, identity: 'marta-device', underEighteen: false },
      ]);
      expect(
        game?.dilemmas[0]?.answers.map(({ playerId, vote, didNotVote, seal }) => ({
          playerId,
          vote,
          didNotVote,
          seal,
        })),
      ).toEqual([
        { playerId: Ana, vote: 'b', didNotVote: null, seal: null },
        { playerId: Luis, vote: 'a', didNotVote: null, seal: null },
        { playerId: Marta, vote: null, didNotVote: 'not-answered', seal: null },
      ]);
    });

    it('deletes a league nobody answered in for 30 days', async () => {
      const { clock, get, losDelInsti, sweep } = arrange();
      const leagueId = await losDelInsti();

      clock.advance(30 * DAY_MS);
      await sweep.execute();

      await expect(
        get.execute({ leagueId, identity: 'ana-device', language: 'es' }),
      ).rejects.toThrow(LeagueNotFoundError);
    });
  });
});

describe('the personal data in the leagues', () => {
  it('are exported, and erased with what the others predicted about the player', async () => {
    const leagues = new InMemoryLeagueRepository();
    const days = new InMemoryLeagueDayRepository();
    const daily = new InMemoryDailyDilemmas();
    daily.schedule('2026-12-10', 'classic', DILEMMA);
    const clock = new ManualClock(THURSDAY_MORNING);
    const seals = new InMemorySealProvider(
      new Map([
        ['ana-device', ADULT],
        ['luis-device', ADULT],
      ]),
    );
    const ids = new SequentialIdGenerator();
    const { leagueId } = await new FoundLeagueUseCase(
      leagues,
      new SequentialLinkIdGenerator(),
      ids,
      clock,
      seals,
      new InMemoryUsage(),
    ).execute({
      identity: 'ana-device',
      nickname: 'Ana',
      avatar: AVATAR,
      name: 'Los del insti',
      dailyDilemmas: ['classic'],
      timeZone: 'Europe/Madrid',
    });
    await new JoinLeagueUseCase(leagues, ids, clock, seals, new InMemoryUsage()).execute({
      leagueId,
      identity: 'luis-device',
      nickname: 'Luis',
      avatar: AVATAR,
    });
    const answer = new AnswerLeagueDayUseCase(
      leagues,
      days,
      daily,
      clock,
      seals,
      new InMemoryUsage(),
    );
    const league = (await leagues.findById(leagueId))!;
    const [ana, luis] = league.members.map(({ id }) => id) as [string, string];
    await answer.execute({
      leagueId,
      identity: 'ana-device',
      ambience: 'classic',
      optionId: 'a',
      votePredictions: [{ playerId: luis, vote: 'b' }],
    });
    await answer.execute({
      leagueId,
      identity: 'luis-device',
      ambience: 'classic',
      optionId: 'b',
      votePredictions: [{ playerId: ana, vote: 'a' }],
    });

    clock.advance(14 * HOUR_MS);
    await new SweepLeaguesUseCase(leagues, days, clock, new InMemoryPlayedGames()).execute();

    const exported = await new ExportLeaguesUseCase(leagues, days).execute('luis-device');
    await new EraseGameDataUseCase(
      new InMemoryRoomRepository(),
      new InMemoryGameRepository(),
      new InMemoryPlayerNotifier(),
      clock,
      new SequentialRandomness(),
      undefined,
      { leagues, days },
    ).execute('luis-device');

    expect(exported?.leagues[0]).toMatchObject({
      name: 'Los del insti',
      nickname: 'Luis',
      founder: false,
      days: [
        {
          day: '2026-12-10',
          ambience: 'classic',
          vote: 'b',
          votePredictions: [{ nickname: 'Ana', vote: 'a' }],
          titles: {
            minority: false,
            majority: false,
            predictions: [{ nickname: 'Ana', right: true }],
            predictedBy: [{ nickname: 'Ana', right: true }],
          },
        },
      ],
    });
    const after = (await leagues.findById(leagueId))!;
    expect(after.members.map(({ nickname }) => nickname)).toEqual(['Ana']);
    const day = (await days.find(leagueId, '2026-12-10', 'classic'))!;
    expect(day.answeredMemberIds).toEqual([ana]);
    expect(day.answerOf(ana)?.votePredictions).toEqual([]);
    expect([...(day.points?.keys() ?? [])]).toEqual([ana]);
    expect(day.tally).toEqual({
      votes: [{ memberId: ana, minority: false, majority: false }],
      hits: [],
    });
    expect(await new ExportLeaguesUseCase(leagues, days).execute('luis-device')).toBeUndefined();
  });

  it('records its use for the analytics: never a vote nor a prediction', async () => {
    const { answer, bringBack, get, leave, losDelInsti, remind, takeOut, usage } = arrange();
    const leagueId = await losDelInsti();
    const { Ana, Luis, Marta } = await membersOf(get, leagueId);

    await answer.execute({
      leagueId,
      identity: 'luis-device',
      ambience: 'classic',
      optionId: 'a',
      votePredictions: [
        { playerId: Ana!, vote: 'b' },
        { playerId: Marta!, vote: 'a' },
      ],
    });
    await remind.execute({ leagueId, identity: 'luis-device' });
    await takeOut.execute({ leagueId, identity: 'ana-device', memberId: Marta! });
    await bringBack.execute({ leagueId, identity: 'ana-device', memberId: Marta! });
    await leave.execute({ leagueId, identity: 'luis-device' });

    expect(usage.facts).toEqual([
      {
        kind: 'league-founded',
        identity: 'ana-device',
        leagueId,
        dailyDilemmas: ['classic'],
      },
      { kind: 'league-joined', identity: 'luis-device', leagueId },
      { kind: 'league-joined', identity: 'marta-device', leagueId },
      { kind: 'league-answered', identity: 'luis-device', leagueId, playing: 3 },
      { kind: 'league-reminded', identity: 'luis-device', leagueId },
      { kind: 'league-left', identity: 'marta-device', leagueId, by: 'founder' },
      { kind: 'league-joined', identity: 'marta-device', leagueId },
      { kind: 'league-left', identity: 'luis-device', leagueId, by: 'member' },
    ]);
    expect(Luis).toBeDefined();
  });

  it('takes a report of today’s dilemma to Moderation, once per member, without telling the others', async () => {
    const { get, losDelInsti, report, reports } = arrange();
    const leagueId = await losDelInsti();
    const input = {
      leagueId,
      identity: 'luis-device',
      ambience: 'classic' as const,
      reason: 'offensive',
      language: 'es',
    };

    await report.execute({ ...input, comment: '  Muy duro  ' });

    expect(reports.reports).toEqual([
      expect.objectContaining({
        dilemmaId: 'classic-2026-12-10',
        version: 1,
        reason: 'offensive',
        comment: 'Muy duro',
        language: 'es',
        identity: 'luis-device',
      }),
    ]);
    await expect(report.execute(input)).rejects.toThrow(DilemmaAlreadyReportedError);
    const luis = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
    const ana = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
    expect(luis.today[0]?.reported).toBe(true);
    expect(ana.today[0]?.reported).toBe(false);
    await expect(report.execute({ ...input, identity: 'stranger-device' })).rejects.toThrow(
      NotInTheLeagueError,
    );
  });
});
