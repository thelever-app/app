import {
  type ArgumentsSnapshot,
  CATALOG_ID_PATTERN,
  type Creator,
  Dilemma,
  DilemmaChangedMeanwhileError,
  type DilemmaRepository,
  type DilemmaSnapshot,
  hasGap,
  type Rejection,
  type TranslationOf,
  type VersionSnapshot,
} from '@thelever-app/dilemmas';
import {
  type ExpressionBuilder,
  type Kysely,
  type Selectable,
  sql,
  type Transaction,
} from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import type { DilemmasTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

function creatorOf({
  creator_type,
  creator_identity,
}: Pick<DilemmasTables['dilemmas'], 'creator_type' | 'creator_identity'>): Creator {
  if (creator_type === 'player') return { type: 'player', identity: creator_identity ?? '' };
  return { type: creator_type };
}

type Row = Selectable<DilemmasTables['dilemmas']> &
  Selectable<DilemmasTables['dilemma_versions']> & {
    readonly options: readonly { readonly id: string; readonly text: string }[];
    readonly tags: readonly { readonly tag: string }[];
    readonly argument_context: readonly { readonly context: string | null }[];
    readonly option_arguments: readonly {
      readonly optionId: string;
      readonly for: string;
      readonly against: string;
    }[];
    readonly rejection_facts: Record<string, string> | null;
    readonly rejection_rule: string | null;
    readonly rejection_decided_at: Date | null;
    /** Only where the changes in review were asked for, and only if there are any. */
    readonly pending?: VersionSnapshot | null;
    /** Only where the current version was asked for: another one each time the dilemma is saved. */
    readonly revision?: string;
  };

/** The transaction that wrote the row last, which PostgreSQL keeps in every row. */
const REVISION = sql<string>`dilemmas.xmin::text`;

/** The rows of a version as the dilemma they make, with its changes in review if they were read. */
function dilemmaOf(row: Row): Dilemma {
  const [argued] = row.argument_context;
  const args: ArgumentsSnapshot | undefined = argued && {
    ...(argued.context === null ? {} : { context: argued.context }),
    options: row.option_arguments,
  };
  const rejection: Rejection | undefined =
    row.rejection_facts === null || row.rejection_rule === null || row.rejection_decided_at === null
      ? undefined
      : {
          facts: row.rejection_facts,
          rule: row.rejection_rule,
          decidedAt: row.rejection_decided_at,
        };
  return Dilemma.restore({
    id: row.id,
    publicId: row.public_id,
    language: row.language,
    ...(row.name === null ? {} : { name: row.name }),
    creator: creatorOf(row),
    visibility: row.visibility,
    version: {
      number: row.number,
      text: row.text,
      options: row.options,
      category: row.category,
      tags: row.tags.map(({ tag }) => tag),
      minimumAge: row.minimum_age,
      type: row.type,
      compromising: row.compromising,
      scale: row.scale,
      fixedOrder: row.fixed_order,
      status: row.status,
      ...(row.translation_of === null ||
      row.translation_of_version === null ||
      row.translation === null
        ? {}
        : {
            translationOf: { dilemmaId: row.translation_of, version: row.translation_of_version },
            translation: row.translation,
          }),
      ...(args === undefined ? {} : { arguments: args }),
      ...(rejection === undefined ? {} : { rejection }),
      ...(row.has_been_public ? { hasBeenPublic: true as const } : {}),
    },
    ...(row.moderation === null || row.moderation_status_before === null
      ? {}
      : { moderation: { by: row.moderation, statusBefore: row.moderation_status_before } }),
    ...(row.pending ? { pending: row.pending } : {}),
    ...(row.publication === null ? {} : { publication: row.publication }),
    ...(row.last_number === null ? {} : { lastNumber: row.last_number }),
  });
}

/** The options, the tags and the arguments of the version in each row, in order. */
function contentOfTheVersion(
  eb: ExpressionBuilder<DilemmasTables, 'dilemmas' | 'dilemma_versions'>,
) {
  return [
    jsonArrayFrom(
      eb
        .selectFrom('dilemma_version_options')
        .select(['option_id as id', 'text'])
        .whereRef('dilemma_version_options.dilemma_id', '=', 'dilemma_versions.dilemma_id')
        .whereRef('dilemma_version_options.version', '=', 'dilemma_versions.number')
        .orderBy('position'),
    ).as('options'),
    jsonArrayFrom(
      eb
        .selectFrom('dilemma_version_tags')
        .select('tag')
        .whereRef('dilemma_version_tags.dilemma_id', '=', 'dilemma_versions.dilemma_id')
        .whereRef('dilemma_version_tags.version', '=', 'dilemma_versions.number')
        .orderBy('position'),
    ).as('tags'),
    jsonArrayFrom(
      eb
        .selectFrom('dilemma_version_arguments')
        .select('context')
        .whereRef('dilemma_version_arguments.dilemma_id', '=', 'dilemma_versions.dilemma_id')
        .whereRef('dilemma_version_arguments.version', '=', 'dilemma_versions.number'),
    ).as('argument_context'),
    jsonArrayFrom(
      eb
        .selectFrom('dilemma_version_option_arguments as argued')
        .innerJoin('dilemma_version_options as argued_option', (join) =>
          join
            .onRef('argued_option.dilemma_id', '=', 'argued.dilemma_id')
            .onRef('argued_option.version', '=', 'argued.version')
            .onRef('argued_option.option_id', '=', 'argued.option_id'),
        )
        .select([
          'argued.option_id as optionId',
          'argued.argument_for as for',
          'argued.argument_against as against',
        ])
        .whereRef('argued.dilemma_id', '=', 'dilemma_versions.dilemma_id')
        .whereRef('argued.version', '=', 'dilemma_versions.number')
        .orderBy('argued_option.position'),
    ).as('option_arguments'),
  ] as const;
}

/**
 * Each version in its own rows, inserted once; saving again only changes the status, the
 * visibility, what came of publishing it, the name, the arguments and the rejection of the version
 * saved. The changes in review of a dilemma of a player wait in a row of their own, never among the versions games play.
 */
export class PostgresDilemmaRepository implements DilemmaRepository {
  readonly #db: Kysely<DilemmasTables>;
  /** The revision each dilemma was read or saved at. */
  readonly #revisions = new WeakMap<Dilemma, string>();

  constructor(db: Kysely<DilemmasTables>) {
    this.#db = db;
  }

  async save(dilemma: Dilemma): Promise<void> {
    const transaction = currentTransaction<DilemmasTables>();
    if (transaction) return this.#saveIfUnchanged(transaction, dilemma);
    await this.#db.transaction().execute((own) => this.#saveIfUnchanged(own, dilemma));
  }

  async findById(id: string): Promise<Dilemma | undefined> {
    const row = await this.#current().where('dilemmas.id', '=', id).executeTakeFirst();
    return row && this.#read(row);
  }

  async findVersion(id: string, version: number): Promise<Dilemma | undefined> {
    const row = await this.#versions()
      .where('dilemmas.id', '=', id)
      .where('dilemma_versions.number', '=', version)
      .executeTakeFirst();
    return row && this.#read(row);
  }

  async findTranslation(original: TranslationOf, language: string): Promise<Dilemma | undefined> {
    const row = await this.#versions()
      .where('dilemmas.translation_of', '=', original.dilemmaId)
      .where('dilemmas.language', '=', language)
      .where('dilemma_versions.translation_of_version', '=', original.version)
      .orderBy('dilemma_versions.number', 'desc')
      .limit(1)
      .executeTakeFirst();
    return row && this.#read(row);
  }

  async findTranslationsOf(originalId: string): Promise<Dilemma[]> {
    const rows = await this.#current()
      .where('dilemmas.translation_of', '=', originalId)
      .orderBy('dilemmas.id')
      .execute();
    return rows.map((row) => this.#read(row));
  }

  async findCreatedBy(identity: string): Promise<Dilemma[]> {
    const rows = await this.#current()
      .where('dilemmas.creator_type', '=', 'player')
      .where('dilemmas.creator_identity', '=', identity)
      .where('dilemmas.translation_of', 'is', null)
      .orderBy('dilemmas.created_at', 'desc')
      .orderBy('dilemmas.id', 'desc')
      .execute();
    return rows.map((row) => this.#read(row));
  }

  async findIdsInExploration(): Promise<string[]> {
    const rows = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('dilemma_versions')
      .innerJoin('dilemmas', 'dilemmas.id', 'dilemma_versions.dilemma_id')
      .select('dilemmas.id')
      .where('dilemma_versions.status', '=', 'in-exploration')
      .where('dilemmas.visibility', '=', 'public')
      .where('dilemmas.creator_type', '!=', 'curation-team')
      .where('dilemmas.translation_of', 'is', null)
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('dilemma_versions as later')
              .select('later.number')
              .whereRef('later.dilemma_id', '=', 'dilemma_versions.dilemma_id')
              .whereRef('later.number', '>', 'dilemma_versions.number'),
          ),
        ),
      )
      .orderBy('dilemmas.created_at')
      .orderBy('dilemmas.id')
      .execute();
    return rows.map(({ id }) => id);
  }

  /**
   * The versions go first, with everything that hangs from them; then the dilemma, with its changes
   * in review. The reports of a version keep it: a dilemma someone reported is withdrawn instead.
   */
  async delete(id: string): Promise<void> {
    const transaction = currentTransaction<DilemmasTables>();
    if (transaction) return this.#delete(transaction, id);
    await this.#db.transaction().execute((own) => this.#delete(own, id));
  }

  async #delete(db: Transaction<DilemmasTables>, id: string): Promise<void> {
    await db.deleteFrom('dilemma_versions').where('dilemma_id', '=', id).execute();
    await db.deleteFrom('dilemmas').where('id', '=', id).execute();
  }

  async findByPublicId(publicId: string): Promise<Dilemma | undefined> {
    const dilemma = await (currentTransaction<DilemmasTables>() ?? this.#db)
      .selectFrom('dilemmas')
      .select('id')
      .where('public_id', '=', publicId)
      .executeTakeFirst();
    return dilemma && this.findById(dilemma.id);
  }

  async findWithPublicPage(): Promise<Dilemma[]> {
    const rows = await this.#publishableOfTheCatalog()
      .where('dilemma_versions.status', '=', 'in-catalog')
      .where(({ eb, or, exists, selectFrom }) =>
        or([
          eb('dilemmas.translation_of', 'is', null),
          exists(
            selectFrom('dilemmas as original')
              .innerJoin('dilemma_versions as original_version', (join) =>
                join
                  .onRef('original_version.dilemma_id', '=', 'original.id')
                  .onRef('original_version.number', '=', 'dilemma_versions.translation_of_version'),
              )
              .select('original.id')
              .whereRef('original.id', '=', 'dilemmas.translation_of')
              .where('original.visibility', '=', 'public')
              .where('original_version.status', '=', 'in-catalog')
              .where(({ not, exists, selectFrom }) =>
                not(
                  exists(
                    selectFrom('dilemma_versions as later')
                      .select('later.number')
                      .whereRef('later.dilemma_id', '=', 'original_version.dilemma_id')
                      .whereRef('later.number', '>', 'original_version.number'),
                  ),
                ),
              ),
          ),
        ]),
      )
      .execute();
    return rows.map((row) => this.#read(row));
  }

  async findWithdrawnFromCatalog(): Promise<Dilemma[]> {
    const rows = await this.#publishableOfTheCatalog()
      .where('dilemmas.translation_of', 'is', null)
      .where('dilemma_versions.status', '=', 'withdrawn')
      .execute();
    return rows.map((row) => this.#read(row));
  }

  /**
   * The public dilemmas of the curated catalog whose current version could be on the web: suitable
   * from 16, as the web asks no age, not compromising, named and with reviewed arguments; by id.
   */
  #publishableOfTheCatalog() {
    return this.#currentOfTheCatalog()
      .where('dilemma_versions.minimum_age', '=', 16)
      .where('dilemma_versions.compromising', '=', false)
      .where('dilemmas.name', 'is not', null)
      .where(({ exists, selectFrom }) =>
        exists(
          selectFrom('dilemma_version_arguments as reviewed')
            .select('reviewed.version')
            .whereRef('reviewed.dilemma_id', '=', 'dilemma_versions.dilemma_id')
            .whereRef('reviewed.version', '=', 'dilemma_versions.number'),
        ),
      );
  }

  /** The public dilemmas of the curated catalog at their current version, by id. */
  #currentOfTheCatalog() {
    return this.#versions()
      .where('dilemmas.visibility', '=', 'public')
      .where(sql<boolean>`dilemmas.id ~ ${CATALOG_ID_PATTERN}`)
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('dilemma_versions as later')
              .select('later.number')
              .whereRef('later.dilemma_id', '=', 'dilemma_versions.dilemma_id')
              .whereRef('later.number', '>', 'dilemma_versions.number'),
          ),
        ),
      )
      .orderBy('dilemmas.id');
  }

  /** Every dilemma at its current version, with its changes in review, to narrow down. */
  #current() {
    return this.#versions()
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('dilemma_versions as later')
              .select('later.number')
              .whereRef('later.dilemma_id', '=', 'dilemma_versions.dilemma_id')
              .whereRef('later.number', '>', 'dilemma_versions.number'),
          ),
        ),
      )
      .select(REVISION.as('revision'))
      .select((eb) =>
        eb
          .selectFrom('dilemma_pending_versions')
          .select(sql<VersionSnapshot>`dilemma_pending_versions.version`.as('version'))
          .whereRef('dilemma_pending_versions.dilemma_id', '=', 'dilemmas.id')
          .as('pending'),
      );
  }

  /** Every version of every dilemma, with its content and why it was rejected, to narrow down. */
  #versions(db: Kysely<DilemmasTables> = currentTransaction<DilemmasTables>() ?? this.#db) {
    return db
      .selectFrom('dilemmas')
      .innerJoin('dilemma_versions', 'dilemma_versions.dilemma_id', 'dilemmas.id')
      .leftJoin('dilemma_version_rejections as rejection', (join) =>
        join
          .onRef('rejection.dilemma_id', '=', 'dilemma_versions.dilemma_id')
          .onRef('rejection.version', '=', 'dilemma_versions.number'),
      )
      .selectAll(['dilemmas', 'dilemma_versions'])
      .select([
        'rejection.facts as rejection_facts',
        'rejection.rule as rejection_rule',
        'rejection.decided_at as rejection_decided_at',
      ])
      .select(contentOfTheVersion);
  }

  /** The dilemma of the row, which is saved again only if nobody saves it before. */
  #read(row: Row): Dilemma {
    const dilemma = dilemmaOf(row);
    if (row.revision !== undefined) this.#revisions.set(dilemma, row.revision);
    return dilemma;
  }

  /** Locks the row before looking at it, so whoever saves it at the same time goes before or waits. */
  async #saveIfUnchanged(db: Transaction<DilemmasTables>, dilemma: Dilemma): Promise<void> {
    const read = this.#revisions.get(dilemma);
    if (read !== undefined) {
      const now = await db
        .selectFrom('dilemmas')
        .select(REVISION.as('revision'))
        .where('id', '=', dilemma.id)
        .forUpdate()
        .executeTakeFirst();
      if (now?.revision !== read) throw new DilemmaChangedMeanwhileError(dilemma.id);
    }
    await this.#save(db, dilemma.toSnapshot());
    const { revision } = await db
      .selectFrom('dilemmas')
      .select(REVISION.as('revision'))
      .where('id', '=', dilemma.id)
      .executeTakeFirstOrThrow();
    this.#revisions.set(dilemma, revision);
  }

  async #save(db: Transaction<DilemmasTables>, snapshot: DilemmaSnapshot): Promise<void> {
    const { id, language, creator, visibility, version } = snapshot;
    const changing = {
      visibility,
      name: snapshot.name ?? null,
      moderation: snapshot.moderation?.by ?? null,
      moderation_status_before: snapshot.moderation?.statusBefore ?? null,
      publication: snapshot.publication ?? null,
      last_number: snapshot.lastNumber ?? null,
    };
    await db
      .insertInto('dilemmas')
      .values({
        id,
        public_id: snapshot.publicId,
        language,
        translation_of: version.translationOf?.dilemmaId ?? null,
        creator_type: creator.type,
        creator_identity: creator.type === 'player' ? creator.identity : null,
        ...changing,
      })
      .onConflict((conflict) =>
        conflict.column('id').doUpdateSet({
          ...changing,
          // A player who deletes a dilemma someone reported leaves it unlinked, and nothing links
          // it again.
          creator_type: sql`case when dilemmas.creator_type = 'unlinked-player' then dilemmas.creator_type else excluded.creator_type end`,
          creator_identity: sql`case when dilemmas.creator_type = 'unlinked-player' then null else excluded.creator_identity end`,
        }),
      )
      .execute();
    await this.#savePending(db, id, snapshot.pending);

    const saved = await db
      .selectFrom('dilemma_versions')
      .select('number')
      .where('dilemma_id', '=', id)
      .where('number', '=', version.number)
      .executeTakeFirst();
    if (saved) {
      await db
        .updateTable('dilemma_versions')
        .set({
          status: version.status,
          translation: version.translation ?? null,
          has_been_public: version.hasBeenPublic ?? false,
        })
        .where('dilemma_id', '=', id)
        .where('number', '=', version.number)
        .execute();
      await this.#saveArguments(db, id, version.number, version.arguments);
      await this.#saveRejection(db, id, version.number, version.rejection);
      return;
    }

    await db
      .insertInto('dilemma_versions')
      .values({
        dilemma_id: id,
        number: version.number,
        text: version.text,
        category: version.category,
        minimum_age: version.minimumAge,
        type: version.type,
        compromising: version.compromising,
        scale: version.scale,
        fixed_order: version.fixedOrder,
        has_gap: hasGap([version.text, ...version.options.map((option) => option.text)]),
        status: version.status,
        translation_of_version: version.translationOf?.version ?? null,
        translation: version.translation ?? null,
        has_been_public: version.hasBeenPublic ?? false,
      })
      .execute();
    await db
      .insertInto('dilemma_version_options')
      .values(
        version.options.map((option, position) => ({
          dilemma_id: id,
          version: version.number,
          position,
          option_id: option.id,
          text: option.text,
        })),
      )
      .execute();
    if (version.tags.length > 0) {
      await db
        .insertInto('dilemma_version_tags')
        .values(
          version.tags.map((tag, position) => ({
            dilemma_id: id,
            version: version.number,
            position,
            tag,
          })),
        )
        .execute();
    }
    await this.#saveArguments(db, id, version.number, version.arguments);
    await this.#saveRejection(db, id, version.number, version.rejection);
  }

  /** The changes in review as they are now: none once approved, rejected or discarded. */
  async #savePending(
    db: Transaction<DilemmasTables>,
    dilemmaId: string,
    pending: VersionSnapshot | undefined,
  ): Promise<void> {
    if (!pending) {
      await db.deleteFrom('dilemma_pending_versions').where('dilemma_id', '=', dilemmaId).execute();
      return;
    }
    const version = JSON.stringify(pending);
    await db
      .insertInto('dilemma_pending_versions')
      .values({ dilemma_id: dilemmaId, version })
      .onConflict((conflict) => conflict.column('dilemma_id').doUpdateSet({ version }))
      .execute();
  }

  /** Why the curation team rejected that version, if it did, replacing what it had. */
  async #saveRejection(
    db: Transaction<DilemmasTables>,
    dilemmaId: string,
    version: number,
    rejection: Rejection | undefined,
  ): Promise<void> {
    if (!rejection) {
      await db
        .deleteFrom('dilemma_version_rejections')
        .where('dilemma_id', '=', dilemmaId)
        .where('version', '=', version)
        .execute();
      return;
    }
    const changing = {
      facts: JSON.stringify(rejection.facts),
      rule: rejection.rule,
      decided_at: rejection.decidedAt,
    };
    await db
      .insertInto('dilemma_version_rejections')
      .values({ dilemma_id: dilemmaId, version, ...changing })
      .onConflict((conflict) => conflict.columns(['dilemma_id', 'version']).doUpdateSet(changing))
      .execute();
  }

  /** The arguments of that version as they are now, replacing what it had. */
  async #saveArguments(
    db: Transaction<DilemmasTables>,
    dilemmaId: string,
    version: number,
    args: ArgumentsSnapshot | undefined,
  ): Promise<void> {
    await db
      .deleteFrom('dilemma_version_arguments')
      .where('dilemma_id', '=', dilemmaId)
      .where('version', '=', version)
      .execute();
    if (!args) return;
    await db
      .insertInto('dilemma_version_arguments')
      .values({ dilemma_id: dilemmaId, version, context: args.context ?? null })
      .execute();
    await db
      .insertInto('dilemma_version_option_arguments')
      .values(
        args.options.map((option) => ({
          dilemma_id: dilemmaId,
          version,
          option_id: option.optionId,
          argument_for: option.for,
          argument_against: option.against,
        })),
      )
      .execute();
  }
}
