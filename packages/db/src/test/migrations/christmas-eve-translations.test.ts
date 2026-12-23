import { randomUUID } from 'node:crypto';
import { Dilemma, type IdGenerator } from '@thelever-app/dilemmas';
import { type Kysely, sql } from 'kysely';
import { afterEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../connection.ts';
import { ConsoleLogger } from '../../console-logger.ts';
import { PostgresDilemmaRepository } from '../../dilemmas/postgres-dilemma-repository.ts';
import { migrateTo } from '../../migrator.ts';
import type { Database } from '../../schema.ts';
import { onServer, urlOf } from '../support/test-database.ts';

const BEFORE = '0067-dilemma-likes-and-answers';
const THIS = '0068-christmas-eve-translations';
const WRONG = {
  de: 'Es ist Heiligabend und deine Mutter kocht seit dem Morgen für zwölf. Dein Bruder ist schon in der Tardebuena unterwegs und hat dich um ein Bier gebeten. Was machst du?',
  ca: "És Nit de Nadal i la teva mare porta tot el matí cuinant per a dotze. El teu germà ja està de tarda de Nadal i t'ha demanat una canya. Què fas?",
};
const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** An empty database of its own, migrated up to `migration`. */
async function databaseAt(migration: string): Promise<Kysely<Database>> {
  const name = `thelever_test_${randomUUID().replaceAll('-', '')}`;
  await onServer((quote) => `CREATE DATABASE ${quote(name)}`);
  const { db, close } = await openDatabase<Database>(
    { kind: 'url', url: urlOf(name) },
    { maxConnections: 2, logger: new ConsoleLogger() },
  );
  cleanups.push(async () => {
    await close();
    await onServer((quote) => `DROP DATABASE IF EXISTS ${quote(name)} WITH (FORCE)`);
  });
  await migrateTo(db, migration);
  return db;
}

function idsOf(id: string): IdGenerator {
  const ids = [id, `${id}-option-1`, `${id}-option-2`, `Public-${id}`];
  return { generate: () => ids.shift()! };
}

/** The dilemma of Christmas Eve, translated with those texts, each with its arguments. */
async function translatedAs(db: Kysely<Database>, texts: Readonly<Record<string, string>>) {
  // The repository of today writes and reads what came of publishing a dilemma, which a later
  // migration adds: this one neither reads nor changes it.
  await sql`alter table dilemmas add column publication text, add column last_number integer`.execute(
    db,
  );
  await sql`alter table dilemma_versions add column has_been_public boolean`.execute(db);
  const repository = new PostgresDilemmaRepository(db);
  const original = Dilemma.create(
    {
      text: 'Es Nochebuena. ¿Qué haces?',
      language: 'es',
      name: 'La tardebuena',
      options: ['Me voy de tardebuena', 'Me quedo a ayudarla'],
      category: 'loyalty',
      tags: ['familia'],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    idsOf('dlm-1774'),
  );
  await repository.save(original);
  for (const [language, text] of Object.entries(texts)) {
    const translation = Dilemma.translate(
      original,
      { language, name: 'name', text, options: ['go', 'stay'], tags: ['family'] },
      idsOf(`dlm-1774-${language}`),
    );
    translation.argue({
      context: 'context',
      options: translation.options.map(({ id }) => ({
        optionId: id,
        for: `for ${id}`,
        against: `against ${id}`,
      })),
    });
    await repository.save(translation);
  }
  return repository;
}

describe('the migration that puts right the dilemma of Christmas Eve in German and Catalan', () => {
  it.each([
    ['de', 'Heiligabend in der Kneipe', ['Ich gehe in die Kneipe', 'Ich bleibe und helfe ihr']],
    ['ca', 'La tarda de la vigília', ["Me'n vaig al bar", 'Em quedo a ajudar-la']],
  ])(
    'should give the one in %s a new version, with the rest as it was',
    async (language, name, options) => {
      // Arrange
      const db = await databaseAt(BEFORE);
      const repository = await translatedAs(db, WRONG);
      const id = `dlm-1774-${language}`;
      const before = (await repository.findById(id))!.toSnapshot();

      // Act
      await migrateTo(db, THIS);

      // Assert
      const after = (await repository.findById(id))!.toSnapshot();
      expect(after).toEqual({
        ...before,
        name,
        version: {
          ...before.version,
          number: 2,
          translation: 'reviewed',
          text: expect.not.stringMatching(/Tardebuena|tarda de Nadal/) as string,
          options: before.version.options.map((option, index) => ({
            ...option,
            text: options[index],
          })),
          arguments: {
            ...before.version.arguments,
            context: expect.not.stringMatching(/Tardebuena|tarda de Nadal/) as string,
          },
        },
      });
      expect(after.version.text).not.toBe(before.version.text);
      // The daily dilemma finds it by the version of the original it translates.
      const played = await repository.findTranslation(
        { dilemmaId: 'dlm-1774', version: 1 },
        language,
      );
      expect(played?.toSnapshot()).toEqual(after);
      expect((await repository.findVersion(id, 1))?.toSnapshot().version.text).toBe(
        before.version.text,
      );
    },
  );

  it('should leave the other translations, and one with another text, as they were', async () => {
    // Arrange
    const db = await databaseAt(BEFORE);
    const repository = await translatedAs(db, { en: 'Christmas Eve', de: 'Heiligabend' });
    const ids = ['dlm-1774', 'dlm-1774-en', 'dlm-1774-de'];
    const snapshots = async () =>
      Promise.all(ids.map(async (id) => (await repository.findById(id))?.toSnapshot()));
    const before = await snapshots();

    // Act
    await migrateTo(db, THIS);

    // Assert
    expect(await snapshots()).toEqual(before);
  });
});
