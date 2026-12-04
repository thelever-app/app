import { describe, expect, it } from 'vitest';
import { InMemoryDailyDilemmas } from '../../../adapters/in-memory/in-memory-daily-dilemmas.ts';
import { InMemoryLeagueDayRepository } from '../../../adapters/in-memory/in-memory-league-day-repository.ts';
import { InMemoryLeagueRepository } from '../../../adapters/in-memory/in-memory-league-repository.ts';
import { InMemorySealProvider } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { ManualClock } from '../../../adapters/in-memory/manual-clock.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import { SequentialLinkIdGenerator } from '../../../adapters/in-memory/sequential-link-id-generator.ts';
import { AdultsOnlyLeagueError } from '../../../domain/errors/adults-only-league.error.ts';
import { AlreadyAnsweredTheDayError } from '../../../domain/errors/already-answered-the-day.error.ts';
import { LeagueNotFoundError } from '../../../domain/errors/league-not-found.error.ts';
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
import { LeaveLeagueUseCase } from '../../use-cases/leave-league.use-case.ts';
import { ListYourLeaguesUseCase } from '../../use-cases/list-your-leagues.use-case.ts';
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
const AVATAR = { face: 'face-01', color: 'teal' };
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
    join,
    leave: new LeaveLeagueUseCase(leagues, days, clock, usage),
    takeOut: new TakeOutOfLeagueUseCase(leagues, usage),
    bringBack: new BringBackToLeagueUseCase(leagues, usage),
    list: new ListYourLeaguesUseCase(leagues, days, daily, clock),
    sweep: new SweepLeaguesUseCase(leagues, days, clock),
    /** «Los del insti» of Ana, with Luis and Marta, in Madrid. */
    async losDelInsti(ambience: 'classic' | 'spicy' = 'classic') {
      const { leagueId } = await found.execute({
        identity: 'ana-device',
        nickname: 'Ana',
        avatar: AVATAR,
        name: 'Los del insti',
        ambience,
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
  it('is founded by an adult or, if Classic, by anyone', async () => {
    const { found } = arrange();
    const minor = {
      identity: 'minor-device',
      nickname: 'Menor',
      avatar: AVATAR,
      name: 'Los peques',
      timeZone: 'Europe/Madrid',
    };

    await expect(found.execute({ ...minor, ambience: 'spicy' })).rejects.toThrow(
      AdultsOnlyLeagueError,
    );
    await expect(found.execute({ ...minor, ambience: 'classic' })).resolves.toBeDefined();
  });

  it('shows its members and today’s dilemma of its ambience to its members only', async () => {
    const { get, losDelInsti } = arrange();
    const leagueId = await losDelInsti();

    const league = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });

    expect(league.name).toBe('Los del insti');
    expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis', 'Marta']);
    expect(league.today).toMatchObject({
      day: '2026-12-10',
      endsAt: new Date('2026-12-10T23:00:00Z'),
      dilemma: { dilemmaId: 'classic-2026-12-10' },
      answered: [],
      yourVoteOfTheDay: null,
      reveal: null,
    });
    await expect(
      get.execute({ leagueId, identity: 'stranger-device', language: 'es' }),
    ).rejects.toThrow(NotInTheLeagueError);
    await expect(
      get.execute({ leagueId: 'nowhere', identity: 'ana-device', language: 'es' }),
    ).rejects.toThrow(LeagueNotFoundError);
  });

  describe('playing the day', () => {
    it('casts the vote of the day of a member who had not voted, and takes their predictions', async () => {
      const { answer, daily, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta } = await membersOf(get, leagueId);

      await answer.execute({
        leagueId,
        identity: 'luis-device',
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
      expect(league.today?.answered).toHaveLength(1);
      expect(league.today?.yourAnswer).toBeNull();
    });

    it('takes the vote given alone, so the member only predicts', async () => {
      const { answer, daily, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Marta, Luis } = await membersOf(get, leagueId);
      daily.voteAlone('luis-device', { ...DILEMMA, dilemmaId: 'classic-2026-12-10' }, 'b');

      expect(
        (await get.execute({ leagueId, identity: 'luis-device', language: 'es' })).today
          ?.yourVoteOfTheDay,
      ).toBe('b');
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        optionId: null,
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      const league = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      expect(league.today?.yourAnswer).toEqual({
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
          optionId: 'a',
          votePredictions: [
            { playerId: Ana!, vote: 'b' },
            { playerId: Marta!, vote: 'a' },
          ],
        });
      await luisAnswers();

      await expect(luisAnswers()).rejects.toThrow(AlreadyAnsweredTheDayError);
    });

    it('closes when everyone has answered and shows the reveal with the points of the day', async () => {
      const { answer, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'b' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'marta-device',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'a' },
          { playerId: Luis!, vote: 'a' },
        ],
      });

      const { today, week } = await get.execute({
        leagueId,
        identity: 'luis-device',
        language: 'es',
      });

      expect(today?.reveal?.points).toEqual([
        { memberId: Ana, points: 80 },
        { memberId: Luis, points: 70 },
        { memberId: Marta, points: 40 },
      ]);
      expect(today?.reveal?.votes).toEqual([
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

    it('lets a member like the dilemma of a reveal, and take it back, once the day closed', async () => {
      const { answer, get, like, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      const day = '2026-12-10';
      await expect(
        like.execute({ leagueId, identity: 'luis-device', day, liked: true }),
      ).rejects.toThrow(LeagueDayNotRevealedError);
      for (const [identity, others] of [
        ['ana-device', [Luis!, Marta!]],
        ['luis-device', [Ana!, Marta!]],
        ['marta-device', [Ana!, Luis!]],
      ] as const) {
        await answer.execute({
          leagueId,
          identity,
          optionId: 'a',
          votePredictions: others.map((playerId) => ({ playerId, vote: 'a' })),
        });
      }

      await like.execute({ leagueId, identity: 'luis-device', day, liked: true });
      const liked = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });
      await like.execute({ leagueId, identity: 'luis-device', day, liked: false });
      const unliked = await get.execute({ leagueId, identity: 'luis-device', language: 'es' });

      expect(liked.today?.reveal?.youLiked).toBe(true);
      expect(unliked.today?.reveal?.youLiked).toBe(false);
    });

    it('closes at the midnight of the league, and the next day shows its reveal', async () => {
      const { answer, clock, get, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      clock.advance(14 * HOUR_MS);
      const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });

      expect(league.today?.day).toBe('2026-12-11');
      expect(league.today?.dilemma?.dilemmaId).toBe('classic-2026-12-11');
      expect(league.previous?.day).toBe('2026-12-10');
      expect(league.previous?.votes.map(({ vote }) => vote)).toEqual(['b']);
    });
  });

  it('plays the spicy dilemma when it is Spicy, and takes nobody under 18', async () => {
    const { get, join, losDelInsti } = arrange();
    const leagueId = await losDelInsti('spicy');

    expect(
      (await get.execute({ leagueId, identity: 'ana-device', language: 'es' })).today?.dilemma
        ?.dilemmaId,
    ).toBe('spicy-2026-12-10');
    await expect(
      join.execute({ leagueId, identity: 'minor-device', nickname: 'Menor', avatar: AVATAR }),
    ).rejects.toThrow(AdultsOnlyLeagueError);
  });

  it('shows whoever opens its link its name, its founder and its members, but not to someone under 18 when Spicy', async () => {
    const { losDelInsti, preview } = arrange();
    const classic = await losDelInsti();
    const spicy = await losDelInsti('spicy');

    expect(await preview.execute({ leagueId: classic, identity: 'stranger-device' })).toMatchObject(
      {
        name: 'Los del insti',
        ambience: 'classic',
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
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'a' },
        ],
      });

      await leave.execute({ leagueId, identity: 'luis-device' });

      const league = await get.execute({ leagueId, identity: 'ana-device', language: 'es' });
      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Marta']);
      expect(league.today?.answered).toEqual([]);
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
          answered: false,
          missing: 3,
          revealReady: false,
          week: { position: 1, points: 0, closed: false },
        }),
      ]);
    });

    it('find their place in the ranking of the week once a day closed', async () => {
      const { answer, get, list, losDelInsti } = arrange();
      const leagueId = await losDelInsti();
      const { Ana, Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'b' },
          { playerId: Marta!, vote: 'b' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'marta-device',
        optionId: 'a',
        votePredictions: [
          { playerId: Ana!, vote: 'a' },
          { playerId: Luis!, vote: 'a' },
        ],
      });

      const [losDelInstiOfLuis] = await list.execute({ identity: 'luis-device' });

      expect(losDelInstiOfLuis).toEqual(
        expect.objectContaining({
          revealReady: true,
          week: { position: 2, points: 70, closed: false },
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
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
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
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      await answer.execute({
        leagueId,
        identity: 'luis-device',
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

  describe('what is kept', () => {
    it('forgets the answers of a day 24 hours after it closes, keeping the points', async () => {
      const { answer, clock, days, get, losDelInsti, sweep } = arrange();
      const leagueId = await losDelInsti();
      const { Luis, Marta } = await membersOf(get, leagueId);
      await answer.execute({
        leagueId,
        identity: 'ana-device',
        optionId: 'b',
        votePredictions: [
          { playerId: Luis!, vote: 'a' },
          { playerId: Marta!, vote: 'a' },
        ],
      });
      clock.advance(14 * HOUR_MS + DAY_MS);

      await sweep.execute();

      const day = await days.find(leagueId, '2026-12-10');
      expect(day?.answeredMemberIds).toEqual([]);
      expect([...(day?.points?.values() ?? [])]).toEqual([0]);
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
      ambience: 'classic',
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
      optionId: 'a',
      votePredictions: [{ playerId: luis, vote: 'b' }],
    });
    await answer.execute({
      leagueId,
      identity: 'luis-device',
      optionId: 'b',
      votePredictions: [{ playerId: ana, vote: 'a' }],
    });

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
      days: [{ day: '2026-12-10', vote: 'b', votePredictions: [{ nickname: 'Ana', vote: 'a' }] }],
    });
    const after = (await leagues.findById(leagueId))!;
    expect(after.members.map(({ nickname }) => nickname)).toEqual(['Ana']);
    const day = (await days.find(leagueId, '2026-12-10'))!;
    expect(day.answeredMemberIds).toEqual([ana]);
    expect(day.answerOf(ana)?.votePredictions).toEqual([]);
    expect([...(day.points?.keys() ?? [])]).toEqual([ana]);
    expect(await new ExportLeaguesUseCase(leagues, days).execute('luis-device')).toBeUndefined();
  });

  it('records its use for the analytics: never a vote nor a prediction', async () => {
    const { answer, bringBack, get, leave, losDelInsti, remind, takeOut, usage } = arrange();
    const leagueId = await losDelInsti();
    const { Ana, Luis, Marta } = await membersOf(get, leagueId);

    await answer.execute({
      leagueId,
      identity: 'luis-device',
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
      { kind: 'league-founded', identity: 'ana-device', leagueId, ambience: 'classic' },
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
    const input = { leagueId, identity: 'luis-device', reason: 'offensive', language: 'es' };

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
    expect(luis.today?.reported).toBe(true);
    expect(ana.today?.reported).toBe(false);
    await expect(report.execute({ ...input, identity: 'stranger-device' })).rejects.toThrow(
      NotInTheLeagueError,
    );
  });
});
