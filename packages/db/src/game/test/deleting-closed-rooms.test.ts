import { Dilemma } from '@thelever-app/dilemmas';
import { SequentialIdGenerator } from '@thelever-app/dilemmas/in-memory';
import { DeleteClosedRoomsUseCase, Game, type Player, Room } from '@thelever-app/game';
import { CONTRACT_DILEMMAS } from '@thelever-app/game/contracts';
import {
  InMemoryPlayedGames,
  ManualClock,
  SEAL_BEFORE_FIRST_ACCESS,
  SequentialIdGenerator as GameIds,
  SequentialRandomness,
} from '@thelever-app/game/in-memory';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { roomOf, TEST_GAME_SETTINGS } from '../../test/support/rooms.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { PostgresDilemmaRepository } from '../../dilemmas/postgres-dilemma-repository.ts';
import { PostgresDilemmaLikes } from '../postgres-dilemma-likes.ts';
import { PostgresGameRepository } from '../postgres-game-repository.ts';
import { PostgresRoomRepository } from '../postgres-room-repository.ts';
import { inTransaction } from '../../transaction.ts';

const database = useTestDatabase<Database>();

/**
 * The tables of the game data, which hang from the room and go with it (glossary, «Datos para
 * jugar»): the room, its players, their connections, its lobby and its games with their answers.
 */
const GAME_DATA = [
  'rooms',
  'room_players',
  'room_connections',
  'room_expelled_identities',
  'room_past_players',
  'room_rounds',
  'games',
  'game_dilemmas',
  'game_dilemma_options',
  'game_players',
  'game_player_dilemmas',
  'answers',
  'reactions',
];

/**
 * The tables that do not hang from any room, so they stay when one is deleted: the
 * dilemmas, the likes, the instances of the room server, the first access and the legal
 * documents each identity accepted, the reports of dilemmas, which Moderation keeps 3 years, the
 * deletion log, the objections to product analytics, the analytics events and the feedback. What
 * the games played of the private dilemmas stays too, without who, for the statistics of their
 * creators.
 * Counters and the history go here when they come. The sent games have no room: they are deleted on
 * their own, a day after they close.
 */
const KEPT = [
  'dilemmas',
  'dilemma_versions',
  'dilemma_version_options',
  'dilemma_version_tags',
  'dilemma_version_arguments',
  'dilemma_version_option_arguments',
  'dilemma_pending_versions',
  'dilemma_version_rejections',
  'world_counts',
  'world_results',
  'world_vote_receipts',
  'daily_dilemma_schedule',
  'daily_votes',
  'daily_reminders',
  'daily_requests',
  'world_points',
  'world_nicknames',
  'leagues',
  'league_members',
  'league_days',
  'league_day_answers',
  'league_day_predictions',
  'league_day_points',
  'league_day_hits',
  'league_day_reports',
  'data_deletions',
  'analytics_objections',
  'research_consents',
  'research_ids',
  'analytics_events',
  'feedback',
  'instances',
  'dilemma_likes',
  'blocked_creators',
  'first_accesses',
  'account_identities',
  'history_entries',
  'history_ranking',
  'history_players',
  'history_forgotten_players',
  'legal_acceptances',
  'moderation_issues',
  'dilemma_reports',
  'nickname_reports',
  'illegal_content_notices',
  'filter_flags',
  'moderation_outbox',
  'moderation_notices',
  'sent_games',
  'sent_game_dilemmas',
  'sent_game_members',
  'sent_game_member_dilemmas',
  'sent_game_answers',
  'dilemma_plays',
];

/** How many rows each table of the app has, by its name. */
async function rowsOfEveryTable(): Promise<Record<string, number>> {
  const { rows } = await sql<{ name: string }>`
    select tablename as name from pg_tables
    where schemaname = 'public' and tablename not like 'kysely\\_%'
  `.execute(database.db());
  const counts: Record<string, number> = {};
  for (const { name } of rows) {
    const { rows: counted } = await sql<{
      count: string;
    }>`select count(*) from ${sql.table(name)}`.execute(database.db());
    counts[name] = Number(counted[0]!.count);
  }
  return counts;
}

/**
 * Ana's room with Luis, after Marta was expelled, with a private dilemma Luis put and one Ana put,
 * where Eva played a game before, and its game started with the vote of each to the first dilemma,
 * revealed, with a reaction and a like: a row in every table of the game data, and a like and what the game played of the private
 * dilemma apart.
 */
async function playedRoom() {
  await emptyTables(database.db());
  await database
    .db()
    .insertInto('instances')
    .values({ id: 'TestInstanceId', seen_at: new Date() })
    .execute();
  const dilemmaRepository = new PostgresDilemmaRepository(database.db());
  const dilemmaIds = new SequentialIdGenerator('dilemma');
  const dilemmas = CONTRACT_DILEMMAS.map(({ text, options }) =>
    Dilemma.create(
      {
        text,
        options,
        language: 'es',
        category: 'honesty',
        tags: ['test'],
        minimumAge: 16,
        type: 'standard',
        compromising: false,
        scale: 'everyday',
        fixedOrder: false,
      },
      dilemmaIds,
    ),
  );
  for (const dilemma of dilemmas) await dilemmaRepository.save(dilemma);
  const [first, second] = dilemmas as [Dilemma, Dilemma];

  const ids = new GameIds();
  const before = roomOf('Ana', ['Luis', 'Marta'], ids).toSnapshot();
  const room = Room.restore({
    ...before,
    pastPlayers: [
      {
        identity: 'identity-of-Eva',
        playerIds: ['TestEvaId'],
        nickname: 'Eva',
        avatar: before.players[0]!.avatar,
        underEighteen: false,
        expelled: false,
      },
    ],
  });
  const [ana, luis, marta] = room.players as [Player, Player, Player];
  room.changeRounds(ana.id, [
    { id: 1, origin: 'specific' },
    { id: 2, origin: 'specific' },
  ]);
  room.chooseRoundDilemma(ana.id, 2, {
    dilemmaId: second.id,
    type: 'standard',
    scale: 'everyday',
    minimumAge: 16,
    hasGap: false,
    compromising: false,
    private: false,
  });
  room.expel(ana.id, marta.id);
  room.chooseRoundDilemma(luis.id, 1, {
    dilemmaId: first.id,
    type: 'standard',
    scale: 'everyday',
    minimumAge: 16,
    hasGap: false,
    compromising: false,
    private: true,
  });
  const game = Game.create(
    {
      roomId: room.id,
      dilemmas: [first, second].map((dilemma) => ({
        dilemmaId: dilemma.id,
        version: dilemma.version,
        origin: 'specific',
        chosenBy: dilemma === first ? luis.id : ana.id,
        private: dilemma === first,
        optionIds: dilemma.options.map(({ id }) => id),
        hasGap: false,
        fixedOrder: false,
      })),
      settings: { ...TEST_GAME_SETTINGS, variant: 'anonymous' },
    },
    ids,
  );
  room.startGame(ana.id, game.id);
  const startedAt = new Date();
  game.start([ana, luis], startedAt, new SequentialRandomness());
  for (const player of [ana, luis]) {
    game.answer(
      player.id,
      first.id,
      { vote: first.options[0]!.id },
      SEAL_BEFORE_FIRST_ACCESS,
      startedAt,
    );
    room.connect(player.id, `Test${player.nickname}Connection`, new Date());
  }
  game.reveal('time', startedAt);
  game.react(luis.id, 0, { kind: 'dilemma' }, '😮', SEAL_BEFORE_FIRST_ACCESS);
  await new PostgresDilemmaLikes(database.db()).like({
    identity: luis.identity,
    dilemmaId: first.id,
    version: first.version,
    seal: SEAL_BEFORE_FIRST_ACCESS,
    at: startedAt,
  });
  const rooms = new PostgresRoomRepository(database.db(), 'TestInstanceId');
  const games = new PostgresGameRepository(database.db());
  // In one command, as starting the game does: the room points to its game.
  await inTransaction(database.db(), async () => {
    await rooms.save(room);
    await games.save(game);
  });
  return { rooms, games, room, players: [ana, luis] };
}

describe('Deleting the closed rooms in PostgreSQL', () => {
  it('should know, of every table, whether it is game data or stays when a room is deleted', async () => {
    // Act
    const tables = Object.keys(await rowsOfEveryTable());

    // Assert
    expect(tables.sort()).toEqual([...GAME_DATA, ...KEPT].sort());
  });

  it('should leave no game data of a closed room, and keep everything else', async () => {
    // Arrange
    const { rooms, games, room, players } = await playedRoom();
    const before = await rowsOfEveryTable();
    for (const table of GAME_DATA) expect(before[table], table).toBeGreaterThan(0);
    const closedAt = new Date();
    for (const player of players) {
      room.disconnect(player.id, `Test${player.nickname}Connection`, closedAt);
    }
    await rooms.save(room);
    const clock = new ManualClock(new Date(closedAt.getTime() + 24 * 60 * 60_000));

    // Act
    const { roomIds } = await new DeleteClosedRoomsUseCase({
      roomRepository: rooms,
      gameRepository: games,
      likes: new PostgresDilemmaLikes(database.db()),
      playedRooms: new InMemoryPlayedGames().ofRooms,
      clock,
    }).execute();

    // Assert
    expect(roomIds).toEqual([room.id]);
    const after = await rowsOfEveryTable();
    for (const table of GAME_DATA) expect(after[table], table).toBe(0);
    for (const table of KEPT) expect(after[table], table).toBe(before[table]);
  });
});
