import { isDeepStrictEqual } from 'node:util';
import {
  Game,
  type GameRepository,
  type GameSnapshot,
  type PlayedVersion,
  type PrivatePlay,
  type PrivatePlayCounts,
  type PrivatePlayQueries,
} from '@thelever-app/game';
import { type Insertable, type Kysely, sql, type Transaction } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import type { GameTables } from '../schema.ts';
import { currentTransaction } from '../transaction.ts';

type AnswerRow = Insertable<GameTables['answers']>;
type PlayerDilemmaRow = Insertable<GameTables['game_player_dilemmas']>;
type PlayerRow = Insertable<GameTables['game_players']>;
type ReactionRow = Insertable<GameTables['reactions']>;

/** What a command read or saved of a game: the game and what it played of the private dilemmas. */
interface KnownGame {
  readonly snapshot: GameSnapshot;
  readonly privatePlays: readonly PrivatePlay[];
}

/**
 * A game in its rows. Inside a command, reading it locks the row of its room, the same lock every
 * command on that room takes, so commands on a room and on its games never overlap. A command
 * writes only the rows it changed since it read or saved the game: in a room of 50, one answer
 * is one row, not the 600 the game may hold. What it played of the private dilemmas goes to rows
 * of their own, without who, that outlive the game and the room.
 */
export class PostgresGameRepository implements GameRepository, PrivatePlayQueries {
  readonly #db: Kysely<GameTables>;
  /** What each command last read or saved of each game, to compare with what it saves next. */
  readonly #known = new WeakMap<Transaction<GameTables>, Map<string, KnownGame>>();

  constructor(db: Kysely<GameTables>) {
    this.#db = db;
  }

  async save(game: Game): Promise<void> {
    const current = { snapshot: game.toSnapshot(), privatePlays: game.privatePlays };
    const transaction = currentTransaction<GameTables>();
    if (!transaction) {
      await this.#db.transaction().execute((own) => this.#save(own, current, undefined));
      return;
    }
    await this.#save(transaction, current, this.#known.get(transaction)?.get(game.id));
    this.#remember(transaction, current);
  }

  #remember(transaction: Transaction<GameTables>, game: KnownGame): void {
    const known = this.#known.get(transaction) ?? new Map<string, KnownGame>();
    known.set(game.snapshot.id, game);
    this.#known.set(transaction, known);
  }

  async findById(id: string): Promise<Game | undefined> {
    const transaction = currentTransaction<GameTables>();
    if (transaction) await lockRoomOf(transaction, id);
    const row = await readGame(transaction ?? this.#db, id);
    if (!row) return undefined;
    const found = Game.restore(snapshotOf(row));
    if (transaction) {
      this.#remember(transaction, {
        snapshot: found.toSnapshot(),
        privatePlays: found.privatePlays,
      });
    }
    return found;
  }

  async countsOf(current: readonly PlayedVersion[]): Promise<PrivatePlayCounts> {
    const dilemmaIds = [...new Set(current.map(({ dilemmaId }) => dilemmaId))];
    if (dilemmaIds.length === 0) return { games: 0, answers: 0, reactions: [], currentAnswers: [] };
    const db = currentTransaction<GameTables>() ?? this.#db;
    const plays = await db
      .selectFrom('private_dilemma_plays')
      .select(['game_id', 'dilemma_id', 'version', 'positions'])
      .where('dilemma_id', 'in', dilemmaIds)
      .orderBy('kept_at')
      .orderBy('game_id')
      .orderBy('dilemma_id')
      .execute();
    const reactions = await db
      .selectFrom('private_dilemma_plays')
      .select([
        sql<string>`unnest(reactions)`.as('reaction'),
        sql<number>`count(*)::integer`.as('count'),
      ])
      .where('dilemma_id', 'in', dilemmaIds)
      .groupBy(sql`1`)
      .orderBy(sql`2`, 'desc')
      .orderBy(sql`1`)
      .execute();
    const isCurrent = ({ dilemma_id, version }: (typeof plays)[number]) =>
      current.some((played) => played.dilemmaId === dilemma_id && played.version === version);
    return {
      games: new Set(plays.map(({ game_id }) => game_id)).size,
      answers: plays.reduce((sum, { positions }) => sum + positions.length, 0),
      reactions,
      currentAnswers: plays.filter(isCurrent).flatMap(({ positions }) => positions),
    };
  }

  async idsOfRoom(roomId: string): Promise<readonly string[]> {
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('games')
      .select('id')
      .where('room_id', '=', roomId)
      .orderBy('id')
      .execute();
    return rows.map(({ id }) => id);
  }

  async idsPlaying(dilemmaIds: readonly string[]): Promise<readonly string[]> {
    if (dilemmaIds.length === 0) return [];
    const rows = await (currentTransaction<GameTables>() ?? this.#db)
      .selectFrom('game_dilemmas')
      .select('game_id')
      .distinct()
      .where('dilemma_id', 'in', dilemmaIds)
      .orderBy('game_id')
      .execute();
    return rows.map(({ game_id }) => game_id);
  }

  /**
   * Everything of a game hangs from its row in cascade: its dilemmas, its players and their answers.
   * What it played of the private dilemmas stays, without who.
   */
  async deleteOfRoom(roomId: string): Promise<void> {
    await (currentTransaction<GameTables>() ?? this.#db)
      .deleteFrom('games')
      .where('room_id', '=', roomId)
      .execute();
  }

  /** Writes the game: only what changed since the command last knew it, or all of it if it did not. */
  async #save(
    db: Transaction<GameTables>,
    { snapshot, privatePlays }: KnownGame,
    known: KnownGame | undefined,
  ): Promise<void> {
    await this.#saveGame(db, snapshot);
    if (known) await this.#saveChanges(db, known.snapshot, snapshot);
    else await this.#saveWhole(db, snapshot);
    await this.#savePrivatePlays(
      db,
      snapshot.id,
      privatePlays.filter(
        (play) => !known?.privatePlays.some((before) => isDeepStrictEqual(before, play)),
      ),
    );
  }

  /**
   * What the game played of each private dilemma, replacing what it had played before, and keeping
   * when it was first kept.
   */
  async #savePrivatePlays(
    db: Transaction<GameTables>,
    gameId: string,
    plays: readonly PrivatePlay[],
  ): Promise<void> {
    if (plays.length === 0) return;
    await db
      .insertInto('private_dilemma_plays')
      .values(
        plays.map(({ dilemmaId, version, positions, reactions }) => ({
          game_id: gameId,
          dilemma_id: dilemmaId,
          version,
          positions: [...positions],
          reactions: [...reactions],
        })),
      )
      .onConflict((conflict) =>
        conflict.columns(['game_id', 'dilemma_id']).doUpdateSet((eb) => ({
          version: eb.ref('excluded.version'),
          positions: eb.ref('excluded.positions'),
          reactions: eb.ref('excluded.reactions'),
        })),
      )
      .execute();
  }

  /** Replaces whatever was stored of the game, which the command had not read. */
  async #saveWhole(db: Transaction<GameTables>, snapshot: GameSnapshot): Promise<void> {
    await this.#saveDilemmas(db, snapshot);
    // The answers and the dilemmas of each player go before the players they belong to.
    await db.deleteFrom('answers').where('game_id', '=', snapshot.id).execute();
    await db.deleteFrom('game_player_dilemmas').where('game_id', '=', snapshot.id).execute();
    await this.#savePlayers(db, snapshot, playerRowsOf(snapshot));
    await this.#upsertPlayerDilemmas(db, playerDilemmaRowsOf(snapshot));
    await this.#upsertAnswers(db, answerRowsOf(snapshot));
    await this.#saveReactions(db, snapshot);
  }

  /** Writes only what the command changed since it read or saved the game. */
  async #saveChanges(
    db: Transaction<GameTables>,
    known: GameSnapshot,
    snapshot: GameSnapshot,
  ): Promise<void> {
    if (
      !isDeepStrictEqual(known.peopleInTheGap, snapshot.peopleInTheGap) ||
      !isDeepStrictEqual(known.timesSpent, snapshot.timesSpent)
    ) {
      await this.#saveDilemmas(db, snapshot);
    }
    if (!isDeepStrictEqual(known.reactions, snapshot.reactions)) {
      await this.#saveReactions(db, snapshot);
    }
    const answers = changesOf(answerRowsOf(known), answerRowsOf(snapshot), answerKey);
    // The answers go before the players they belong to.
    await this.#deleteAnswers(db, answers.gone);
    const players = changesOf(playerRowsOf(known), playerRowsOf(snapshot), playerKey);
    if (players.gone.length > 0 || players.changed.length > 0) {
      await this.#savePlayers(db, snapshot, players.changed);
    }
    await this.#upsertPlayerDilemmas(
      db,
      changesOf(playerDilemmaRowsOf(known), playerDilemmaRowsOf(snapshot), answerKey).changed,
    );
    await this.#upsertAnswers(db, answers.changed);
  }

  /** What the game copied of its room when it started never changes either. */
  async #saveGame(
    db: Transaction<GameTables>,
    { id, roomId, version, settings, round, stage, readyToMoveOn }: GameSnapshot,
  ): Promise<void> {
    const changing = {
      version,
      round_position: round?.position ?? null,
      round_phase: round?.phase ?? null,
      round_started_at: round?.startedAt ?? null,
      round_ends_at: round?.endsAt ?? null,
      round_revealed_by: round?.revealedBy ?? null,
      round_moved_on_by: round?.movedOnBy ?? null,
      round_revealed_at: round?.revealedAt ?? null,
      stage: stage.kind,
      stage_moved_on_by: stage.movedOnBy,
      stage_step: stage.step,
      ready_to_move_on: [...readyToMoveOn],
    };
    await db
      .insertInto('games')
      .values({
        id,
        room_id: roomId,
        ...changing,
        ambience: settings.ambience,
        variant: settings.variant,
        dilemma_language: settings.dilemmaLanguage,
        time_per_dilemma_seconds: settings.timePerDilemmaSeconds,
      })
      .onConflict((conflict) => conflict.column('id').doUpdateSet(changing))
      .execute();
  }

  /**
   * The dilemmas of a game, and the options it copied of each, never change once it exists; who
   * takes the gap of each is chosen when the game starts, and the time spent on each comes as the
   * group moves on from it.
   */
  async #saveDilemmas(
    db: Transaction<GameTables>,
    { id, dilemmas, peopleInTheGap, timesSpent }: GameSnapshot,
  ): Promise<void> {
    const people = new Map(peopleInTheGap.map(({ dilemmaId, playerId }) => [dilemmaId, playerId]));
    const spent = new Map(timesSpent.map(({ dilemmaId, ms }) => [dilemmaId, ms]));
    await db
      .insertInto('game_dilemmas')
      .values(
        dilemmas.map((dilemma, position) => ({
          game_id: id,
          position,
          dilemma_id: dilemma.dilemmaId,
          dilemma_version: dilemma.version,
          origin: dilemma.origin,
          chosen_by_player_id: dilemma.chosenBy,
          private: dilemma.private,
          has_gap: dilemma.hasGap,
          fixed_order: dilemma.fixedOrder,
          person_in_the_gap: people.get(dilemma.dilemmaId) ?? null,
          time_spent_ms: spent.get(dilemma.dilemmaId) ?? null,
        })),
      )
      .onConflict((conflict) =>
        conflict.columns(['game_id', 'position']).doUpdateSet((eb) => ({
          person_in_the_gap: eb.ref('excluded.person_in_the_gap'),
          time_spent_ms: eb.ref('excluded.time_spent_ms'),
        })),
      )
      .execute();
    await db
      .insertInto('game_dilemma_options')
      .values(
        dilemmas.flatMap(({ dilemmaId, optionIds }) =>
          optionIds.map((optionId, position) => ({
            game_id: id,
            dilemma_id: dilemmaId,
            option_id: optionId,
            position,
          })),
        ),
      )
      .onConflict((conflict) => conflict.doNothing())
      .execute();
  }

  /** Leaves exactly the players of the snapshot, writing those given. */
  async #savePlayers(
    db: Transaction<GameTables>,
    { id, players }: GameSnapshot,
    rows: readonly PlayerRow[],
  ): Promise<void> {
    const playerIds = players.map((player) => player.id);
    await db
      .deleteFrom('game_players')
      .where('game_id', '=', id)
      .$if(playerIds.length > 0, (query) => query.where('player_id', 'not in', playerIds))
      .execute();
    if (rows.length === 0) return;
    await db
      .insertInto('game_players')
      .values([...rows])
      .onConflict((conflict) =>
        conflict.columns(['game_id', 'player_id']).doUpdateSet((eb) => ({
          has_left: eb.ref('excluded.has_left'),
        })),
      )
      .execute();
  }

  async #upsertPlayerDilemmas(
    db: Transaction<GameTables>,
    rows: readonly PlayerDilemmaRow[],
  ): Promise<void> {
    if (rows.length === 0) return;
    await db
      .insertInto('game_player_dilemmas')
      .values([...rows])
      .onConflict((conflict) =>
        conflict.columns(['game_id', 'player_id', 'dilemma_id']).doUpdateSet((eb) => ({
          did_not_vote: eb.ref('excluded.did_not_vote'),
          reported: eb.ref('excluded.reported'),
          scored: eb.ref('excluded.scored'),
          points: eb.ref('excluded.points'),
          answered: eb.ref('excluded.answered'),
        })),
      )
      .execute();
  }

  /** The reactions of a game are few: they are written whole, in their order, whenever one changes. */
  async #saveReactions(db: Transaction<GameTables>, snapshot: GameSnapshot): Promise<void> {
    await db.deleteFrom('reactions').where('game_id', '=', snapshot.id).execute();
    const rows = reactionRowsOf(snapshot);
    if (rows.length > 0) await db.insertInto('reactions').values(rows).execute();
  }

  async #deleteAnswers(db: Transaction<GameTables>, rows: readonly AnswerRow[]): Promise<void> {
    if (rows.length === 0) return;
    await db
      .deleteFrom('answers')
      .where((eb) =>
        eb.or(
          rows.map(({ game_id, player_id, dilemma_id }) =>
            eb.and({ game_id, player_id, dilemma_id }),
          ),
        ),
      )
      .execute();
  }

  async #upsertAnswers(db: Transaction<GameTables>, rows: readonly AnswerRow[]): Promise<void> {
    if (rows.length === 0) return;
    await db
      .insertInto('answers')
      .values([...rows])
      .onConflict((conflict) =>
        conflict.columns(['game_id', 'player_id', 'dilemma_id']).doUpdateSet((eb) => ({
          dilemma_version: eb.ref('excluded.dilemma_version'),
          vote: eb.ref('excluded.vote'),
          vote_predictions: eb.ref('excluded.vote_predictions'),
          distribution_prediction: eb.ref('excluded.distribution_prediction'),
          ready: eb.ref('excluded.ready'),
          option_order: eb.ref('excluded.option_order'),
          response_time_ms: eb.ref('excluded.response_time_ms'),
          language: eb.ref('excluded.language'),
          game_consent_version: eb.ref('excluded.game_consent_version'),
          research_consent_version: eb.ref('excluded.research_consent_version'),
          commercial_licence_consent_version: eb.ref('excluded.commercial_licence_consent_version'),
          under_eighteen: eb.ref('excluded.under_eighteen'),
          objects_to_analytics: eb.ref('excluded.objects_to_analytics'),
        })),
      )
      .execute();
  }
}

/**
 * Locks the room of the game, in a statement of its own: one that also read the game would see it as
 * it was before waiting for the lock, without what the command that held it committed.
 */
async function lockRoomOf(transaction: Transaction<GameTables>, gameId: string): Promise<void> {
  await transaction
    .selectFrom('rooms')
    .select('rooms.id')
    .where('rooms.id', '=', (eb) =>
      eb.selectFrom('games').select('games.room_id').where('games.id', '=', gameId),
    )
    .forUpdate()
    .execute();
}

/** The game with its dilemmas, its players, the dilemmas of each and the answers, in one round trip. */
function readGame(db: Kysely<GameTables>, id: string) {
  return db
    .selectFrom('games')
    .selectAll('games')
    .select((eb) => [
      // The options of each dilemma are those of the version played, in their order.
      jsonArrayFrom(
        eb
          .selectFrom('game_dilemmas')
          .innerJoin('game_dilemma_options', (join) =>
            join
              .onRef('game_dilemma_options.game_id', '=', 'game_dilemmas.game_id')
              .onRef('game_dilemma_options.dilemma_id', '=', 'game_dilemmas.dilemma_id'),
          )
          .select([
            'game_dilemmas.dilemma_id as dilemmaId',
            'game_dilemmas.dilemma_version as version',
            'game_dilemmas.origin',
            'game_dilemmas.chosen_by_player_id as chosenBy',
            'game_dilemmas.private',
            'game_dilemmas.has_gap as hasGap',
            'game_dilemmas.fixed_order as fixedOrder',
            'game_dilemmas.person_in_the_gap as personInTheGap',
            'game_dilemmas.time_spent_ms as timeSpentMs',
            'game_dilemma_options.option_id as optionId',
          ])
          .whereRef('game_dilemmas.game_id', '=', 'games.id')
          .orderBy('game_dilemmas.position')
          .orderBy('game_dilemma_options.position'),
      ).as('options'),
      jsonArrayFrom(
        eb
          .selectFrom('game_players')
          .select([
            'game_players.player_id',
            'game_players.has_left',
            'game_players.joined_at_position',
          ])
          .whereRef('game_players.game_id', '=', 'games.id')
          .orderBy('game_players.position'),
      ).as('players'),
      jsonArrayFrom(
        eb
          .selectFrom('game_player_dilemmas')
          .innerJoin('game_dilemmas', (join) =>
            join
              .onRef('game_dilemmas.game_id', '=', 'game_player_dilemmas.game_id')
              .onRef('game_dilemmas.dilemma_id', '=', 'game_player_dilemmas.dilemma_id'),
          )
          .selectAll('game_player_dilemmas')
          .whereRef('game_player_dilemmas.game_id', '=', 'games.id')
          .orderBy('game_dilemmas.position'),
      ).as('playerDilemmas'),
      jsonArrayFrom(
        eb
          .selectFrom('reactions')
          .selectAll('reactions')
          .whereRef('reactions.game_id', '=', 'games.id')
          .orderBy('reactions.position'),
      ).as('reactions'),
      jsonArrayFrom(
        eb
          .selectFrom('answers')
          .innerJoin('game_dilemmas', (join) =>
            join
              .onRef('game_dilemmas.game_id', '=', 'answers.game_id')
              .onRef('game_dilemmas.dilemma_id', '=', 'answers.dilemma_id'),
          )
          .selectAll('answers')
          .whereRef('answers.game_id', '=', 'games.id')
          .orderBy('game_dilemmas.position'),
      ).as('answers'),
    ])
    .where('games.id', '=', id)
    .executeTakeFirst();
}

type GameRow = NonNullable<Awaited<ReturnType<typeof readGame>>>;

function snapshotOf(row: GameRow): GameSnapshot {
  const { dilemmas, peopleInTheGap, timesSpent } = dilemmasOf(row.options);
  return {
    id: row.id,
    roomId: row.room_id,
    version: row.version,
    settings: {
      ambience: row.ambience,
      variant: row.variant,
      dilemmaLanguage: row.dilemma_language,
      timePerDilemmaSeconds: row.time_per_dilemma_seconds,
    },
    round:
      row.round_position !== null &&
      row.round_phase !== null &&
      row.round_started_at !== null &&
      row.round_ends_at !== null
        ? {
            position: row.round_position,
            phase: row.round_phase,
            startedAt: row.round_started_at,
            endsAt: row.round_ends_at,
            revealedBy: row.round_revealed_by,
            revealedAt: row.round_revealed_at,
            movedOnBy: row.round_moved_on_by,
          }
        : null,
    stage: { kind: row.stage, movedOnBy: row.stage_moved_on_by, step: row.stage_step },
    readyToMoveOn: row.ready_to_move_on,
    dilemmas,
    peopleInTheGap,
    timesSpent,
    reactions: row.reactions.map((reaction) => ({
      dilemmaId: reaction.dilemma_id,
      playerId: reaction.player_id,
      aboutId: reaction.about_player_id,
      emoji: reaction.emoji,
      seal: {
        gameConsentVersion: reaction.game_consent_version,
        researchConsentVersion: reaction.research_consent_version,
        commercialLicenceConsentVersion: reaction.commercial_licence_consent_version,
        underEighteen: reaction.under_eighteen,
        objectsToAnalytics: reaction.objects_to_analytics,
      },
    })),
    players: row.players.map(({ player_id, has_left, joined_at_position }) => {
      const ofPlayer = row.playerDilemmas.filter((dilemma) => dilemma.player_id === player_id);
      return {
        id: player_id,
        left: has_left,
        joinedAtPosition: joined_at_position,
        optionOrders: ofPlayer.map(({ dilemma_id, option_order }) => ({
          dilemmaId: dilemma_id,
          optionOrder: option_order,
        })),
        answers: row.answers
          .filter((answer) => answer.player_id === player_id)
          .map((answer) => ({
            dilemmaId: answer.dilemma_id,
            vote: answer.vote,
            votePredictions: answer.vote_predictions,
            distributionPrediction: answer.distribution_prediction,
            ready: answer.ready,
            optionOrder: answer.option_order,
            responseTimeMs: answer.response_time_ms,
            language: answer.language,
            seal: {
              gameConsentVersion: answer.game_consent_version,
              researchConsentVersion: answer.research_consent_version,
              commercialLicenceConsentVersion: answer.commercial_licence_consent_version,
              underEighteen: answer.under_eighteen,
              objectsToAnalytics: answer.objects_to_analytics,
            },
          })),
        didNotVote: ofPlayer.flatMap(({ dilemma_id, did_not_vote }) =>
          did_not_vote ? [{ dilemmaId: dilemma_id, reason: did_not_vote }] : [],
        ),
        points: ofPlayer.flatMap(({ dilemma_id, scored, points }) =>
          scored ? [{ dilemmaId: dilemma_id, points }] : [],
        ),
        reports: ofPlayer.flatMap(({ dilemma_id, reported }) =>
          reported ? [{ dilemmaId: dilemma_id, offensive: reported === 'offensive' }] : [],
        ),
        answered: ofPlayer.flatMap(({ dilemma_id, answered }) => (answered ? [dilemma_id] : [])),
      };
    }),
  };
}

/** One row per option, in order, grouped into the dilemmas they belong to. */
function dilemmasOf(
  options: GameRow['options'],
): Pick<GameSnapshot, 'dilemmas' | 'peopleInTheGap' | 'timesSpent'> {
  const dilemmas = new Map<
    string,
    {
      version: number;
      origin: GameRow['options'][number]['origin'];
      chosenBy: string | null;
      private: boolean;
      hasGap: boolean;
      fixedOrder: boolean;
      personInTheGap: string | null;
      timeSpentMs: number | null;
      optionIds: string[];
    }
  >();
  for (const {
    dilemmaId,
    version,
    origin,
    chosenBy,
    private: isPrivate,
    hasGap,
    fixedOrder,
    personInTheGap,
    timeSpentMs,
    optionId,
  } of options) {
    const dilemma = dilemmas.get(dilemmaId) ?? {
      version,
      origin,
      chosenBy,
      private: isPrivate,
      hasGap,
      fixedOrder,
      personInTheGap,
      timeSpentMs,
      optionIds: [],
    };
    dilemma.optionIds.push(optionId);
    dilemmas.set(dilemmaId, dilemma);
  }
  return {
    dilemmas: [...dilemmas].map(
      ([
        dilemmaId,
        { version, origin, chosenBy, private: isPrivate, hasGap, fixedOrder, optionIds },
      ]) => ({
        dilemmaId,
        version,
        optionIds,
        hasGap,
        fixedOrder,
        origin,
        chosenBy,
        private: isPrivate,
      }),
    ),
    peopleInTheGap: [...dilemmas].flatMap(([dilemmaId, { personInTheGap }]) =>
      personInTheGap ? [{ dilemmaId, playerId: personInTheGap }] : [],
    ),
    timesSpent: [...dilemmas].flatMap(([dilemmaId, { timeSpentMs }]) =>
      timeSpentMs === null ? [] : [{ dilemmaId, ms: timeSpentMs }],
    ),
  };
}

/** The rows that are new or different since `before`, and those that are no longer there. */
function changesOf<Row>(
  before: readonly Row[],
  after: readonly Row[],
  key: (row: Row) => string,
): { readonly changed: readonly Row[]; readonly gone: readonly Row[] } {
  const previous = new Map(before.map((row) => [key(row), row]));
  const kept = new Set(after.map(key));
  return {
    changed: after.filter((row) => !isDeepStrictEqual(previous.get(key(row)), row)),
    gone: before.filter((row) => !kept.has(key(row))),
  };
}

function playerRowsOf({ id, players }: GameSnapshot): PlayerRow[] {
  return players.map((player, position) => ({
    game_id: id,
    player_id: player.id,
    position,
    has_left: player.left,
    joined_at_position: player.joinedAtPosition,
  }));
}

/** One row per player and dilemma, with how it ended for them. */
function playerDilemmaRowsOf({ id, players }: GameSnapshot): PlayerDilemmaRow[] {
  return players.flatMap((player) => {
    const didNotVote = new Map(
      player.didNotVote.map(({ dilemmaId, reason }) => [dilemmaId, reason]),
    );
    const points = new Map(player.points.map(({ dilemmaId, points }) => [dilemmaId, points]));
    const reports = new Map(
      player.reports.map(({ dilemmaId, offensive }) => [dilemmaId, offensive]),
    );
    const answered = new Set(player.answered);
    return player.optionOrders.map(({ dilemmaId, optionOrder }) => ({
      game_id: id,
      player_id: player.id,
      dilemma_id: dilemmaId,
      option_order: [...optionOrder],
      did_not_vote: didNotVote.get(dilemmaId) ?? null,
      reported: reportOf(reports.get(dilemmaId)),
      scored: points.has(dilemmaId),
      points: points.get(dilemmaId) ?? null,
      answered: answered.has(dilemmaId),
    }));
  });
}

/** The rows of the answers of a game, one per player and dilemma. */
function answerRowsOf({ id, dilemmas, players }: GameSnapshot): AnswerRow[] {
  const versions = new Map(dilemmas.map(({ dilemmaId, version }) => [dilemmaId, version]));
  return players.flatMap((player) =>
    player.answers.map((answer) => ({
      game_id: id,
      player_id: player.id,
      dilemma_id: answer.dilemmaId,
      dilemma_version: versions.get(answer.dilemmaId) ?? 0,
      vote: answer.vote,
      vote_predictions: JSON.stringify(answer.votePredictions),
      distribution_prediction:
        answer.distributionPrediction === null
          ? null
          : JSON.stringify(answer.distributionPrediction),
      ready: answer.ready,
      option_order: [...answer.optionOrder],
      response_time_ms: answer.responseTimeMs,
      language: answer.language,
      game_consent_version: answer.seal.gameConsentVersion,
      research_consent_version: answer.seal.researchConsentVersion,
      commercial_licence_consent_version: answer.seal.commercialLicenceConsentVersion,
      under_eighteen: answer.seal.underEighteen,
      objects_to_analytics: answer.seal.objectsToAnalytics,
    })),
  );
}

function reactionRowsOf({ id, reactions }: GameSnapshot): ReactionRow[] {
  return reactions.map((reaction, position) => ({
    game_id: id,
    position,
    dilemma_id: reaction.dilemmaId,
    player_id: reaction.playerId,
    about_player_id: reaction.aboutId,
    emoji: reaction.emoji,
    game_consent_version: reaction.seal.gameConsentVersion,
    research_consent_version: reaction.seal.researchConsentVersion,
    commercial_licence_consent_version: reaction.seal.commercialLicenceConsentVersion,
    under_eighteen: reaction.seal.underEighteen,
    objects_to_analytics: reaction.seal.objectsToAnalytics,
  }));
}

/** The key of an answer, or of a dilemma of a player, within its game. */
function answerKey({ player_id, dilemma_id }: { player_id: string; dilemma_id: string }): string {
  return JSON.stringify([player_id, dilemma_id]);
}

function playerKey({ player_id }: PlayerRow): string {
  return player_id;
}

function reportOf(offensive: boolean | undefined): 'offensive' | 'other' | null {
  if (offensive === undefined) return null;
  return offensive ? 'offensive' : 'other';
}
