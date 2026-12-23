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
import { RecordingNotifier } from '../../../adapters/in-memory/recording-notifier.ts';
import { Dilemma } from '../../../domain/entities/dilemma.ts';
import {
  DailyReminder,
  NOTICES_UNOPENED_TO_TURN_OFF,
} from '../../../domain/entities/daily-reminder.ts';
import { InvalidTimeZoneError } from '../../../domain/errors/invalid-time-zone.error.ts';
import { FixedIdGenerator } from '../../../domain/test/support/fixed-id-generator.ts';
import { CastDailyVoteUseCase } from '../../use-cases/cast-daily-vote.use-case.ts';
import {
  ExportDilemmasDataUseCase,
  EraseDilemmasDataUseCase,
} from '../../use-cases/dilemmas-personal-data.use-case.ts';
import {
  GetDailyReminderUseCase,
  OfferDailyReminderUseCase,
  RecordDailyReminderOpenedUseCase,
  TurnOffDailyReminderUseCase,
  TurnOnDailyReminderUseCase,
} from '../../use-cases/daily-reminder.use-cases.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';
import { SendDailyRemindersUseCase } from '../../use-cases/send-daily-reminders.use-case.ts';

/** 19:00 in Madrid on 14 December 2026; noon in Mexico City. */
const SEVEN_IN_MADRID = new Date('2026-12-14T18:00:00Z');

const SUBSCRIPTION = {
  endpoint: 'https://push.example/ana',
  keys: { p256dh: 'TestP256dh', auth: 'TestAuth' },
};

function classic(): Dilemma {
  const dilemma = Dilemma.create(
    {
      text: 'TestQuestion',
      language: 'es',
      name: 'TestName',
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    new FixedIdGenerator('classic', 'classic-a', 'classic-b', 'classic-public'),
  );
  dilemma.argue({
    options: [
      { optionId: 'classic-a', for: 'TestFor', against: 'TestAgainst' },
      { optionId: 'classic-b', for: 'TestFor', against: 'TestAgainst' },
    ],
  });
  return dilemma;
}

async function reminders({ leagues = new Map<string, string>() } = {}) {
  let now = SEVEN_IN_MADRID;
  const clock = { now: () => now };
  const dilemmas = new InMemoryDilemmaRepository();
  const original = classic();
  await dilemmas.save(original);
  await dilemmas.save(
    Dilemma.translate(
      original,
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
  const schedule = new InMemoryDailySchedule();
  // Every day of December up to the 19th: the 20th has no classic dilemma.
  await schedule.replace(
    Array.from({ length: 19 }, (_, index) => ({
      day: `2026-12-${String(index + 1).padStart(2, '0')}`,
      ambience: 'classic' as const,
      dilemmaId: 'classic',
    })),
  );
  const votes = new InMemoryDailyVoteRepository();
  const results = new InMemoryWorldResultRepository(
    async (id) => (await dilemmas.findById(id))?.version,
  );
  const repository = new InMemoryDailyReminderRepository();
  const notifier = new RecordingNotifier();
  const waiting = { waitingFor: async (identity: string) => leagues.get(identity) };
  return {
    repository,
    notifier,
    votes,
    results,
    at: (instant: Date) => {
      now = instant;
    },
    cast: new CastDailyVoteUseCase(dilemmas, schedule, votes, results, clock, repository),
    turnOn: new TurnOnDailyReminderUseCase(repository),
    turnOff: new TurnOffDailyReminderUseCase(repository),
    get: new GetDailyReminderUseCase(repository),
    offer: new OfferDailyReminderUseCase(repository),
    opened: new RecordDailyReminderOpenedUseCase(repository),
    send: new SendDailyRemindersUseCase(
      repository,
      votes,
      schedule,
      dilemmas,
      waiting,
      notifier,
      clock,
    ),
  };
}

function on(identity: string, timeZone: string, language = 'es') {
  return {
    identity,
    subscription: { ...SUBSCRIPTION, endpoint: `https://push.example/${identity}` },
    timeZone,
    language,
  };
}

function vote(identity: string, timeZone?: string, day = '2026-12-14') {
  return {
    identity,
    day,
    ambience: 'classic' as const,
    language: 'es',
    optionId: 'classic-a',
    worldPrediction: [
      { optionId: 'classic-a', share: 50 },
      { optionId: 'classic-b', share: 50 },
    ],
    underEighteen: false,
    ...(timeZone !== undefined && { timeZone }),
  };
}

describe('CastDailyVoteUseCase and the daily reminder', () => {
  it('should offer the daily reminder the first time an identity votes a daily dilemma', async () => {
    const { cast, get } = await reminders();

    const first = await cast.execute(vote('ana', 'Europe/Madrid', '2026-12-14'));
    const second = await cast.execute(vote('ana', 'Europe/Madrid', '2026-12-15'));

    expect(first.offerReminder).toBe(true);
    expect(second.offerReminder).toBe(false);
    expect(await get.execute({ identity: 'ana' })).toEqual({ on: false });
  });

  it('should not offer it from a vote that comes without the clock of the device, as in a league', async () => {
    const { cast, repository } = await reminders();

    const voted = await cast.execute(vote('ana'));

    expect(voted.offerReminder).toBe(false);
    expect(await repository.find('ana')).toBeUndefined();
  });

  it('should take the clock and the language of the device of each vote', async () => {
    const { cast, turnOn, repository } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));

    await cast.execute({
      ...vote('ana', 'America/Mexico_City'),
      language: 'en',
      optionId: 'classic-en-a',
      worldPrediction: [
        { optionId: 'classic-en-a', share: 50 },
        { optionId: 'classic-en-b', share: 50 },
      ],
    });

    expect((await repository.find('ana'))?.toSnapshot()).toMatchObject({
      timeZone: 'America/Mexico_City',
      language: 'en',
    });
  });
});

describe('OfferDailyReminderUseCase', () => {
  it('should offer it the first time the player answers in a league, and once', async () => {
    const { offer, get } = await reminders();

    const first = await offer.execute({
      identity: 'ana',
      timeZone: 'Europe/Madrid',
      language: 'es',
    });
    const second = await offer.execute({
      identity: 'ana',
      timeZone: 'Europe/Madrid',
      language: 'es',
    });

    expect(first).toEqual({ offerReminder: true });
    expect(second).toEqual({ offerReminder: false });
    expect(await get.execute({ identity: 'ana' })).toEqual({ on: false });
  });

  it('should not offer it again to whoever was offered it voting alone', async () => {
    const { cast, offer } = await reminders();
    await cast.execute(vote('ana', 'Europe/Madrid'));

    const answered = await offer.execute({
      identity: 'ana',
      timeZone: 'Europe/Madrid',
      language: 'es',
    });

    expect(answered).toEqual({ offerReminder: false });
  });

  it('should take the clock and the language of the device it answers from', async () => {
    const { offer, turnOn, repository } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));

    await offer.execute({ identity: 'ana', timeZone: 'America/Mexico_City', language: 'en' });

    const reminder = await repository.find('ana');
    expect(reminder?.toSnapshot()).toMatchObject({
      timeZone: 'America/Mexico_City',
      language: 'en',
    });
    expect(reminder?.isOn).toBe(true);
  });

  it('should refuse a time zone that does not exist', async () => {
    const { offer } = await reminders();

    await expect(
      offer.execute({ identity: 'ana', timeZone: 'Europe/Atlantis', language: 'es' }),
    ).rejects.toThrow(InvalidTimeZoneError);
  });
});

describe('TurnOnDailyReminderUseCase and TurnOffDailyReminderUseCase', () => {
  it('should turn it on when offered, from the settings without an offer, and off', async () => {
    const { cast, turnOn, turnOff, get } = await reminders();
    await cast.execute(vote('ana', 'Europe/Madrid'));

    await turnOn.execute(on('ana', 'Europe/Madrid'));
    await turnOn.execute(on('bea', 'Europe/Madrid'));
    await turnOff.execute({ identity: 'ana' });

    expect(await get.execute({ identity: 'ana' })).toEqual({ on: false });
    expect(await get.execute({ identity: 'bea' })).toEqual({ on: true });
    expect(await get.execute({ identity: 'carla' })).toEqual({ on: false });
  });
});

describe('a browser shared by two identities', () => {
  it('should take the notices only for the last identity that turned the reminder on in it', async () => {
    const { turnOn, get } = await reminders();
    await turnOn.execute(on('account', 'Europe/Madrid'));

    // Signed out, the same browser turns it on again as a new identity.
    await turnOn.execute({
      ...on('device', 'Europe/Madrid'),
      subscription: on('account', '').subscription,
    });

    expect(await get.execute({ identity: 'account' })).toEqual({ on: false });
    expect(await get.execute({ identity: 'device' })).toEqual({ on: true });
  });
});

describe('SendDailyRemindersUseCase', () => {
  it('should notify at 19:00 on their clock whoever has not voted a daily dilemma that day', async () => {
    const { turnOn, cast, send, notifier } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    await turnOn.execute(on('bea', 'Europe/Madrid', 'en'));
    await turnOn.execute(on('carla', 'Europe/Madrid'));
    await turnOn.execute(on('dani', 'America/Mexico_City'));
    await cast.execute(vote('carla', 'Europe/Madrid'));

    const outcome = await send.execute();

    expect(notifier.sent()).toEqual([
      {
        endpoint: 'https://push.example/ana',
        language: 'es',
        question: 'TestQuestion',
        league: null,
      },
      {
        endpoint: 'https://push.example/bea',
        language: 'en',
        question: 'TestQuestionEn',
        league: null,
      },
    ]);
    expect(outcome).toEqual({ sent: 2, turnedOff: 0, failed: 0 });
  });

  it('should notify once a day, however often it runs within the hour', async () => {
    const { turnOn, send, notifier, at } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));

    await send.execute();
    at(new Date('2026-12-14T18:30:00Z'));
    await send.execute();

    expect(notifier.sent()).toHaveLength(1);
  });

  it('should say which league is waiting for the player', async () => {
    const { turnOn, send, notifier } = await reminders({
      leagues: new Map([['ana', 'Los del insti']]),
    });
    await turnOn.execute(on('ana', 'Europe/Madrid'));

    await send.execute();

    expect(notifier.sent()[0]?.league).toBe('Los del insti');
  });

  it(`should turn the reminder off after ${NOTICES_UNOPENED_TO_TURN_OFF} notices in a row not opened`, async () => {
    const { turnOn, send, at, get } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));

    let outcome = { sent: 0, turnedOff: 0 };
    for (let day = 1; day <= NOTICES_UNOPENED_TO_TURN_OFF + 1; day++) {
      at(
        new Date(SEVEN_IN_MADRID.getTime() - (NOTICES_UNOPENED_TO_TURN_OFF + 1 - day) * 86_400_000),
      );
      outcome = await send.execute();
    }

    expect(outcome).toEqual({ sent: 0, turnedOff: 1, failed: 0 });
    expect(await get.execute({ identity: 'ana' })).toEqual({ on: false });
  });

  it('should count the notices not opened again from an opened one', async () => {
    const { turnOn, send, at, opened, get } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));

    for (let day = 1; day <= NOTICES_UNOPENED_TO_TURN_OFF + 1; day++) {
      at(
        new Date(SEVEN_IN_MADRID.getTime() - (NOTICES_UNOPENED_TO_TURN_OFF + 1 - day) * 86_400_000),
      );
      await send.execute();
      if (day === 2) await opened.execute({ identity: 'ana' });
    }

    expect(await get.execute({ identity: 'ana' })).toEqual({ on: true });
  });

  it('should turn the reminder off where the browser no longer takes notices', async () => {
    const { turnOn, send, notifier, get } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    notifier.gone('https://push.example/ana');

    const outcome = await send.execute();

    expect(outcome).toEqual({ sent: 0, turnedOff: 1, failed: 0 });
    expect(await get.execute({ identity: 'ana' })).toEqual({ on: false });
  });

  it('should go on with the others when a notice cannot go out now, and not turn it off', async () => {
    const { turnOn, send, notifier, get } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    await turnOn.execute(on('bea', 'Europe/Madrid'));
    notifier.failing('https://push.example/ana');

    const outcome = await send.execute();

    expect(outcome).toEqual({ sent: 1, turnedOff: 0, failed: 1 });
    expect(notifier.sent().map(({ endpoint }) => endpoint)).toEqual(['https://push.example/bea']);
    expect(await get.execute({ identity: 'ana' })).toEqual({ on: true });
  });

  it('should not turn on again a reminder turned off while its notice went out', async () => {
    const { turnOn, turnOff, send, notifier, get } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    notifier.whileSending(() => turnOff.execute({ identity: 'ana' }));

    await send.execute();

    expect(await get.execute({ identity: 'ana' })).toEqual({ on: false });
  });

  it('should not keep again a reminder erased while its notice went out', async () => {
    const { turnOn, send, notifier, repository } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    notifier.whileSending(() => repository.forget('ana'));

    await send.execute();

    expect(await repository.find('ana')).toBeUndefined();
  });

  it('should notify nobody on a day with no classic dilemma scheduled', async () => {
    const { turnOn, send, notifier, at } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    at(new Date('2026-12-20T18:00:00Z'));

    await send.execute();

    expect(notifier.sent()).toEqual([]);
  });
});

describe('the daily reminder among the personal data', () => {
  it('should be exported and erased with the data of the player', async () => {
    const { turnOn, repository, votes, results } = await reminders();
    await turnOn.execute(on('ana', 'Europe/Madrid'));
    const exported = new ExportDilemmasDataUseCase(
      results,
      votes,
      repository,
      new InMemoryWorldPointsRepository(),
      new InMemoryWorldNicknameRepository(),
      new InMemoryDilemmaRepository(),
      new InMemoryBlockedCreators(),
    );
    const dailyRequests = new InMemoryDailyRequests();
    await dailyRequests.take('ana', 'save', '2026-12-16', 1);
    const erase = new EraseDilemmasDataUseCase(
      results,
      votes,
      repository,
      new InMemoryWorldPointsRepository(),
      new InMemoryWorldNicknameRepository(),
      { deleteAllOf: async () => {} },
      dailyRequests,
      new InMemoryBlockedCreators(),
    );

    expect((await exported.execute('ana'))?.dailyReminder).toEqual({
      on: true,
      subscription: { ...SUBSCRIPTION, endpoint: 'https://push.example/ana' },
      timeZone: 'Europe/Madrid',
      language: 'es',
      lastNotifiedOn: null,
    });
    await erase.execute('ana');
    expect(await repository.find('ana')).toBeUndefined();
    expect(await exported.execute('ana')).toBeUndefined();
    expect(await dailyRequests.take('ana', 'save', '2026-12-16', 1)).toBe(true);
  });

  it('should pass to the account the reminder of the device that signs in, if it is on', async () => {
    const { repository, votes, results } = await reminders();
    const merge = new MergeIdentityUseCase(
      results,
      votes,
      repository,
      new InMemoryWorldPointsRepository(),
      new InMemoryWorldNicknameRepository(),
    );
    const device = DailyReminder.offer({
      identity: 'device',
      timeZone: 'Europe/Madrid',
      language: 'es',
    });
    device.turnOn({ subscription: SUBSCRIPTION, timeZone: 'Europe/Madrid', language: 'es' });
    await repository.save(device);
    await repository.save(
      DailyReminder.offer({ identity: 'account', timeZone: 'America/Mexico_City', language: 'en' }),
    );
    await repository.save(
      DailyReminder.offer({ identity: 'off-device', timeZone: 'Europe/Madrid', language: 'es' }),
    );

    await merge.execute({ from: 'device', into: 'account' });
    await merge.execute({ from: 'off-device', into: 'account' });

    expect((await repository.find('account'))?.toSnapshot()).toMatchObject({
      subscription: SUBSCRIPTION,
      timeZone: 'Europe/Madrid',
    });
    expect(await repository.find('device')).toBeUndefined();
    expect(await repository.find('off-device')).toBeUndefined();
  });
});
