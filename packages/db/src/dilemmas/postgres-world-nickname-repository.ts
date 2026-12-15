import { WorldNickname, type WorldNicknameRepository } from '@thelever-app/dilemmas';
import type { Kysely, Selectable } from 'kysely';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

export class PostgresWorldNicknameRepository implements WorldNicknameRepository {
  readonly #db: Kysely<DilemmasTables>;

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async save(nickname: WorldNickname): Promise<void> {
    const { id, identity, nickname: name, avatar } = nickname.toSnapshot();
    const row = {
      identity,
      nickname: name,
      avatar_face: avatar.face as DilemmasTables['world_nicknames']['avatar_face'],
      avatar_hair: avatar.hair as DilemmasTables['world_nicknames']['avatar_hair'],
      avatar_color: avatar.color as DilemmasTables['world_nicknames']['avatar_color'],
    };
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .insertInto('world_nicknames')
      .values({ id, ...row })
      .onConflict((conflict) => conflict.column('id').doUpdateSet(row))
      .execute();
  }

  async findOf(identity: string): Promise<WorldNickname | undefined> {
    const row = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('world_nicknames')
      .selectAll()
      .where('identity', '=', identity)
      .executeTakeFirst();
    return row && nicknameOf(row);
  }

  async findById(id: string): Promise<WorldNickname | undefined> {
    const row = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('world_nicknames')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row && nicknameOf(row);
  }

  async findOfEach(identities: readonly string[]): Promise<ReadonlyMap<string, WorldNickname>> {
    if (identities.length === 0) return new Map();
    const rows = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('world_nicknames')
      .selectAll()
      .where('identity', 'in', [...identities])
      .execute();
    return new Map(rows.map((row) => [row.identity, nicknameOf(row)]));
  }

  async forgetOf(identity: string): Promise<void> {
    await (currentTransaction<DilemmasTables>() ?? this.#db)
      .deleteFrom('world_nicknames')
      .where('identity', '=', identity)
      .execute();
  }
}

function nicknameOf(row: Selectable<DilemmasTables['world_nicknames']>): WorldNickname {
  return WorldNickname.fromSnapshot({
    id: row.id,
    identity: row.identity,
    nickname: row.nickname,
    avatar: { face: row.avatar_face, hair: row.avatar_hair, color: row.avatar_color },
  });
}
