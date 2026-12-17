import { type Kysely, sql } from 'kysely';

// The origins of a round are random, specific and new, and any player puts the dilemma of a
// specific or a new round: every round with a dilemma keeps who put it, and whether it is a private
// dilemma. A round of the players becomes specific, and a specific round is as if its host had put
// its dilemma. The games record the new origins too. A direct migration, with no expand and
// contract, until real players arrive.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);

  await sql`
    alter table room_rounds
      drop constraint room_rounds_origin_check,
      drop constraint room_rounds_check3,
      drop constraint room_rounds_check4,
      add column private boolean
  `.execute(db);
  await sql`update room_rounds set origin = 'specific' where origin = 'players'`.execute(db);
  await sql`
    update room_rounds set chosen_by_player_id = rooms.host_player_id
    from rooms
    where rooms.id = room_rounds.room_id
      and room_rounds.dilemma_id is not null
      and room_rounds.chosen_by_player_id is null
  `.execute(db);
  await sql`update room_rounds set private = false where dilemma_id is not null`.execute(db);
  await sql`
    alter table room_rounds
      add constraint room_rounds_origin_check check (origin in ('random', 'specific', 'new')),
      add constraint room_rounds_chosen_with_dilemma
        check (dilemma_id is not null or chosen_by_player_id is null),
      add constraint room_rounds_private_with_dilemma
        check ((dilemma_id is null) = (private is null))
  `.execute(db);

  await sql`alter table game_dilemmas drop constraint game_dilemmas_origin`.execute(db);
  await sql`update game_dilemmas set origin = 'specific' where origin = 'players'`.execute(db);
  await sql`
    alter table game_dilemmas
      add column private boolean not null default false,
      add constraint game_dilemmas_origin check (origin in ('random', 'specific', 'new'))
  `.execute(db);
  await sql`alter table game_dilemmas alter column private drop default`.execute(db);
}
