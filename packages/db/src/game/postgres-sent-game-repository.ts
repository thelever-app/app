import {
  KEPT_AFTER_CLOSING_MS,
  SentGame,
  type SentGameRepository,
  type SentGameSnapshot,
} from '@thelever-app/game';
import { type Kysely, sql, type Transaction } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';
import { keepDilemmaPlays } from './postgres-dilemma-plays.ts';

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * A sent game in its rows. Inside a command, reading it locks it until the command commits, so two
 * devices that claim a nickname or answer at once never overwrite each other.
 */
export class PostgresSentGameRepository implements SentGameRepository {
  readonly #db: Kysely<GameTables>;

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  /** What it played of the dilemmas goes to rows of their own, without who, that outlive it. */
  async save(game: SentGame): Promise<void> {
    const saveIn = async (db: Transaction<GameTables>) => {
      await save(db, game.toSnapshot());
      await keepDilemmaPlays(db, game.id, game.dilemmaPlays);
    };
    const transaction = currentTransaction<GameTables>();
    if (transaction) return saveIn(transaction);
    await this.#db.transaction().execute(saveIn);
  }

  async findById(id: string): Promise<SentGame | undefined> {
    const transaction = currentTransaction<GameTables>();
    // Only a command locks: a query reads without waiting.
    if (transaction) {
      await transaction
        .selectFrom('sent_games')
        .select('id')
        .where('id', '=', id)
        .forUpdate()
        .execute();
    }
    const row = await read(transaction ?? this.#db, id);
    return row && SentGame.restore(snapshotOf(row));
  }

  async findIdsWith(identity: string): Promise<readonly string[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('sent_game_members')
      .select('sent_game_id')
      .distinct()
      .where((eb) => eb.or([eb('identity', '=', identity), eb('kept_for', '=', identity)]))
      .orderBy('sent_game_id')
      .execute();
    return rows.map(({ sent_game_id }) => sent_game_id);
  }

  async findIdsDueToClose(at: Date): Promise<readonly string[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('sent_games')
      .select('id')
      .where('closed_at', 'is', null)
      .where(
        sql<Date>`created_at + deadline_hours * ${sql.lit(MS_PER_HOUR)} * interval '1 millisecond'`,
        '<=',
        at,
      )
      .orderBy('id')
      .execute();
    return rows.map(({ id }) => id);
  }

  async findIdsDueForDeletion(at: Date): Promise<readonly string[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('sent_games')
      .select('id')
      .where('closed_at', '<=', new Date(at.getTime() - KEPT_AFTER_CLOSING_MS))
      .orderBy('id')
      .execute();
    return rows.map(({ id }) => id);
  }

  async delete(id: string): Promise<void> {
    // Everything else hangs from it and goes with it.
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('sent_games')
      .where('id', '=', id)
      .execute();
  }
}

/** The sent game and what hangs from it, written again as it is now. */
async function save(db: Transaction<GameTables>, snapshot: SentGameSnapshot): Promise<void> {
  const { id, settings } = snapshot;
  const row = {
    sender_member_id: snapshot.senderId,
    version: snapshot.version,
    ambience: settings.ambience,
    variant: settings.play.variant,
    adults_only: settings.play.adultsOnly,
    compromising_dilemmas: settings.play.compromisingDilemmas,
    dilemma_language: settings.play.dilemmaLanguage,
    new_dilemmas: settings.play.newDilemmas,
    rounds: JSON.stringify(settings.play.rounds),
    deadline_hours: settings.deadlineHours,
    deadline_text: settings.deadlineText,
    name: settings.name,
    predictions: settings.predictions,
    created_at: snapshot.createdAt,
    closed_at: snapshot.closedAt,
    closed_by: snapshot.closedBy,
  };
  await db
    .insertInto('sent_games')
    .values({ id, ...row })
    .onConflict((conflict) => conflict.column('id').doUpdateSet(row))
    .execute();

  // What hangs from it is small: it is written again whole.
  await db.deleteFrom('sent_game_dilemmas').where('sent_game_id', '=', id).execute();
  await db.deleteFrom('sent_game_members').where('sent_game_id', '=', id).execute();
  await db.deleteFrom('sent_game_member_dilemmas').where('sent_game_id', '=', id).execute();
  await db.deleteFrom('sent_game_answers').where('sent_game_id', '=', id).execute();

  const people = new Map(
    snapshot.peopleInTheGap.map(({ dilemmaId, memberId }) => [dilemmaId, memberId]),
  );
  await db
    .insertInto('sent_game_dilemmas')
    .values(
      snapshot.dilemmas.map(({ dilemmaId, version, optionIds, hasGap, fixedOrder }, position) => ({
        sent_game_id: id,
        position,
        dilemma_id: dilemmaId,
        dilemma_version: version,
        option_ids: [...optionIds],
        has_gap: hasGap,
        fixed_order: fixedOrder,
        person_in_the_gap: people.get(dilemmaId) ?? null,
      })),
    )
    .execute();
  await db
    .insertInto('sent_game_members')
    .values(
      snapshot.members.map((member, position) => ({
        sent_game_id: id,
        id: member.id,
        position,
        nickname: member.nickname,
        avatar_face: member.avatar.face,
        avatar_hair: member.avatar.hair,
        avatar_color: member.avatar.color,
        identity: member.identity,
        sitting_out: member.sittingOut,
        taken_out: member.stoppedWaiting,
        kept_for: member.keptFor,
        chosen_avatar_face: member.chosenAvatar?.face ?? null,
        chosen_avatar_hair: member.chosenAvatar?.hair ?? null,
        chosen_avatar_color: member.chosenAvatar?.color ?? null,
      })),
    )
    .execute();
  const memberDilemmas = snapshot.members.flatMap((member) =>
    member.optionOrders.map(({ dilemmaId, optionOrder }) => {
      const report = member.reports.find((reported) => reported.dilemmaId === dilemmaId);
      return {
        sent_game_id: id,
        member_id: member.id,
        dilemma_id: dilemmaId,
        option_order: [...optionOrder],
        reported: report ? (report.offensive ? ('offensive' as const) : ('other' as const)) : null,
        skipped: member.skipped.includes(dilemmaId),
      };
    }),
  );
  if (memberDilemmas.length > 0) {
    await db.insertInto('sent_game_member_dilemmas').values(memberDilemmas).execute();
  }
  const answers = snapshot.members.flatMap((member) =>
    member.answers.map((answer) => ({
      sent_game_id: id,
      member_id: member.id,
      dilemma_id: answer.dilemmaId,
      vote: answer.vote,
      game_consent_version: answer.seal.gameConsentVersion,
      research_consent_version: answer.seal.researchConsentVersion,
      commercial_licence_consent_version: answer.seal.commercialLicenceConsentVersion,
      under_eighteen: answer.seal.underEighteen,
      objects_to_analytics: answer.seal.objectsToAnalytics,
      vote_predictions: JSON.stringify(answer.votePredictions),
      distribution_prediction:
        answer.distributionPrediction === null
          ? null
          : JSON.stringify(answer.distributionPrediction),
      ready: answer.ready,
      option_order: [...answer.optionOrder],
      language: answer.language,
    })),
  );
  if (answers.length > 0) await db.insertInto('sent_game_answers').values(answers).execute();
}

/** The sent game with everything that hangs from it, in one round trip. */
function read(db: Kysely<GameTables>, id: string) {
  return db
    .selectFrom('sent_games')
    .selectAll('sent_games')
    .select((eb) => [
      jsonArrayFrom(
        eb
          .selectFrom('sent_game_dilemmas')
          .selectAll()
          .whereRef('sent_game_dilemmas.sent_game_id', '=', 'sent_games.id')
          .orderBy('position'),
      ).as('dilemmas'),
      jsonArrayFrom(
        eb
          .selectFrom('sent_game_members')
          .selectAll()
          .whereRef('sent_game_members.sent_game_id', '=', 'sent_games.id')
          .orderBy('position'),
      ).as('members'),
      jsonArrayFrom(
        eb
          .selectFrom('sent_game_member_dilemmas')
          .selectAll()
          .whereRef('sent_game_member_dilemmas.sent_game_id', '=', 'sent_games.id'),
      ).as('memberDilemmas'),
      jsonArrayFrom(
        eb
          .selectFrom('sent_game_answers')
          .selectAll()
          .whereRef('sent_game_answers.sent_game_id', '=', 'sent_games.id'),
      ).as('answers'),
    ])
    .where('sent_games.id', '=', id)
    .executeTakeFirst();
}

type SentGameRow = NonNullable<Awaited<ReturnType<typeof read>>>;

function snapshotOf(row: SentGameRow): SentGameSnapshot {
  const dilemmaOrder = row.dilemmas.map(({ dilemma_id }) => dilemma_id);
  const inOrder = <T extends { readonly dilemma_id: string }>(items: readonly T[]): T[] =>
    [...items].sort(
      (one, other) => dilemmaOrder.indexOf(one.dilemma_id) - dilemmaOrder.indexOf(other.dilemma_id),
    );
  return {
    id: row.id,
    senderId: row.sender_member_id,
    settings: {
      ambience: row.ambience,
      play: {
        variant: row.variant,
        adultsOnly: row.adults_only,
        compromisingDilemmas: row.compromising_dilemmas,
        dilemmaLanguage: row.dilemma_language,
        rounds: row.rounds.map((round) =>
          round.origin === 'specific'
            ? { ...round, dilemma: { ...round.dilemma, private: false } }
            : round,
        ),
        newDilemmas: row.new_dilemmas,
      },
      deadlineHours: row.deadline_hours,
      deadlineText: row.deadline_text,
      name: row.name,
      predictions: row.predictions,
    },
    dilemmas: row.dilemmas.map((dilemma) => ({
      dilemmaId: dilemma.dilemma_id,
      version: dilemma.dilemma_version,
      optionIds: dilemma.option_ids,
      hasGap: dilemma.has_gap,
      fixedOrder: dilemma.fixed_order,
    })),
    createdAt: new Date(row.created_at),
    closedAt: row.closed_at && new Date(row.closed_at),
    closedBy: row.closed_by,
    version: row.version,
    peopleInTheGap: row.dilemmas.flatMap(({ dilemma_id, person_in_the_gap }) =>
      person_in_the_gap === null ? [] : [{ dilemmaId: dilemma_id, memberId: person_in_the_gap }],
    ),
    members: row.members.map((member) => {
      const own = inOrder(row.memberDilemmas.filter(({ member_id }) => member_id === member.id));
      return {
        id: member.id,
        nickname: member.nickname,
        avatar: { face: member.avatar_face, hair: member.avatar_hair, color: member.avatar_color },
        identity: member.identity,
        optionOrders: own.map(({ dilemma_id, option_order }) => ({
          dilemmaId: dilemma_id,
          optionOrder: option_order,
        })),
        reports: own.flatMap(({ dilemma_id, reported }) =>
          reported === null ? [] : [{ dilemmaId: dilemma_id, offensive: reported === 'offensive' }],
        ),
        skipped: own.filter(({ skipped }) => skipped).map(({ dilemma_id }) => dilemma_id),
        sittingOut: member.sitting_out,
        stoppedWaiting: member.taken_out,
        keptFor: member.kept_for,
        chosenAvatar:
          member.chosen_avatar_face === null ||
          member.chosen_avatar_hair === null ||
          member.chosen_avatar_color === null
            ? null
            : {
                face: member.chosen_avatar_face,
                hair: member.chosen_avatar_hair,
                color: member.chosen_avatar_color,
              },
        answers: inOrder(row.answers.filter(({ member_id }) => member_id === member.id)).map(
          (answer) => ({
            dilemmaId: answer.dilemma_id,
            vote: answer.vote,
            votePredictions: answer.vote_predictions,
            distributionPrediction: answer.distribution_prediction,
            ready: answer.ready,
            optionOrder: answer.option_order,
            responseTimeMs: null,
            language: answer.language,
            seal: {
              gameConsentVersion: answer.game_consent_version,
              researchConsentVersion: answer.research_consent_version,
              commercialLicenceConsentVersion: answer.commercial_licence_consent_version,
              underEighteen: answer.under_eighteen,
              objectsToAnalytics: answer.objects_to_analytics,
            },
          }),
        ),
      };
    }),
  };
}
