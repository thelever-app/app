import { AvatarVO } from '@thelever-app/avatar';
import { AnswerResearchQuestionUseCase, DATASET_CONSENT_VERSIONS } from '@thelever-app/consent';
import { InMemoryConsentCounters } from '@thelever-app/consent/in-memory';
import {
  type Database,
  inTransaction,
  PostgresGateLog,
  PostgresResearchRecords,
} from '@thelever-app/db';
import { emptyTables, useTestDatabase } from '@thelever-app/db/test';
import { Dilemma } from '@thelever-app/dilemmas';
import { DeleteClosedRoomsUseCase, Game, type Player, Room } from '@thelever-app/game';
import {
  ManualClock,
  SEAL_BEFORE_FIRST_ACCESS,
  SequentialRandomness,
} from '@thelever-app/game/in-memory';
import { DeclareAgeUseCase, OpenAppUseCase } from '@thelever-app/identity';
import type { ResearchRecord, ResearchRecords } from '@thelever-app/research';
import { randomInt, randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { datasetUseCases } from '../../composition/research.ts';
import { privacyDependenciesIn } from '../../jobs/privacy-dependencies.ts';

const database = useTestDatabase<Database>();
const ids = { generate: () => randomUUID() };
const PLAYED_AT = new Date('2026-12-31T20:30:00.000Z');
const A_DAY_LATER = new Date('2027-01-01T21:30:00.000Z');

const dependencies = () => ({
  ...privacyDependenciesIn(database.db(), 'TestJob'),
  gateLog: new PostgresGateLog(database.db()),
  clock: new ManualClock(A_DAY_LATER),
});

/** Ana and Luis finished the first access as adults; Ana gave the research consent. */
async function consents(): Promise<void> {
  const { firstAccesses, researchConsents, analyticsObjections } = dependencies();
  const clock = new ManualClock(new Date('2026-12-30T10:00:00.000Z'));
  for (const identity of ['TestAnaIdentity', 'TestLuisIdentity']) {
    await new OpenAppUseCase(firstAccesses, clock, { integer: randomInt }).execute({
      identity,
      country: 'ES',
    });
    await new DeclareAgeUseCase(firstAccesses, clock).execute({ identity, birthYear: 1990 });
  }
  await new AnswerResearchQuestionUseCase(
    researchConsents,
    DATASET_CONSENT_VERSIONS,
    { next: () => randomUUID() },
    { isUnderEighteen: async () => false },
    analyticsObjections,
    new InMemoryConsentCounters(),
    clock,
    {
      gameConsentWithdrawn: async () => undefined,
      datasetConsentWithdrawn: async () => undefined,
    },
  ).execute({
    identity: 'TestAnaIdentity',
    research: true,
    commercialLicence: false,
    shownAsGiven: [],
    shown: DATASET_CONSENT_VERSIONS,
    moment: 'first-access',
    language: 'es',
    globalPrivacyControl: false,
  });
}

/** Ana and Luis played a dilemma of a room, both voted, and left. */
async function playedRoom(): Promise<Room> {
  const { roomRepository, gameRepository, dilemmaRepository } = dependencies();
  const dilemma = Dilemma.create(
    {
      text: 'TestText',
      options: ['TestOptionA', 'TestOptionB'],
      language: 'es',
      category: 'honesty',
      tags: ['test'],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    ids,
  );
  await dilemmaRepository.save(dilemma);
  const avatar = new AvatarVO('face-01', 'hair-01', 'mustard');
  const room = Room.create(
    {
      hostUnderEighteen: false,
      ambience: 'classic',
      hostNickname: 'Ana',
      hostIdentity: 'TestAnaIdentity',
      hostAvatar: avatar,
      dilemmaLanguage: 'es',
      code: 'K7M2Q',
      createdAt: PLAYED_AT,
    },
    ids,
  );
  room.join(
    {
      underEighteen: false,
      nickname: 'Luis',
      identity: 'TestLuisIdentity',
      avatar: room.suggestAvatar(new SequentialRandomness()),
    },
    ids,
    PLAYED_AT,
  );
  const [ana, luis] = room.players as [Player, Player];
  const game = Game.create(
    {
      roomId: room.id,
      dilemmas: [
        {
          dilemmaId: dilemma.id,
          version: dilemma.version,
          origin: 'random',
          chosenBy: null,
          private: false,
          optionIds: dilemma.options.map(({ id }) => id),
          hasGap: false,
          fixedOrder: false,
        },
      ],
      settings: {
        ambience: 'classic',
        variant: 'nominal',
        dilemmaLanguage: 'es',
        timePerDilemmaSeconds: 60,
      },
    },
    ids,
  );
  room.startGame(ana.id, game.id);
  game.start([ana, luis], PLAYED_AT, new SequentialRandomness());
  for (const player of [ana, luis]) {
    game.answer(
      player.id,
      dilemma.id,
      { vote: dilemma.options[0]!.id },
      SEAL_BEFORE_FIRST_ACCESS,
      PLAYED_AT,
    );
  }
  game.reveal('time', PLAYED_AT);
  await inTransaction(database.db(), async () => {
    await roomRepository.save(room);
    await gameRepository.save(game);
  });
  return room;
}

/** The hourly job deletes the closed rooms, with the records of the dataset kept there. */
async function deleteClosedRooms(researchRecords: ResearchRecords): Promise<readonly string[]> {
  const { roomRepository, gameRepository, likes, history, clock } = dependencies();
  const runCommand = <T>(command: () => Promise<T>) => inTransaction(database.db(), command);
  const { playedRooms } = datasetUseCases({ ...dependencies(), researchRecords }, runCommand);
  const { roomIds } = await new DeleteClosedRoomsUseCase({
    roomRepository,
    gameRepository,
    likes,
    playedRooms,
    clock,
    history,
    runCommand,
  }).execute();
  return roomIds;
}

async function kept(): Promise<{ rooms: number; games: number; kinds: string[]; gate: number }> {
  const db = database.db();
  const records = await db.selectFrom('research.records').select('event').execute();
  return {
    rooms: (await db.selectFrom('rooms').select('id').execute()).length,
    games: (await db.selectFrom('games').select('id').execute()).length,
    kinds: records.map(({ event }) => (event as ResearchRecord['event']).kind).sort(),
    gate: (await db.selectFrom('research.gate_decisions').select('outcome').execute()).length,
  };
}

describe('What was played in a room, in the dataset', () => {
  beforeEach(async () => {
    await emptyTables(database.db());
    await consents();
  });

  it('should enter as its room is deleted, only of who consented, and once', async () => {
    // Arrange
    const room = await playedRoom();
    const records = new PostgresResearchRecords(database.db());

    // Act
    const first = await deleteClosedRooms(records);
    const second = await deleteClosedRooms(records);

    // Assert
    expect(first).toEqual([room.id]);
    expect(second).toEqual([]);
    expect(await kept()).toEqual({
      rooms: 0,
      games: 0,
      kinds: ['dilemma-played', 'game-played', 'vote-cast'],
      gate: 2,
    });
  });

  it('should leave the room whole for the next run when the dataset fails', async () => {
    // Arrange
    await playedRoom();
    class FailingRecords extends PostgresResearchRecords {
      override async add(records: Parameters<ResearchRecords['add']>[0]): Promise<void> {
        await super.add(records);
        throw new Error('the dataset is down');
      }
    }

    // Act
    const deleting = deleteClosedRooms(new FailingRecords(database.db()));

    // Assert
    await expect(deleting).rejects.toThrow('could not be deleted');
    expect(await kept()).toEqual({ rooms: 1, games: 1, kinds: [], gate: 0 });
  });
});
