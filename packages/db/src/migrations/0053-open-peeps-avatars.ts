import { type Kysely, sql } from 'kysely';

// The avatar is a face, a hair and a colour, each chosen apart: thirty faces, sixty hairs (twelve with a beard) and
// eight vivid colours. Every avatar kept so far gets the hair with the number of its face and the
// vivid colour that takes the place of its own; an empty face and colour (a ranking that lost its
// player) stay empty. A direct migration, with no expand and contract.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`set local lock_timeout = '5s'`.execute(db);
  await sql`
    alter table room_players
      add column avatar_hair text,
      drop constraint room_players_avatar_face,
      drop constraint room_players_avatar_color
  `.execute(db);
  await sql`
    update room_players
    set avatar_hair = ${hairOf(sql`avatar_face`)},
      avatar_color = ${vividOf(sql`avatar_color`)}
  `.execute(db);
  await sql`
    alter table room_players
      alter column avatar_hair set not null,
      add constraint room_players_avatar_color check (avatar_color in (${sql.join(
        VIVID.map((color) => sql.lit(color)),
      )})),
      add constraint room_players_avatar_face check (avatar_face ~ '^face-(0[1-9]|[12][0-9]|30)$'),
      add constraint room_players_avatar_hair check (avatar_hair ~ '^hair-(0[1-9]|[1-5][0-9]|60)$')
  `.execute(db);

  await sql`alter table room_expelled_identities add column avatar_hair text`.execute(db);
  await sql`
    update room_expelled_identities
    set avatar_hair = ${hairOf(sql`avatar_face`)},
      avatar_color = ${vividOf(sql`avatar_color`)}
  `.execute(db);

  await sql`
    alter table sent_game_members
      add column avatar_hair text,
      add column chosen_avatar_hair text
  `.execute(db);
  await sql`
    update sent_game_members
    set avatar_hair = ${hairOf(sql`avatar_face`)},
      avatar_color = ${vividOf(sql`avatar_color`)},
      chosen_avatar_hair = ${hairOf(sql`chosen_avatar_face`)},
      chosen_avatar_color = ${vividOf(sql`chosen_avatar_color`)}
  `.execute(db);
  await sql`
    alter table sent_game_members
      alter column avatar_hair set not null,
      drop constraint sent_game_members_chosen_avatar_check,
      add constraint sent_game_members_chosen_avatar_check check (
        (chosen_avatar_face is null) = (chosen_avatar_color is null)
        and (chosen_avatar_face is null) = (chosen_avatar_hair is null)
      )
  `.execute(db);

  for (const table of ['league_members', 'history_ranking'] as const) {
    await sql`alter table ${sql.table(table)} add column avatar_hair text`.execute(db);
    await sql`
      update ${sql.table(table)}
      set avatar_hair = ${hairOf(sql`avatar_face`)},
        avatar_color = ${vividOf(sql`avatar_color`)}
    `.execute(db);
    await sql`alter table ${sql.table(table)} alter column avatar_hair set not null`.execute(db);
  }
}

/** Each colour kept and the vivid one that takes its place, in the order of the colours. */
const VIVID_OF = {
  khaki: 'mustard',
  teal: 'turquoise',
  brown: 'cinnamon',
  slate: 'lilac',
  cyan: 'sky',
  rust: 'coral',
  olive: 'lime',
  stone: 'pink',
} as const;
const VIVID = Object.values(VIVID_OF);

/** The vivid colour for a colour kept; null and an empty colour stay as they are. */
function vividOf(color: ReturnType<typeof sql>) {
  return sql`case ${color} ${sql.join(
    Object.entries(VIVID_OF).map(
      ([kept, vivid]) => sql`when ${sql.lit(kept)} then ${sql.lit(vivid)}`,
    ),
    sql` `,
  )} else ${color} end`;
}

/** `hair-NN` for `face-NN`; null and an empty face stay as they are. */
function hairOf(face: ReturnType<typeof sql>) {
  return sql`regexp_replace(${face}, '^face-', 'hair-')`;
}
