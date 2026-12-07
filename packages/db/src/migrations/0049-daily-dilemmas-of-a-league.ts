import { type Kysely, sql } from 'kysely';

// A league no longer has an ambience: it plays the daily dilemmas chosen when it was founded, the
// classic one, the spicy one or both, and keeps a day of the league for each. Each league plays the
// one of its ambience until now, and each day of the league is the one of that ambience. A direct
// migration, with no expand and contract.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);

  await sql`alter table league_day_predictions drop constraint league_day_predictions_league_id_day_member_id_fkey`.execute(
    db,
  );
  for (const table of ['league_day_answers', 'league_day_points', 'league_day_reports']) {
    await sql`alter table ${sql.table(table)} drop constraint ${sql.ref(`${table}_league_id_day_fkey`)}`.execute(
      db,
    );
  }

  await sql`alter table league_days add column ambience text`.execute(db);
  await sql`
    update league_days set ambience = leagues.ambience from leagues where leagues.id = league_days.league_id
  `.execute(db);
  for (const table of [
    'league_day_answers',
    'league_day_predictions',
    'league_day_points',
    'league_day_reports',
  ]) {
    await sql`alter table ${sql.table(table)} add column ambience text`.execute(db);
    await sql`
      update ${sql.table(table)} as hanging set ambience = league_days.ambience
        from league_days
        where league_days.league_id = hanging.league_id and league_days.day = hanging.day
    `.execute(db);
  }
  for (const table of [
    'league_days',
    'league_day_answers',
    'league_day_predictions',
    'league_day_points',
    'league_day_reports',
  ]) {
    await sql`
      alter table ${sql.table(table)}
        alter column ambience set not null,
        add check (ambience in ('classic', 'spicy'))
    `.execute(db);
  }

  await sql`alter table league_days drop constraint league_days_pkey`.execute(db);
  await sql`alter table league_days add primary key (league_id, day, ambience)`.execute(db);
  await sql`alter table league_day_answers drop constraint league_day_answers_pkey`.execute(db);
  await sql`
    alter table league_day_answers
      add primary key (league_id, day, ambience, member_id),
      add foreign key (league_id, day, ambience)
        references league_days (league_id, day, ambience) on delete cascade
  `.execute(db);
  await sql`alter table league_day_predictions drop constraint league_day_predictions_pkey`.execute(
    db,
  );
  await sql`
    alter table league_day_predictions
      add primary key (league_id, day, ambience, member_id, player_id),
      add foreign key (league_id, day, ambience, member_id)
        references league_day_answers (league_id, day, ambience, member_id) on delete cascade
  `.execute(db);
  for (const table of ['league_day_points', 'league_day_reports']) {
    await sql`alter table ${sql.table(table)} drop constraint ${sql.ref(`${table}_pkey`)}`.execute(
      db,
    );
    await sql`
      alter table ${sql.table(table)}
        add primary key (league_id, day, ambience, member_id),
        add foreign key (league_id, day, ambience)
          references league_days (league_id, day, ambience) on delete cascade
    `.execute(db);
  }

  await sql`
    alter table leagues
      add column daily_dilemmas text[]
        check (
          cardinality(daily_dilemmas) between 1 and 2
          and daily_dilemmas <@ array['classic', 'spicy']::text[]
        )
  `.execute(db);
  await sql`update leagues set daily_dilemmas = array[ambience]`.execute(db);
  await sql`alter table leagues alter column daily_dilemmas set not null`.execute(db);
  await sql`alter table leagues drop column ambience`.execute(db);
}
