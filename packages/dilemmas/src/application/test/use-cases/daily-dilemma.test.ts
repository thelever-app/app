import { describe, expect, it } from 'vitest';
import { InMemoryDailyReminderRepository } from '../../../adapters/in-memory/in-memory-daily-reminder-repository.ts';
import { InMemoryDailySchedule } from '../../../adapters/in-memory/in-memory-daily-schedule.ts';
import { InMemoryDailyVoteRepository } from '../../../adapters/in-memory/in-memory-daily-vote-repository.ts';
import { InMemoryDilemmaRepository } from '../../../adapters/in-memory/in-memory-dilemma-repository.ts';
import { InMemoryWorldResultRepository } from '../../../adapters/in-memory/in-memory-world-result-repository.ts';
import { Dilemma } from '../../../domain/entities/dilemma.ts';
import { FixedIdGenerator } from '../../../domain/test/support/fixed-id-generator.ts';
import type { MinimumAge } from '../../../domain/vos/minimum-age.vo.ts';
import { AlreadyVotedError } from '../../errors/already-voted.error.ts';
import { DilemmaOnlyForAdultsError } from '../../errors/dilemma-only-for-adults.error.ts';
import { NoDailyDilemmaError } from '../../errors/no-daily-dilemma.error.ts';
import { NotTodayError } from '../../errors/not-today.error.ts';
import { CastDailyVoteUseCase } from '../../use-cases/cast-daily-vote.use-case.ts';
import { ForgetEndedDailyVotesUseCase } from '../../use-cases/forget-ended-daily-votes.use-case.ts';
import { ForgetDailyVotesOfUseCase } from '../../use-cases/forget-daily-votes-of.use-case.ts';
import { PublishDailyWorldResultsUseCase } from '../../use-cases/publish-daily-world-results.use-case.ts';
import { FindDailyVoteUseCase } from '../../use-cases/find-daily-vote.use-case.ts';
import { FindScheduledDailyDilemmaUseCase } from '../../use-cases/find-scheduled-daily-dilemma.use-case.ts';
import { ReadDailyDilemmaUseCase } from '../../use-cases/read-daily-dilemma.use-case.ts';
import { GetDailyClassicDilemmaUseCase } from '../../use-cases/get-daily-classic-dilemma.use-case.ts';
import { GetDailyDilemmasUseCase } from '../../use-cases/get-daily-dilemmas.use-case.ts';
import { PublishWorldResultsUseCase } from '../../use-cases/publish-world-results.use-case.ts';

const NOW = new Date('2026-12-10T12:00:00Z');

function curated(id: string, minimumAge: MinimumAge): Dilemma {
  const dilemma = Dilemma.create(
    {
      text: `TestText ${id}`,
      language: 'es',
      name: `TestName ${id}`,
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

function inEnglish(original: Dilemma): Dilemma {
  return Dilemma.translate(
    original,
    {
      language: 'en',
      name: 'TestNameEn',
      text: 'TestTextEn',
      options: ['TestOptionAEn', 'TestOptionBEn'],
      tags: [],
    },
    new FixedIdGenerator(
      `${original.id}-en`,
      `${original.id}-en-a`,
      `${original.id}-en-b`,
      `${original.id}-en-public`,
    ),
  );
}

async function today() {
  const dilemmas = new InMemoryDilemmaRepository();
  const classic = curated('classic', 16);
  const spicy = curated('spicy', 18);
  for (const dilemma of [classic, inEnglish(classic), spicy]) await dilemmas.save(dilemma);
  const schedule = new InMemoryDailySchedule();
  await schedule.replace([
    { day: '2026-12-10', ambience: 'classic', dilemmaId: 'classic' },
    { day: '2026-12-10', ambience: 'spicy', dilemmaId: 'spicy' },
  ]);
  const results = new InMemoryWorldResultRepository(
    async (id) => (await dilemmas.findById(id))?.version,
  );
  const votes = new InMemoryDailyVoteRepository();
  const clock = { now: () => NOW };
  return {
    votes,
    results,
    get: new GetDailyDilemmasUseCase(dilemmas, schedule, votes, results, clock),
    classicOnly: new GetDailyClassicDilemmaUseCase(dilemmas, schedule),
    schedule,
    cast: new CastDailyVoteUseCase(
      dilemmas,
      schedule,
      votes,
      results,
      clock,
      new InMemoryDailyReminderRepository(),
    ),
    publish: new PublishWorldResultsUseCase(results),
    publishDaily: new PublishDailyWorldResultsUseCase(schedule, dilemmas, results, clock),
    dilemmas,
  };
}

describe('GetDailyDilemmasUseCase', () => {
  it('should give an adult the classic and the spicy dilemma of the day, in their language', async () => {
    const { get } = await today();

    const daily = await get.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      language: 'en',
      underEighteen: false,
    });

    expect(daily.map(({ ambience }) => ambience)).toEqual(['classic', 'spicy']);
    expect(daily[0]).toMatchObject({
      dilemmaId: 'classic',
      version: 1,
      text: 'TestTextEn',
      options: [
        { optionId: 'classic-en-a', text: 'TestOptionAEn' },
        { optionId: 'classic-en-b', text: 'TestOptionBEn' },
      ],
      yours: null,
    });
    expect(daily[1]).toMatchObject({ dilemmaId: 'spicy', text: 'TestText spicy' });
  });

  it('should give someone under 18 only the classic one', async () => {
    const { get } = await today();

    const daily = await get.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      language: 'es',
      underEighteen: true,
    });

    expect(daily.map(({ ambience }) => ambience)).toEqual(['classic']);
  });

  it('should give the day of any place of the planet, and no other', async () => {
    const { get } = await today();
    const ask = (day: string) =>
      get.execute({ identity: 'TestIdentity', day, language: 'es', underEighteen: false });

    // At noon UTC it is the 10th from UTC−12 and the 11th from UTC+12 on; the 9th is over everywhere.
    await expect(ask('2026-12-11')).resolves.toEqual([]);
    await expect(ask('2026-12-09')).rejects.toThrow(NotTodayError);
    await expect(ask('2026-12-12')).rejects.toThrow(NotTodayError);
  });

  it('should give the vote of the player and how the world voted once they voted', async () => {
    const { get, cast, publish } = await today();
    for (let voter = 0; voter < 20; voter++) {
      await cast.execute({
        identity: `Voter${voter}`,
        day: '2026-12-10',
        ambience: 'classic',
        language: 'es',
        optionId: voter < 15 ? 'classic-a' : 'classic-b',
        worldPrediction: split('classic-', 50),
        underEighteen: false,
      });
    }
    await publish.execute();

    const [classic] = await get.execute({
      identity: 'Voter0',
      day: '2026-12-10',
      language: 'en',
      underEighteen: false,
    });

    expect(classic?.yours).toEqual({
      optionId: 'classic-en-a',
      worldPrediction: split('classic-en-', 50),
      world: {
        shown: true,
        answers: 20,
        options: [
          { optionId: 'classic-en-a', percentage: 75 },
          { optionId: 'classic-en-b', percentage: 25 },
        ],
        yours: { percentage: 75, points: 75 },
      },
    });
  });
});

/** A prediction of the world of that many for the first option of the dilemma read with that prefix, the rest for the second. */
describe('GetDailyClassicDilemmaUseCase', () => {
  it('should give the classic dilemma of the day in that language, with its options and nothing else', async () => {
    const { classicOnly } = await today();

    const classic = await classicOnly.execute({ day: '2026-12-10', language: 'en' });

    expect(classic).toEqual({
      language: 'en',
      text: 'TestTextEn',
      options: [
        { optionId: 'classic-en-a', text: 'TestOptionAEn' },
        { optionId: 'classic-en-b', text: 'TestOptionBEn' },
      ],
    });
  });

  it('should give the original when it has no translation to that language', async () => {
    const { classicOnly } = await today();

    const classic = await classicOnly.execute({ day: '2026-12-10', language: 'fr' });

    expect(classic).toMatchObject({ language: 'es', text: 'TestText classic' });
  });

  it('should give none on a day without a classic dilemma', async () => {
    const { classicOnly } = await today();

    await expect(classicOnly.execute({ day: '2026-12-11', language: 'es' })).resolves.toBeNull();
  });

  it('should give the dilemma of a day that is not today anywhere yet, which the public web publishes ahead', async () => {
    const { classicOnly, schedule } = await today();
    await schedule.replace([{ day: '2026-12-12', ambience: 'classic', dilemmaId: 'classic' }]);

    const classic = await classicOnly.execute({ day: '2026-12-12', language: 'es' });

    expect(classic).toMatchObject({ language: 'es', text: 'TestText classic' });
  });
});

function split(prefix: string, first: number) {
  return [
    { optionId: `${prefix}a`, share: first },
    { optionId: `${prefix}b`, share: 100 - first },
  ];
}

describe('CastDailyVoteUseCase', () => {
  it('should count the vote in the world result and keep it until a day after the day ends everywhere', async () => {
    const { cast, votes, results } = await today();

    await cast.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      ambience: 'classic',
      language: 'en',
      optionId: 'classic-en-b',
      worldPrediction: split('classic-en-', 40),
      underEighteen: false,
    });

    expect([...results.records().counts]).toEqual([[JSON.stringify(['classic', 1, 1]), 1]]);
    expect(votes.votes()).toEqual([
      {
        identity: 'TestIdentity',
        day: '2026-12-10',
        ambience: 'classic',
        dilemmaId: 'classic',
        version: 1,
        position: 1,
        worldPrediction: [40, 60],
        worldSeen: false,
        keptUntil: new Date('2026-12-12T12:00:00Z'),
      },
    ]);
  });

  it('should tell the vote as it counted, the language it was read in and the prediction by position', async () => {
    const { cast } = await today();

    const vote = await cast.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      ambience: 'classic',
      language: 'en',
      optionId: 'classic-en-b',
      worldPrediction: split('classic-en-', 40),
      underEighteen: false,
    });

    expect(vote).toMatchObject({
      dilemmaId: 'classic',
      version: 1,
      position: 1,
      language: 'en',
      worldPrediction: [40, 60],
    });
  });

  it('should take a vote given in a league, without a prediction of the world', async () => {
    const { cast, votes } = await today();

    const vote = await cast.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      ambience: 'classic',
      language: 'es',
      optionId: 'classic-a',
      worldPrediction: null,
      underEighteen: false,
    });

    expect(votes.votes()[0]?.worldPrediction).toBeNull();
    expect(vote.worldPrediction).toBeNull();
  });

  it('should not take a second vote to the same dilemma, alone or in a league', async () => {
    const { cast } = await today();
    const vote = (worldPrediction: ReturnType<typeof split> | null) =>
      cast.execute({
        identity: 'TestIdentity',
        day: '2026-12-10',
        ambience: 'classic',
        language: 'es',
        optionId: 'classic-a',
        worldPrediction,
        underEighteen: false,
      });
    await vote(null);

    await expect(vote(split('classic-', 40))).rejects.toThrow(AlreadyVotedError);
  });

  it('should never take the spicy one from someone under 18', async () => {
    const { cast } = await today();

    await expect(
      cast.execute({
        identity: 'TestIdentity',
        day: '2026-12-10',
        ambience: 'spicy',
        language: 'es',
        optionId: 'spicy-a',
        worldPrediction: split('spicy-', 40),
        underEighteen: true,
      }),
    ).rejects.toThrow(DilemmaOnlyForAdultsError);
  });

  it('should not take a vote for a day with no daily dilemma, nor one that is not today anywhere', async () => {
    const { cast } = await today();
    const vote = (day: string) =>
      cast.execute({
        identity: 'TestIdentity',
        day,
        ambience: 'classic',
        language: 'es',
        optionId: 'classic-a',
        worldPrediction: split('classic-', 40),
        underEighteen: false,
      });

    await expect(vote('2026-12-11')).rejects.toThrow(NoDailyDilemmaError);
    await expect(vote('2026-12-12')).rejects.toThrow(NotTodayError);
  });
});

describe('the daily dilemma as a league plays it', () => {
  it('should find the scheduled original with the ids of its options, and the vote of an identity', async () => {
    const { cast, votes } = await today();
    const dilemmas = new InMemoryDilemmaRepository();
    const original = curated('classic', 16);
    await dilemmas.save(original);
    const schedule = new InMemoryDailySchedule();
    await schedule.replace([{ day: '2026-12-10', ambience: 'classic', dilemmaId: 'classic' }]);
    await cast.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      ambience: 'classic',
      language: 'es',
      optionId: 'classic-b',
      worldPrediction: null,
      underEighteen: false,
    });

    expect(
      await new FindScheduledDailyDilemmaUseCase(dilemmas, schedule).execute({
        day: '2026-12-10',
        ambience: 'classic',
      }),
    ).toEqual({
      dilemmaId: 'classic',
      version: 1,
      language: 'es',
      optionIds: ['classic-a', 'classic-b'],
    });
    expect(
      await new FindDailyVoteUseCase(votes).execute({
        identity: 'TestIdentity',
        dilemmaId: 'classic',
        version: 1,
      }),
    ).toEqual({ position: 1 });
  });

  it('should read it in the language of the device, by the options of the original', async () => {
    const dilemmas = new InMemoryDilemmaRepository();
    const original = curated('classic', 16);
    await dilemmas.save(original);
    await dilemmas.save(inEnglish(original));

    const reading = await new ReadDailyDilemmaUseCase(dilemmas).execute({
      dilemmaId: 'classic',
      version: 1,
      language: 'en',
    });

    expect(reading).toEqual({
      name: 'TestNameEn',
      category: original.category,
      language: 'en',
      text: 'TestTextEn',
      options: [
        { optionId: 'classic-a', text: 'TestOptionAEn' },
        { optionId: 'classic-b', text: 'TestOptionBEn' },
      ],
    });
  });
});

describe('ForgetEndedDailyVotesUseCase', () => {
  it('should forget the votes a day after their day ended everywhere, keeping their count', async () => {
    const { cast, votes, results } = await today();
    await cast.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      ambience: 'classic',
      language: 'es',
      optionId: 'classic-a',
      worldPrediction: split('classic-', 40),
      underEighteen: false,
    });
    let now = new Date('2026-12-12T11:59:59Z');
    const forget = new ForgetEndedDailyVotesUseCase(votes, { now: () => now });

    expect(await forget.execute()).toEqual({ forgotten: 0 });
    now = new Date('2026-12-12T12:00:01Z');
    expect(await forget.execute()).toEqual({ forgotten: 1 });
    expect(votes.votes()).toEqual([]);
    expect([...results.records().counts.values()]).toEqual([1]);
  });
});

describe('ForgetDailyVotesOfUseCase', () => {
  it('should forget the votes of the day of an identity, keeping their count, and count a new one once', async () => {
    const { cast, votes, results } = await today();
    const vote = {
      day: '2026-12-10',
      ambience: 'classic' as const,
      language: 'es',
      optionId: 'classic-a',
      worldPrediction: split('classic-', 40),
      underEighteen: false,
    };
    await cast.execute({ ...vote, identity: 'TestIdentity' });
    await cast.execute({ ...vote, identity: 'TestOther' });

    await new ForgetDailyVotesOfUseCase(votes).execute('TestIdentity');

    expect(votes.votes().map(({ identity }) => identity)).toEqual(['TestOther']);
    expect([...results.records().counts.values()]).toEqual([2]);
    await cast.execute({ ...vote, identity: 'TestIdentity' });
    expect([...results.records().counts.values()]).toEqual([2]);
  });
});

describe('the world result of the daily dilemma', () => {
  const voteOf = (identity: string, optionId = 'classic-a') => ({
    identity,
    day: '2026-12-10',
    ambience: 'classic' as const,
    language: 'es',
    optionId,
    worldPrediction: split('classic-', 50),
    underEighteen: false,
  });

  const seenBy = async (get: GetDailyDilemmasUseCase, identity: string) =>
    (await get.execute({ identity, day: '2026-12-10', language: 'es', underEighteen: false }))[0]
      ?.yours?.world;

  it('should say how many answered until it shows, and show from the fifth answer on', async () => {
    const { get, cast } = await today();
    for (let voter = 0; voter < 4; voter++) await cast.execute(voteOf(`Voter${voter}`));

    const before = await seenBy(get, 'Voter0');
    await cast.execute(voteOf('Voter4', 'classic-b'));

    expect(before).toEqual({ shown: false, answers: 4, needed: 5 });
    expect(await seenBy(get, 'Voter0')).toMatchObject({
      shown: true,
      answers: 5,
      options: [
        { optionId: 'classic-a', percentage: 80 },
        { optionId: 'classic-b', percentage: 20 },
      ],
    });
  });

  it('should publish every hour only the daily dilemmas of today', async () => {
    const { publishDaily, results, dilemmas } = await today();
    await dilemmas.save(curated('other', 16));
    for (let voter = 0; voter < 5; voter++) {
      await results.countVote(`Voter${voter}`, { dilemmaId: 'other', version: 1, position: 0 });
      await results.countVote(`Voter${voter}`, { dilemmaId: 'classic', version: 1, position: 0 });
    }

    await publishDaily.execute();

    expect([...(await results.publishedCountsOf('classic', 1))]).toEqual([[0, 5]]);
    expect([...(await results.publishedCountsOf('other', 1))]).toEqual([]);
  });

  it('should publish again only with 5 new answers, so nobody tells a vote by comparing two hours', async () => {
    const { get, cast, publishDaily } = await today();
    for (let voter = 0; voter < 9; voter++) await cast.execute(voteOf(`Voter${voter}`));
    await publishDaily.execute();
    const kept = await seenBy(get, 'Voter0');
    await cast.execute(voteOf('Late', 'classic-b'));

    await publishDaily.execute();

    expect(kept).toMatchObject({ shown: true, answers: 5 });
    expect(await seenBy(get, 'Late')).toMatchObject({ shown: true, answers: 10 });
  });
});

describe('the vote of the day, against what was voted before', () => {
  const vote = (identity: string, optionId = 'classic-a') => ({
    identity,
    day: '2026-12-10',
    ambience: 'classic' as const,
    language: 'es',
    optionId,
    worldPrediction: split('classic-', 50),
    underEighteen: false,
  });

  it('should take the vote of whoever voted that dilemma alone on the public web, counting it once', async () => {
    const { cast, get, results } = await today();
    await results.countVote('TestIdentity', { dilemmaId: 'classic', version: 1, position: 1 });

    await cast.execute(vote('TestIdentity'));

    const [classic] = await get.execute({
      identity: 'TestIdentity',
      day: '2026-12-10',
      language: 'es',
      underEighteen: false,
    });
    expect(classic?.yours?.optionId).toBe('classic-a');
    expect([...results.records().counts.values()]).toEqual([1]);
    await expect(cast.execute(vote('TestIdentity'))).rejects.toThrow(AlreadyVotedError);
  });

  it('should take the vote on the version a league plays, and keep the vote of the day after a new version', async () => {
    const { cast, get, dilemmas } = await today();
    const classic = (await dilemmas.findById('classic'))!;
    await cast.execute(vote('Alone'));
    classic.revise(
      {
        text: 'TestRevisedText',
        options: classic.options.map(({ id, text }) => ({ id, text })),
        category: 'honesty',
        tags: [],
        minimumAge: 16,
        type: 'standard',
        compromising: false,
        scale: 'everyday',
        fixedOrder: false,
      },
      new FixedIdGenerator(),
    );
    await dilemmas.save(classic);

    await cast.execute({ ...vote('InALeague'), worldPrediction: null, version: 1 });

    const seen = async (identity: string) =>
      (await get.execute({ identity, day: '2026-12-10', language: 'es', underEighteen: false }))[0]
        ?.yours?.optionId;
    expect(await seen('Alone')).toBe('classic-a');
    expect(await seen('InALeague')).toBe('classic-a');
    await expect(cast.execute(vote('Alone'))).rejects.toThrow(AlreadyVotedError);
  });
});
