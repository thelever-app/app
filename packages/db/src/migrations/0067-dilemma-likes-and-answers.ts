import { type Kysely, sql } from 'kysely';

// What Game publishes to Dilemmas inside the database: the likes and the answers of each dilemma,
// added up, never whose they are nor how anyone voted. The catalog is put in order by them there,
// instead of in the room server.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create view dilemma_likes_and_answers as
    select
      coalesce(likes.dilemma_id, plays.dilemma_id) as dilemma_id,
      coalesce(likes.game_likes, 0) as game_likes,
      coalesce(likes.catalog_likes, 0) as catalog_likes,
      coalesce(plays.answers, 0) as answers
    from (
      select
        dilemma_id,
        (count(*) filter (where given_in = 'game'))::integer as game_likes,
        (count(*) filter (where given_in = 'catalog'))::integer as catalog_likes
      from dilemma_likes
      group by dilemma_id
    ) as likes
    full join (
      select dilemma_id, sum(cardinality(positions))::integer as answers
      from dilemma_plays
      group by dilemma_id
    ) as plays on plays.dilemma_id = likes.dilemma_id
  `.execute(db);
}
