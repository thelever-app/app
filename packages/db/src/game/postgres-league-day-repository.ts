import {
  LeagueDay,
  type LeagueAmbience,
  type LeagueDayRepository,
  type LeagueDaySnapshot,
} from '@thelever-app/game';
import type { Kysely, Transaction } from 'kysely';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

/**
 * A day of a league in its rows: its answers, with their predictions, and its points once closed,
 * with what the titles of the week count: who voted with the minority or the majority, beside their
 * points, and whether each prediction was right.
 * Inside a command, reading it locks it, so two members who answer at once never overwrite each
 * other.
 */
export class PostgresLeagueDayRepository implements LeagueDayRepository {
  readonly #db: Kysely<GameTables>;

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  async save(day: LeagueDay): Promise<void> {
    const transaction = currentTransaction<GameTables>();
    if (transaction) return save(transaction, day.toSnapshot());
    await this.#db.transaction().execute((own) => save(own, day.toSnapshot()));
  }

  async find(
    leagueId: string,
    day: string,
    ambience: LeagueAmbience,
  ): Promise<LeagueDay | undefined> {
    const transaction = currentTransaction<GameTables>();
    const db = transaction ?? this.#db;
    const query = db
      .selectFrom('league_days')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', '=', day)
      .where('ambience', '=', ambience);
    const row = await (transaction ? query.forUpdate() : query).executeTakeFirst();
    if (!row) return undefined;
    return (await withWhatHangs(db, [row]))[0];
  }

  async findBetween(leagueId: string, from: string, to: string): Promise<LeagueDay[]> {
    const db = currentTransaction<GameTables>() ?? this.#db;
    const rows = await db
      .selectFrom('league_days')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', '>=', from)
      .where('day', '<=', to)
      .orderBy('day')
      // Classic first.
      .orderBy('ambience')
      .execute();
    return withWhatHangs(db, rows);
  }

  async deleteBefore(leagueId: string, day: string): Promise<void> {
    // Its answers, their predictions, its points and its hits hang from it and go with it.
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('league_days')
      .where('league_id', '=', leagueId)
      .where('day', '<', day)
      .execute();
  }
}

type DayRow = GameTables['league_days'];

/** The days with their answers, predictions, points and what the titles of the week count. */
async function withWhatHangs(
  db: Kysely<GameTables>,
  rows: readonly DayRow[],
): Promise<LeagueDay[]> {
  if (rows.length === 0) return [];
  const leagueId = rows[0]!.league_id;
  const days = rows.map(({ day }) => day);
  const [answers, predictions, points, hits, reports] = await Promise.all([
    db
      .selectFrom('league_day_answers')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', 'in', days)
      .orderBy('position')
      .execute(),
    db
      .selectFrom('league_day_predictions')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', 'in', days)
      .orderBy('position')
      .execute(),
    db
      .selectFrom('league_day_points')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', 'in', days)
      .orderBy('member_id')
      .execute(),
    db
      .selectFrom('league_day_hits')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', 'in', days)
      .orderBy('member_id')
      .orderBy('about_id')
      .execute(),
    db
      .selectFrom('league_day_reports')
      .selectAll()
      .where('league_id', '=', leagueId)
      .where('day', 'in', days)
      .orderBy('position')
      .execute(),
  ]);
  return rows.map((row) => {
    const ofTheDay = <T extends { day: string; ambience: string }>(entries: readonly T[]) =>
      entries.filter((entry) => entry.day === row.day && entry.ambience === row.ambience);
    const snapshot: LeagueDaySnapshot = {
      leagueId: row.league_id,
      day: row.day,
      ambience: row.ambience,
      timeZone: row.time_zone,
      dilemma: {
        dilemmaId: row.dilemma_id,
        version: row.dilemma_version,
        optionIds: row.option_ids,
      },
      answers: answers
        .filter((answer) => answer.day === row.day && answer.ambience === row.ambience)
        .map((answer) => ({
          memberId: answer.member_id,
          vote: answer.vote,
          votePredictions: predictions
            .filter(
              (prediction) =>
                prediction.day === row.day &&
                prediction.ambience === row.ambience &&
                prediction.member_id === answer.member_id,
            )
            .map(({ player_id, vote }) => ({ playerId: player_id, vote })),
          answeredAt: new Date(answer.answered_at),
        })),
      closedAt: row.closed_at && new Date(row.closed_at),
      points:
        row.closed_at === null
          ? null
          : ofTheDay(points).map(({ member_id, points: got }) => ({
              memberId: member_id,
              points: got,
            })),
      tally:
        row.closed_at === null
          ? null
          : {
              votes: ofTheDay(points).map(({ member_id, minority, majority }) => ({
                memberId: member_id,
                minority,
                majority,
              })),
              hits: ofTheDay(hits).map(({ member_id, about_id, right, points: got }) => ({
                memberId: member_id,
                aboutId: about_id,
                right,
                points: got,
              })),
            },
      didNotAnswer: row.did_not_answer,
      reportedBy: reports
        .filter((report) => report.day === row.day && report.ambience === row.ambience)
        .map(({ member_id }) => member_id),
      version: row.version,
    };
    return LeagueDay.fromSnapshot(snapshot);
  });
}

/** The day and what hangs from it, written again as they are now. */
async function save(db: Transaction<GameTables>, snapshot: LeagueDaySnapshot): Promise<void> {
  const key = { league_id: snapshot.leagueId, day: snapshot.day, ambience: snapshot.ambience };
  const row = {
    time_zone: snapshot.timeZone,
    dilemma_id: snapshot.dilemma.dilemmaId,
    dilemma_version: snapshot.dilemma.version,
    option_ids: [...snapshot.dilemma.optionIds],
    closed_at: snapshot.closedAt,
    did_not_answer: [...snapshot.didNotAnswer],
    version: snapshot.version,
  };
  await db
    .insertInto('league_days')
    .values({ ...key, ...row })
    .onConflict((conflict) => conflict.columns(['league_id', 'day', 'ambience']).doUpdateSet(row))
    .execute();
  // The predictions go with their answers.
  await db
    .deleteFrom('league_day_answers')
    .where('league_id', '=', snapshot.leagueId)
    .where('day', '=', snapshot.day)
    .where('ambience', '=', snapshot.ambience)
    .execute();
  await db
    .deleteFrom('league_day_points')
    .where('league_id', '=', snapshot.leagueId)
    .where('day', '=', snapshot.day)
    .where('ambience', '=', snapshot.ambience)
    .execute();
  await db
    .deleteFrom('league_day_hits')
    .where('league_id', '=', snapshot.leagueId)
    .where('day', '=', snapshot.day)
    .where('ambience', '=', snapshot.ambience)
    .execute();
  await db
    .deleteFrom('league_day_reports')
    .where('league_id', '=', snapshot.leagueId)
    .where('day', '=', snapshot.day)
    .where('ambience', '=', snapshot.ambience)
    .execute();
  if (snapshot.reportedBy.length > 0) {
    await db
      .insertInto('league_day_reports')
      .values(
        snapshot.reportedBy.map((memberId, position) => ({
          ...key,
          member_id: memberId,
          position,
        })),
      )
      .execute();
  }
  if (snapshot.answers.length > 0) {
    await db
      .insertInto('league_day_answers')
      .values(
        snapshot.answers.map((answer, position) => ({
          ...key,
          member_id: answer.memberId,
          position,
          vote: answer.vote,
          answered_at: answer.answeredAt,
        })),
      )
      .execute();
    const predictions = snapshot.answers.flatMap((answer) =>
      answer.votePredictions.map(({ playerId, vote }, position) => ({
        ...key,
        member_id: answer.memberId,
        position,
        player_id: playerId,
        vote,
      })),
    );
    if (predictions.length > 0) {
      await db.insertInto('league_day_predictions').values(predictions).execute();
    }
  }
  if (snapshot.points && snapshot.points.length > 0) {
    const sides = new Map(snapshot.tally?.votes.map((vote) => [vote.memberId, vote]));
    await db
      .insertInto('league_day_points')
      .values(
        snapshot.points.map(({ memberId, points }) => ({
          ...key,
          member_id: memberId,
          points,
          minority: sides.get(memberId)?.minority ?? false,
          majority: sides.get(memberId)?.majority ?? false,
        })),
      )
      .execute();
  }
  if (snapshot.tally && snapshot.tally.hits.length > 0) {
    await db
      .insertInto('league_day_hits')
      .values(
        snapshot.tally.hits.map(({ memberId, aboutId, right, points }) => ({
          ...key,
          member_id: memberId,
          about_id: aboutId,
          right,
          points,
        })),
      )
      .execute();
  }
}
