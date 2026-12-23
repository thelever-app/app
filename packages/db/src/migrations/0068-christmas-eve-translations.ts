import { type Kysely, sql } from 'kysely';

// The daily dilemma of Christmas Eve came out wrong in German and in Catalan: one kept a Spanish
// word nobody there knows and had the brother asking for a beer, the other sent everyone out on
// the afternoon of Christmas Day. Each gets a new version with its text put right, since the
// content of a version never changes, and with the rest of the one before: its classification, its
// tags, the ids of its options, the version of the original it translates and the arguments of
// each option. Only while its current version is the wrong one, so a database without it, or
// where the catalog translated it again, stays as it is.
const CORRECTIONS = [
  {
    id: 'dlm-1774-de',
    wrong:
      'Es ist Heiligabend und deine Mutter kocht seit dem Morgen für zwölf. Dein Bruder ist schon in der Tardebuena unterwegs und hat dich um ein Bier gebeten. Was machst du?',
    name: 'Heiligabend in der Kneipe',
    text: 'Es ist Heiligabend und deine Mutter kocht seit dem Morgen für zwölf. Dein Bruder ist schon mit Freunden in der Kneipe und hat dir ein Bier bestellt. Was machst du?',
    options: ['Ich gehe in die Kneipe', 'Ich bleibe und helfe ihr'],
    context:
      'Dieses Dilemma stellt einen Nachmittag, der sich im Jahr nur einmal wiederholt, gegen die Aufteilung der Hausarbeit. Der Nachmittag in der Kneipe bringt Leute zusammen, die sich sonst kaum sehen, und das Abendessen gehört auch allen, selbst wenn nur eine Person es zubereitet. Dass dein Bruder schon gegangen ist, macht es schwierig: Bleibst du, trägst du seinen Anteil mit, gehst du, trägt ihn deine Mutter.',
  },
  {
    id: 'dlm-1774-ca',
    wrong:
      "És Nit de Nadal i la teva mare porta tot el matí cuinant per a dotze. El teu germà ja està de tarda de Nadal i t'ha demanat una canya. Què fas?",
    name: 'La tarda de la vigília',
    text: "És la vigília de Nadal i la teva mare porta tot el matí cuinant per a dotze. El teu germà ja és al bar amb els amics i t'ha demanat una canya. Què fas?",
    options: ["Me'n vaig al bar", 'Em quedo a ajudar-la'],
    context:
      "Aquest dilema enfronta una estona que només es repeteix un cop a l'any amb el repartiment de la feina a casa. La tarda de la vigília al bar reuneix gent que gairebé no es veu la resta de l'any, i el sopar també és de tothom, encara que el prepari una sola persona. Que el teu germà ja se n'hagi anat ho complica, perquè si et quedes carregues tu amb la seva part, i si te'n vas la càrrega la porta la teva mare.",
  },
];

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const { id, wrong, name, text, options, context } of CORRECTIONS) {
    const { rows } = await sql<{ number: number }>`
      insert into dilemma_versions (dilemma_id, number, text, category, minimum_age, type,
        compromising, scale, fixed_order, has_gap, status, translation_of_version, translation)
      select dilemma_id, number + 1, ${text}, category, minimum_age, type, compromising, scale,
        fixed_order, has_gap, status, translation_of_version, 'reviewed'
      from dilemma_versions as current
      where dilemma_id = ${id} and text = ${wrong} and not exists (
        select 1 from dilemma_versions as later
        where later.dilemma_id = current.dilemma_id and later.number > current.number
      )
      returning number
    `.execute(db);
    const version = rows[0]?.number;
    if (version === undefined) continue;

    await sql`update dilemmas set name = ${name} where id = ${id}`.execute(db);
    await sql`
      insert into dilemma_version_options (dilemma_id, version, position, option_id, text)
      select dilemma_id, ${version}, position, option_id,
        (${sql.val(options)}::text[])[position + 1]
      from dilemma_version_options
      where dilemma_id = ${id} and version = ${version - 1}
    `.execute(db);
    await sql`
      insert into dilemma_version_tags (dilemma_id, version, position, tag)
      select dilemma_id, ${version}, position, tag
      from dilemma_version_tags
      where dilemma_id = ${id} and version = ${version - 1}
    `.execute(db);
    await sql`
      insert into dilemma_version_arguments (dilemma_id, version, context)
      select dilemma_id, ${version}, ${context}
      from dilemma_version_arguments
      where dilemma_id = ${id} and version = ${version - 1}
    `.execute(db);
    await sql`
      insert into dilemma_version_option_arguments (dilemma_id, version, option_id, argument_for,
        argument_against)
      select dilemma_id, ${version}, option_id, argument_for, argument_against
      from dilemma_version_option_arguments
      where dilemma_id = ${id} and version = ${version - 1}
    `.execute(db);
  }
}
