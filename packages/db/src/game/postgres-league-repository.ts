import { League, type LeagueRepository, type LeagueSnapshot } from '@thelever-app/game';
import type { Kysely, Transaction } from 'kysely';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/**
 * A league in its rows. Inside a command, reading it locks it until the command commits, so two
 * devices that join or answer at once never overwrite each other.
 */
export class PostgresLeagueRepository implements LeagueRepository {
  readonly #db: Kysely<GameTables>;

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  async save(league: League): Promise<void> {
    const transaction = currentTransaction<GameTables>();
    if (transaction) return save(transaction, league.toSnapshot());
    await this.#db.transaction().execute((own) => save(own, league.toSnapshot()));
  }

  async findById(id: string): Promise<League | undefined> {
    const transaction = currentTransaction<GameTables>();
    const db = transaction ?? this.#db;
    // Only a command locks: a query reads without waiting.
    const league = transaction
      ? await db
          .selectFrom('leagues')
          .selectAll()
          .where('id', '=', id)
          .forUpdate()
          .executeTakeFirst()
      : await db.selectFrom('leagues').selectAll().where('id', '=', id).executeTakeFirst();
    if (!league) return undefined;
    const members = await db
      .selectFrom('league_members')
      .selectAll()
      .where('league_id', '=', id)
      .orderBy('position')
      .execute();
    const snapshot: LeagueSnapshot = {
      id: league.id,
      name: league.name,
      dailyDilemmas: league.daily_dilemmas,
      timeZone: league.time_zone,
      founderId: league.founder_member_id,
      foundedAt: new Date(league.founded_at),
      version: league.version,
      members: members.map((member) => ({
        id: member.id,
        nickname: member.nickname,
        avatar: { face: member.avatar_face, hair: member.avatar_hair, color: member.avatar_color },
        identity: member.identity,
        joinedAt: new Date(member.joined_at),
        lastAnsweredOn: member.last_answered_on,
        resting: member.resting,
        takenOut: member.taken_out,
      })),
    };
    return League.fromSnapshot(snapshot);
  }

  async findIdsWith(identity: string): Promise<readonly string[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('league_members')
      .select('league_id')
      .where('identity', '=', identity)
      .orderBy('league_id')
      .execute();
    return rows.map(({ league_id }) => league_id);
  }

  async findAllIds(): Promise<readonly string[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('leagues')
      .select('id')
      .orderBy('id')
      .execute();
    return rows.map(({ id }) => id);
  }

  async delete(id: string): Promise<void> {
    // Its members and its days hang from it and go with it.
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('leagues')
      .where('id', '=', id)
      .execute();
  }
}

/** The league and its members, written again as they are now. */
async function save(db: Transaction<GameTables>, snapshot: LeagueSnapshot): Promise<void> {
  const row = {
    name: snapshot.name,
    daily_dilemmas: [...snapshot.dailyDilemmas],
    time_zone: snapshot.timeZone,
    founder_member_id: snapshot.founderId,
    founded_at: snapshot.foundedAt,
    version: snapshot.version,
  };
  await db
    .insertInto('leagues')
    .values({ id: snapshot.id, ...row })
    .onConflict((conflict) => conflict.column('id').doUpdateSet(row))
    .execute();
  await db.deleteFrom('league_members').where('league_id', '=', snapshot.id).execute();
  if (snapshot.members.length === 0) return;
  await db
    .insertInto('league_members')
    .values(
      snapshot.members.map((member, position) => ({
        league_id: snapshot.id,
        id: member.id,
        position,
        nickname: member.nickname,
        avatar_face: member.avatar.face,
        avatar_hair: member.avatar.hair,
        avatar_color: member.avatar.color,
        identity: member.identity,
        joined_at: member.joinedAt,
        last_answered_on: member.lastAnsweredOn,
        taken_out: member.takenOut,
        resting: member.resting,
      })),
    )
    .execute();
}
