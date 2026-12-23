import { describe, expect, it } from 'vitest';
import { InMemoryBlockedCreators } from '../../../adapters/in-memory/in-memory-blocked-creators.ts';
import { InMemoryDailyRequests } from '../../../adapters/in-memory/in-memory-daily-requests.ts';
import { InMemoryDailyReminderRepository } from '../../../adapters/in-memory/in-memory-daily-reminder-repository.ts';
import { InMemoryDailySchedule } from '../../../adapters/in-memory/in-memory-daily-schedule.ts';
import { InMemoryDailyVoteRepository } from '../../../adapters/in-memory/in-memory-daily-vote-repository.ts';
import { InMemoryDilemmaRepository } from '../../../adapters/in-memory/in-memory-dilemma-repository.ts';
import { InMemoryWorldNicknameRepository } from '../../../adapters/in-memory/in-memory-world-nickname-repository.ts';
import { InMemoryWorldPointsRepository } from '../../../adapters/in-memory/in-memory-world-points-repository.ts';
import { InMemoryWorldResultRepository } from '../../../adapters/in-memory/in-memory-world-result-repository.ts';
import { RecordingWorldNicknameReports } from '../../../adapters/in-memory/recording-world-nickname-reports.ts';
import { Dilemma } from '../../../domain/entities/dilemma.ts';
import { FixedIdGenerator } from '../../../domain/test/support/fixed-id-generator.ts';
import { NoDailyVoteError } from '../../errors/no-daily-vote.error.ts';
import { NotTodayError } from '../../errors/not-today.error.ts';
import { WorldAlreadyPredictedError } from '../../errors/world-already-predicted.error.ts';
import { WorldNicknameNotFoundError } from '../../errors/world-nickname-not-found.error.ts';
import { WorldRankingOnlyForAdultsError } from '../../errors/world-ranking-only-for-adults.error.ts';
import { WorldResultAlreadySeenError } from '../../errors/world-result-already-seen.error.ts';
import { CastDailyVoteUseCase } from '../../use-cases/cast-daily-vote.use-case.ts';
import {
  EraseDilemmasDataUseCase,
  ExportDilemmasDataUseCase,
} from '../../use-cases/dilemmas-personal-data.use-case.ts';
import { ForgetWorldRankingOfUseCase } from '../../use-cases/forget-world-ranking-of.use-case.ts';
import { GetDailyDilemmasUseCase } from '../../use-cases/get-daily-dilemmas.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';
import {
  ChooseWorldNicknameUseCase,
  ForgetClosedWorldWeeksUseCase,
  GetWorldRankingUseCase,
  PredictTheWorldUseCase,
  CanPredictTheWorldUseCase,
  ReportWorldNicknameUseCase,
  ScoreWorldPointsUseCase,
  WithdrawWorldNicknameUseCase,
} from '../../use-cases/world-ranking.use-cases.ts';

/** Noon in Madrid on Monday 14 December 2026. */
const MONDAY = new Date('2026-12-14T11:00:00Z');

/** When Monday 14 December 2026 has ended everywhere: midnight at UTC−12. */
const MONDAY_ENDS_EVERYWHERE = new Date('2026-12-15T12:00:00Z');

const AVATAR = { face: 'face-03', hair: 'hair-29', color: 'turquoise' } as const;

function daily(id: string, minimumAge: 16 | 18): Dilemma {
  const dilemma = Dilemma.create(
    {
      text: `TestQuestion${id}`,
      language: 'es',
      name: `TestName${id}`,
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: [],
      minimumAge,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator(id, `${id}-a`, `${id}-b`, `${id}-public`),
  );
  dilemma.argue({
    options: [
      { optionId: `${id}-a`, for: 'TestFor', against: 'TestAgainst' },
      { optionId: `${id}-b`, for: 'TestFor', against: 'TestAgainst' },
    ],
  });
  return dilemma;
}

async function ranking() {
  let now = MONDAY;
  const clock = { now: () => now };
  const dilemmas = new InMemoryDilemmaRepository();
  const classic = daily('classic', 16);
  await dilemmas.save(classic);
  await dilemmas.save(
    Dilemma.translate(
      classic,
      {
        language: 'en',
        name: 'TestNameEn',
        text: 'TestQuestionEn',
        options: ['TestOptionAEn', 'TestOptionBEn'],
        tags: [],
      },
      new FixedIdGenerator('classic-en', 'classic-en-a', 'classic-en-b', 'classic-en-public'),
    ),
  );
  await dilemmas.save(daily('spicy', 18));
  const schedule = new InMemoryDailySchedule();
  await schedule.replace(
    Array.from({ length: 31 }, (_, index) => `2026-12-${String(index + 1).padStart(2, '0')}`)
      .concat(
        Array.from({ length: 28 }, (_, index) => `2027-01-${String(index + 1).padStart(2, '0')}`),
      )
      .flatMap((day) => [
        { day, ambience: 'classic' as const, dilemmaId: 'classic' },
        { day, ambience: 'spicy' as const, dilemmaId: 'spicy' },
      ]),
  );
  const votes = new InMemoryDailyVoteRepository();
  const results = new InMemoryWorldResultRepository(
    async (id) => (await dilemmas.findById(id))?.version,
  );
  const points = new InMemoryWorldPointsRepository();
  const nicknames = new InMemoryWorldNicknameRepository();
  const reports = new RecordingWorldNicknameReports();
  const cast = new CastDailyVoteUseCase(
    dilemmas,
    schedule,
    votes,
    results,
    clock,
    new InMemoryDailyReminderRepository(),
  );
  const world = {
    clock,
    votes,
    results,
    points,
    nicknames,
    reports,
    at: (instant: Date) => {
      now = instant;
    },
    /** A vote of the day, alone with a prediction of the world, or in a league without one. */
    vote: async (
      identity: string,
      {
        day = '2026-12-14',
        ambience = 'classic' as 'classic' | 'spicy',
        option = 'a' as 'a' | 'b',
        prediction = null as readonly [number, number] | null,
      } = {},
    ) => {
      const previous = now;
      now = new Date(`${day}T11:00:00Z`);
      await cast.execute({
        identity,
        day,
        ambience,
        language: 'es',
        optionId: `${ambience}-${option}`,
        worldPrediction: prediction && [
          { optionId: `${ambience}-a`, share: prediction[0] },
          { optionId: `${ambience}-b`, share: prediction[1] },
        ],
        underEighteen: false,
      });
      now = previous;
    },
    score: new ScoreWorldPointsUseCase(votes, dilemmas, results, points, clock),
    forget: new ForgetClosedWorldWeeksUseCase(points, clock),
    get: new GetWorldRankingUseCase(points, nicknames, votes, dilemmas, results, clock),
    choose: new ChooseWorldNicknameUseCase(nicknames, new FixedIdGenerator('n1', 'n2', 'n3')),
    report: new ReportWorldNicknameUseCase(nicknames, reports, clock),
    withdraw: new WithdrawWorldNicknameUseCase(nicknames),
    predict: new PredictTheWorldUseCase(dilemmas, votes, clock),
    canPredict: new CanPredictTheWorldUseCase(votes, clock),
    daily: new GetDailyDilemmasUseCase(dilemmas, schedule, votes, results, clock),
  };
  return world;
}

type World = Awaited<ReturnType<typeof ranking>>;

/**
 * Four players vote A and one votes B, so the world splits 80 % and 20 %: whoever predicted
 * 60 % and 40 % scores 80 points, whoever predicted 80 % and 20 % scores 100.
 */
async function aDayOfFive(
  world: World,
  { day = '2026-12-14', ambience = 'classic' as 'classic' | 'spicy' } = {},
): Promise<void> {
  await world.vote('ana', { day, ambience, prediction: [60, 40] });
  await world.vote('bea', { day, ambience, prediction: [80, 20] });
  await world.vote('carla', { day, ambience });
  await world.vote('dani', { day, ambience });
  await world.vote('eva', { day, ambience, option: 'b', prediction: [0, 100] });
  await world.results.publish(5);
}

const ANA_THIS_WEEK = { ambience: 'classic', identity: 'ana', underEighteen: false } as const;

describe('ScoreWorldPointsUseCase', () => {
  it('gives the points of each prediction of the world when the day ends everywhere', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    world.at(MONDAY_ENDS_EVERYWHERE);

    await world.score.execute();

    expect(world.points.all()).toEqual([
      { identity: 'ana', day: '2026-12-14', ambience: 'classic', points: 80 },
      { identity: 'bea', day: '2026-12-14', ambience: 'classic', points: 100 },
      { identity: 'eva', day: '2026-12-14', ambience: 'classic', points: 20 },
    ]);
  });

  it('gives no points while the day is today somewhere', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    world.at(new Date(MONDAY_ENDS_EVERYWHERE.getTime() - 1));

    await world.score.execute();

    expect(world.points.all()).toEqual([]);
  });

  it('gives no points to a vote in a league without a prediction of the world', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    world.at(MONDAY_ENDS_EVERYWHERE);

    await world.score.execute();

    expect(world.points.all().map(({ identity }) => identity)).not.toContain('carla');
  });

  it('gives no points for a daily dilemma whose world result has fewer than 5 answers', async () => {
    const world = await ranking();
    await world.vote('ana', { prediction: [60, 40] });
    await world.vote('bea', { prediction: [80, 20] });
    await world.vote('carla');
    await world.vote('dani');
    world.at(MONDAY_ENDS_EVERYWHERE);

    await world.score.execute();

    expect(world.points.all()).toEqual([]);
  });

  it('scores against the last world result published, not the answers since', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    await world.vote('fran', { option: 'b' });
    world.at(MONDAY_ENDS_EVERYWHERE);

    await world.score.execute();

    expect(world.points.all()[0]).toEqual({
      identity: 'ana',
      day: '2026-12-14',
      ambience: 'classic',
      points: 80,
    });
  });

  it('gives each daily dilemma its own points', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    await aDayOfFive(world, { ambience: 'spicy' });
    world.at(MONDAY_ENDS_EVERYWHERE);

    await world.score.execute();

    expect(world.points.all().filter(({ identity }) => identity === 'ana')).toEqual([
      { identity: 'ana', day: '2026-12-14', ambience: 'classic', points: 80 },
      { identity: 'ana', day: '2026-12-14', ambience: 'spicy', points: 80 },
    ]);
  });

  it('keeps the points it gave the first time, every hour after', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    world.at(MONDAY_ENDS_EVERYWHERE);
    await world.score.execute();
    world.at(new Date(MONDAY_ENDS_EVERYWHERE.getTime() + 60 * 60 * 1000));

    await world.score.execute();

    expect(world.points.all()).toHaveLength(3);
  });
});

describe('GetWorldRankingUseCase', () => {
  async function aWeek(world: World) {
    // Monday: ana 80, bea 100, eva 20. Tuesday: ana 100, bea 80.
    await aDayOfFive(world);
    world.at(MONDAY_ENDS_EVERYWHERE);
    await world.score.execute();
    await world.vote('ana', { day: '2026-12-15', prediction: [80, 20] });
    await world.vote('bea', { day: '2026-12-15', prediction: [60, 40] });
    await world.vote('carla', { day: '2026-12-15' });
    await world.vote('dani', { day: '2026-12-15' });
    await world.vote('eva', { day: '2026-12-15', option: 'b' });
    await world.results.publish(5);
    world.at(new Date('2026-12-16T12:00:00Z'));
    await world.score.execute();
  }

  it('shows where the player stands this week, among how many, and the first ones', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    world.at(MONDAY_ENDS_EVERYWHERE);
    await world.score.execute();

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-15' });

    expect(week).toMatchObject({
      week: { from: '2026-12-14', to: '2026-12-20' },
      players: 3,
      mine: { place: 2, points: 80 },
      first: [
        { place: 1, points: 100, nickname: null, yours: false },
        { place: 2, points: 80, nickname: null, yours: true },
        { place: 3, points: 20, nickname: null, yours: false },
      ],
    });
  });

  it('gives those with the same points the same place', async () => {
    const world = await ranking();
    await aWeek(world);

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-16' });

    expect(week.first.map(({ place, points }) => [place, points])).toEqual([
      [1, 180],
      [1, 180],
      [3, 20],
    ]);
  });

  it('shows the first 20 places', async () => {
    const world = await ranking();
    for (let at = 0; at < 25; at++) {
      await world.points.keep([
        { identity: `player-${at}`, day: '2026-12-14', ambience: 'classic', points: 100 - at },
      ]);
    }

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-15' });

    expect(week.players).toBe(25);
    expect(week.first).toHaveLength(20);
    expect(week.mine).toBeNull();
  });

  it('does not count today until the day ends, and says how many points it will give', async () => {
    const world = await ranking();
    await aDayOfFive(world);

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-14' });

    expect(week.mine).toBeNull();
    expect(week.today).toBe(80);
  });

  it('says nothing of today without a prediction of the world', async () => {
    const world = await ranking();
    await aDayOfFive(world);

    const week = await world.get.execute({
      ...ANA_THIS_WEEK,
      identity: 'carla',
      day: '2026-12-14',
    });

    expect(week.today).toBeNull();
  });

  it('starts from zero every Monday, and shows where the player finished last week', async () => {
    const world = await ranking();
    await aWeek(world);
    world.at(new Date('2026-12-22T12:00:00Z'));
    await world.score.execute();

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-22' });

    expect(week.week).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(week.players).toBe(0);
    expect(week.mine).toBeNull();
    expect(week.lastWeek).toEqual({ place: 1, players: 3 });
  });

  it('shows no last week while its Sunday is still today somewhere', async () => {
    const world = await ranking();
    await aWeek(world);
    world.at(new Date('2026-12-21T10:00:00Z'));

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-21' });

    expect(week.lastWeek).toBeNull();
  });

  it('shows each daily dilemma in its own world ranking', async () => {
    const world = await ranking();
    await aDayOfFive(world, { ambience: 'spicy' });
    world.at(MONDAY_ENDS_EVERYWHERE);
    await world.score.execute();

    const classic = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-15' });
    const spicy = await world.get.execute({
      ...ANA_THIS_WEEK,
      ambience: 'spicy',
      day: '2026-12-15',
    });

    expect(classic.players).toBe(0);
    expect(spicy.mine).toEqual({ place: 2, points: 80 });
  });

  it('shows the spicy world ranking only to adults', async () => {
    const world = await ranking();

    await expect(
      world.get.execute({
        ...ANA_THIS_WEEK,
        ambience: 'spicy',
        underEighteen: true,
        day: '2026-12-14',
      }),
    ).rejects.toThrow(WorldRankingOnlyForAdultsError);
  });

  it('only shows the week of a day that is today somewhere', async () => {
    const world = await ranking();

    await expect(world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-01' })).rejects.toThrow(
      NotTodayError,
    );
  });

  it('shows each player with their world nickname, and the others as anonymous', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    world.at(MONDAY_ENDS_EVERYWHERE);
    await world.score.execute();
    await world.choose.execute({ identity: 'bea', nickname: 'Lucía', avatar: AVATAR });

    const week = await world.get.execute({ ...ANA_THIS_WEEK, day: '2026-12-15' });

    expect(week.nickname).toBeNull();
    expect(week.first[0]!.nickname).toEqual({ id: 'n1', nickname: 'Lucía', avatar: AVATAR });
    expect(week.first[1]!.nickname).toBeNull();
  });
});

describe('ForgetClosedWorldWeeksUseCase', () => {
  it('forgets a week 8 weeks after it ends everywhere, and keeps those after it', async () => {
    const world = await ranking();
    await world.points.keep([
      { identity: 'ana', day: '2026-12-20', ambience: 'classic', points: 80 },
      { identity: 'ana', day: '2026-12-21', ambience: 'classic', points: 70 },
    ]);
    // Sunday 20 December ends everywhere on Monday 21 at 12:00 UTC.
    world.at(new Date('2027-02-15T11:59:59Z'));
    await world.forget.execute();
    expect(world.points.all()).toHaveLength(2);

    world.at(new Date('2027-02-15T12:00:00Z'));
    await world.forget.execute();

    expect(world.points.all()).toEqual([
      { identity: 'ana', day: '2026-12-21', ambience: 'classic', points: 70 },
    ]);
  });
});

describe('ChooseWorldNicknameUseCase', () => {
  it('gives the player a world nickname and an avatar, and changes them keeping its id', async () => {
    const world = await ranking();

    await world.choose.execute({ identity: 'ana', nickname: 'Lucía', avatar: AVATAR });
    await world.choose.execute({ identity: 'ana', nickname: 'Lu', avatar: AVATAR });

    expect((await world.nicknames.findOf('ana'))?.toSnapshot()).toEqual({
      id: 'n1',
      identity: 'ana',
      nickname: 'Lu',
      avatar: AVATAR,
    });
  });
});

describe('ReportWorldNicknameUseCase', () => {
  it('hands Moderation the report with who goes by the nickname', async () => {
    const world = await ranking();
    await world.choose.execute({ identity: 'bea', nickname: 'Lucía', avatar: AVATAR });

    await world.report.execute({
      identity: 'ana',
      nicknameId: 'n1',
      reason: 'offensive',
      comment: 'TestComment',
    });

    expect(world.reports.reports()).toEqual([
      {
        nickname: 'Lucía',
        owner: 'bea',
        reason: 'offensive',
        comment: 'TestComment',
        identity: 'ana',
        at: MONDAY,
      },
    ]);
  });

  it('cannot report a world nickname that is no longer there', async () => {
    const world = await ranking();

    await expect(
      world.report.execute({ identity: 'ana', nicknameId: 'n1', reason: 'other', comment: null }),
    ).rejects.toThrow(WorldNicknameNotFoundError);
  });
});

describe('WithdrawWorldNicknameUseCase', () => {
  it('takes away the world nickname the team withdraws, so its player shows as anonymous', async () => {
    const world = await ranking();
    await world.choose.execute({ identity: 'bea', nickname: 'Lucía', avatar: AVATAR });

    await world.withdraw.execute({ owner: 'bea', nickname: 'lucia' });

    expect(await world.nicknames.findOf('bea')).toBeUndefined();
  });

  it('keeps a world nickname the player changed since it was reported', async () => {
    const world = await ranking();
    await world.choose.execute({ identity: 'bea', nickname: 'Lucía', avatar: AVATAR });
    await world.choose.execute({ identity: 'bea', nickname: 'Bea', avatar: AVATAR });

    await world.withdraw.execute({ owner: 'bea', nickname: 'Lucía' });

    expect((await world.nicknames.findOf('bea'))?.nickname).toBe('Bea');
  });
});

describe('PredictTheWorldUseCase', () => {
  const PREDICTION = [
    { optionId: 'classic-a', share: 80 },
    { optionId: 'classic-b', share: 20 },
  ];

  it('gives a vote in a league the prediction of the world, which then scores', async () => {
    const world = await ranking();
    await aDayOfFive(world);

    await world.predict.execute({
      identity: 'carla',
      day: '2026-12-14',
      ambience: 'classic',
      worldPrediction: PREDICTION,
    });
    world.at(MONDAY_ENDS_EVERYWHERE);
    await world.score.execute();

    expect(world.points.all()).toContainEqual({
      identity: 'carla',
      day: '2026-12-14',
      ambience: 'classic',
      points: 100,
    });
  });

  it('takes the options of the original, as the league reads them in any language', async () => {
    const world = await ranking();
    await world.vote('carla');

    await world.predict.execute({
      identity: 'carla',
      day: '2026-12-14',
      ambience: 'classic',
      worldPrediction: [
        { optionId: 'classic-b', share: 30 },
        { optionId: 'classic-a', share: 70 },
      ],
    });

    expect((await world.votes.findOf('carla'))[0]?.worldPrediction).toEqual([70, 30]);
  });

  it('cannot predict the world of a daily dilemma the player has not answered', async () => {
    const world = await ranking();

    await expect(
      world.predict.execute({
        identity: 'carla',
        day: '2026-12-14',
        ambience: 'classic',
        worldPrediction: PREDICTION,
      }),
    ).rejects.toThrow(NoDailyVoteError);
  });

  it('cannot predict the world twice', async () => {
    const world = await ranking();
    await aDayOfFive(world);

    await expect(
      world.predict.execute({
        identity: 'ana',
        day: '2026-12-14',
        ambience: 'classic',
        worldPrediction: PREDICTION,
      }),
    ).rejects.toThrow(WorldAlreadyPredictedError);
  });

  it('can no longer predict the world once the player saw how the world voted', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    await world.daily.execute({
      identity: 'carla',
      day: '2026-12-14',
      language: 'es',
      underEighteen: false,
    });

    await expect(
      world.predict.execute({
        identity: 'carla',
        day: '2026-12-14',
        ambience: 'classic',
        worldPrediction: PREDICTION,
      }),
    ).rejects.toThrow(WorldResultAlreadySeenError);
  });

  it('can still predict the world while its result is not shown, for too few answers', async () => {
    const world = await ranking();
    await world.vote('carla');
    await world.daily.execute({
      identity: 'carla',
      day: '2026-12-14',
      language: 'es',
      underEighteen: false,
    });

    await world.predict.execute({
      identity: 'carla',
      day: '2026-12-14',
      ambience: 'classic',
      worldPrediction: PREDICTION,
    });

    expect((await world.votes.findOf('carla'))[0]?.worldPrediction).toEqual([80, 20]);
  });
});

describe('CanPredictTheWorldUseCase', () => {
  const CARLA_TODAY = { identity: 'carla', day: '2026-12-14', ambience: 'classic' } as const;

  it('offers the prediction of the world to a vote in a league without one', async () => {
    const world = await ranking();
    await world.vote('carla');

    await expect(world.canPredict.execute(CARLA_TODAY)).resolves.toBe(true);
  });

  it('does not offer it without a vote of the day', async () => {
    const world = await ranking();

    await expect(world.canPredict.execute(CARLA_TODAY)).resolves.toBe(false);
  });

  it('does not offer it to a vote with its prediction of the world', async () => {
    const world = await ranking();
    await world.vote('carla', { prediction: [50, 50] });

    await expect(world.canPredict.execute(CARLA_TODAY)).resolves.toBe(false);
  });

  it('does not offer it once the player saw how the world voted', async () => {
    const world = await ranking();
    await aDayOfFive(world);
    await world.daily.execute({ ...CARLA_TODAY, language: 'es', underEighteen: false });

    await expect(world.canPredict.execute(CARLA_TODAY)).resolves.toBe(false);
  });
});

describe('the world ranking and the data of the player', () => {
  async function withPointsAndNickname() {
    const world = await ranking();
    await world.points.keep([
      { identity: 'ana', day: '2026-12-14', ambience: 'classic', points: 80 },
      { identity: 'ana', day: '2026-12-15', ambience: 'classic', points: 100 },
      { identity: 'ana', day: '2026-12-21', ambience: 'classic', points: 40 },
      { identity: 'bea', day: '2026-12-14', ambience: 'classic', points: 60 },
    ]);
    await world.choose.execute({ identity: 'ana', nickname: 'Lucía', avatar: AVATAR });
    const dailyReminders = new InMemoryDailyReminderRepository();
    return {
      ...world,
      exportData: new ExportDilemmasDataUseCase(
        world.results,
        world.votes,
        dailyReminders,
        world.points,
        world.nicknames,
        new InMemoryDilemmaRepository(),
        new InMemoryBlockedCreators(),
      ),
      erase: new EraseDilemmasDataUseCase(
        world.results,
        world.votes,
        dailyReminders,
        world.points,
        world.nicknames,
        { deleteAllOf: async () => {} },
        new InMemoryDailyRequests(),
        new InMemoryBlockedCreators(),
      ),
      leave: new ForgetWorldRankingOfUseCase(world.points, world.nicknames),
      merge: new MergeIdentityUseCase(
        world.results,
        world.votes,
        dailyReminders,
        world.points,
        world.nicknames,
      ),
    };
  }

  it('the copy of the data has the points of each day, of each week and the world nickname', async () => {
    const world = await withPointsAndNickname();

    const data = await world.exportData.execute('ana');

    expect(data?.worldRanking).toEqual({
      points: [
        { day: '2026-12-14', ambience: 'classic', points: 80 },
        { day: '2026-12-15', ambience: 'classic', points: 100 },
        { day: '2026-12-21', ambience: 'classic', points: 40 },
      ],
      weeks: [
        { week: '2026-12-14', ambience: 'classic', points: 180 },
        { week: '2026-12-21', ambience: 'classic', points: 40 },
      ],
      nickname: { nickname: 'Lucía', avatar: AVATAR },
    });
  });

  it('erasing the personal data takes the player out of the world ranking', async () => {
    const world = await withPointsAndNickname();

    await world.erase.execute('ana');

    expect(await world.points.findOf('ana')).toEqual([]);
    expect(await world.nicknames.findOf('ana')).toBeUndefined();
    expect(await world.points.findOf('bea')).toHaveLength(1);
  });

  it('withdrawing the game consent takes the player out of the world ranking', async () => {
    const world = await withPointsAndNickname();

    await world.leave.execute('ana');

    expect(await world.points.findOf('ana')).toEqual([]);
    expect(await world.nicknames.findOf('ana')).toBeUndefined();
  });

  it('an account keeps its own points of a day, takes those of the device and its world nickname if it has none', async () => {
    const world = await withPointsAndNickname();
    await world.points.keep([
      { identity: 'account', day: '2026-12-14', ambience: 'classic', points: 10 },
    ]);

    await world.merge.execute({ from: 'ana', into: 'account' });

    expect(await world.points.findOf('account')).toEqual([
      { identity: 'account', day: '2026-12-14', ambience: 'classic', points: 10 },
      { identity: 'account', day: '2026-12-15', ambience: 'classic', points: 100 },
      { identity: 'account', day: '2026-12-21', ambience: 'classic', points: 40 },
    ]);
    expect(await world.points.findOf('ana')).toEqual([]);
    expect((await world.nicknames.findOf('account'))?.nickname).toBe('Lucía');
    expect(await world.nicknames.findOf('ana')).toBeUndefined();
  });

  it('an account with a world nickname keeps it', async () => {
    const world = await withPointsAndNickname();
    await world.choose.execute({ identity: 'account', nickname: 'Cuenta', avatar: AVATAR });

    await world.merge.execute({ from: 'ana', into: 'account' });

    expect((await world.nicknames.findOf('account'))?.nickname).toBe('Cuenta');
    expect(await world.nicknames.findOf('ana')).toBeUndefined();
  });
});
