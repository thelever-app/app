import { MemberClaimedError } from '@thelever-app/game';
import { contractSentGame, describeSentGameRepositoryContract } from '@thelever-app/game/contracts';
import { describe, expect, it } from 'vitest';
import type { Database } from '../../schema.ts';
import { emptyTables, useTestDatabase } from '../../test/support/test-database.ts';
import { inTransaction } from '../../transaction.ts';
import { PostgresDilemmaPlays } from '../postgres-dilemma-plays.ts';
import { PostgresSentGameRepository } from '../postgres-sent-game-repository.ts';

const database = useTestDatabase<Database>();

describeSentGameRepositoryContract('PostgresSentGameRepository', async () => {
  await emptyTables(database.db());
  return {
    sentGames: new PostgresSentGameRepository(database.db()),
    plays: new PostgresDilemmaPlays(database.db()),
  };
});

describe('PostgresSentGameRepository', () => {
  it('should let only one of two devices that claim the same nickname at once get it', async () => {
    // Arrange
    await emptyTables(database.db());
    const games = new PostgresSentGameRepository(database.db());
    const game = contractSentGame();
    await games.save(game);
    const luis = game.members.find(({ nickname }) => nickname === 'Luis')!.id;
    let firstRead!: () => void;
    const read = new Promise<void>((resolve) => (firstRead = resolve));
    const claim = (identity: string, hold: boolean) =>
      inTransaction(database.db(), async () => {
        const found = (await games.findById(game.id))!;
        if (hold) {
          firstRead();
          // The other device reads while this one still holds the game.
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
        found.claim(luis, identity, false);
        await games.save(found);
      });

    // Act
    const [first, second] = await Promise.allSettled([
      claim('TestFirstDeviceIdentity', true),
      read.then(() => claim('TestSecondDeviceIdentity', false)),
    ]);

    // Assert
    expect(first.status).toBe('fulfilled');
    expect(second.status === 'rejected' && second.reason).toBeInstanceOf(MemberClaimedError);
    expect((await games.findById(game.id))!.memberOf('TestFirstDeviceIdentity')?.id).toBe(luis);
  });
});
