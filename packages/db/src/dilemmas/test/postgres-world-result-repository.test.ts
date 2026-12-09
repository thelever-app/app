import { Dilemma, type IdGenerator } from '@thelever-app/dilemmas';
import { describeWorldResultRepositoryContract } from '@thelever-app/dilemmas/contracts';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { inTransaction } from '../../transaction.ts';
import { PostgresDilemmaRepository } from '../postgres-dilemma-repository.ts';
import { PostgresWorldResultRepository } from '../postgres-world-result-repository.ts';

const database = useTestDatabase<Database>();

const FIRST = { dilemmaId: 'TestDilemmaId', version: 1, position: 0 };

/** Hands out those ids, one after the other. */
function idsOf(...ids: string[]): IdGenerator {
  return { generate: () => ids.shift() ?? 'TestUnexpectedId' };
}

/** The dilemma TestDilemmaId, at a version 1 and a version 2, and TestOtherDilemmaId, two options each, as the contract needs. */
async function saveTheDilemmaOfTheContract(): Promise<void> {
  const dilemma = Dilemma.create(
    {
      text: 'TestText',
      language: 'es',
      options: ['TestOptionA', 'TestOptionB'],
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    idsOf('TestDilemmaId', 'TestOptionA', 'TestOptionB', 'TestPublicId'),
  );
  const repository = new PostgresDilemmaRepository(database.db());
  await repository.save(dilemma);
  dilemma.revise(
    {
      text: 'TestRevisedText',
      options: dilemma.options.map(({ id, text }) => ({ id, text })),
      category: 'honesty',
      tags: [],
      minimumAge: 16,
      type: 'standard',
      compromising: false,
      scale: 'everyday',
      fixedOrder: false,
    },
    idsOf(),
  );
  await repository.save(dilemma);
  await repository.save(
    Dilemma.create(
      {
        text: 'TestOtherText',
        language: 'es',
        options: ['TestOptionA', 'TestOptionB'],
        category: 'honesty',
        tags: [],
        minimumAge: 16,
        type: 'standard',
        compromising: false,
        scale: 'everyday',
        fixedOrder: false,
      },
      idsOf('TestOtherDilemmaId', 'TestOtherOptionA', 'TestOtherOptionB', 'TestOtherPublicId'),
    ),
  );
}

describeWorldResultRepositoryContract('PostgresWorldResultRepository', async () => {
  await emptyTables(database.db());
  await saveTheDilemmaOfTheContract();
  return new PostgresWorldResultRepository(database.db());
});

describe('the tables of the world result', () => {
  it('should keep in a receipt only who voted which version, never the option or the time', async () => {
    // Act
    const { rows } = await sql<{ column_name: string }>`
      select column_name from information_schema.columns
      where table_schema = 'public' and table_name = 'world_vote_receipts'
      order by ordinal_position
    `.execute(database.db());

    // Assert
    expect(rows.map(({ column_name }) => column_name)).toEqual([
      'identity',
      'dilemma_id',
      'version',
    ]);
  });
});

describe('publish, from two votes at the same time', () => {
  /**
   * Two votes cast at the same time, each in its own transaction, as two players do: both count
   * before either publishes, then each publishes the version with that many new answers.
   */
  async function twoVotesAtOnce(counted: number): Promise<PostgresWorldResultRepository> {
    await emptyTables(database.db());
    await saveTheDilemmaOfTheContract();
    const repository = new PostgresWorldResultRepository(database.db());
    for (let voter = 0; voter < counted; voter++) {
      await repository.countVote(`TestIdentity${voter}`, FIRST);
    }
    let bothCounted: () => void = () => {};
    const counting = new Promise<void>((resolve) => {
      let left = 2;
      bothCounted = () => {
        left -= 1;
        if (left === 0) resolve();
      };
    });
    const vote = (identity: string, position: number) =>
      inTransaction(database.db(), async () => {
        await repository.countVote(identity, { ...FIRST, position });
        bothCounted();
        await counting;
        await repository.publish(5, [{ dilemmaId: 'TestDilemmaId', version: 1 }]);
      });
    await Promise.all([vote('TestVoterA', 0), vote('TestVoterB', 1)]);
    return repository;
  }

  it('should publish the answers once when both reach the minimum', async () => {
    // Act
    const repository = await twoVotesAtOnce(4);

    // Assert
    const published = await repository.publishedCountsOf('TestDilemmaId', 1);
    expect([...published.values()].reduce((total, count) => total + count, 0)).toBe(5);
    expect(await repository.answersOf('TestDilemmaId', 1)).toBe(6);
  });

  it('should publish when the second of them reaches the minimum', async () => {
    // Act
    const repository = await twoVotesAtOnce(3);

    // Assert
    const published = await repository.publishedCountsOf('TestDilemmaId', 1);
    expect([...published.values()].reduce((total, count) => total + count, 0)).toBe(5);
  });
});
