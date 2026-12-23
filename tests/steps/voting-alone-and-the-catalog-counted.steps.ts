import { Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { GameWorld } from '../support/world.ts';
import { castThePendingVote } from './daily-reminder.steps.ts';

/** What the product analytics may keep of a vote alone: that it was given and, the daily one, its ambience. */
const KEPT_OF_A_VOTE_ALONE = ['ambience', 'kind'];

Then(
  'the product analytics counts that the player voted the classic daily dilemma alone',
  async function (this: GameWorld) {
    await castThePendingVote(this);
    const [counted, ...more] = await this.driver.factsCountedOf(this.player, ['daily-voted-alone']);
    assert.equal(counted?.ambience, 'classic');
    assert.deepEqual(more, []);
  },
);

Then(
  'the product analytics counts that the player voted alone in the catalog',
  async function (this: GameWorld) {
    const counted = await this.driver.factsCountedOf(this.player, ['catalog-voted-alone']);
    assert.equal(counted.length, 1);
  },
);

Then('it says neither what the player voted nor which dilemma', async function (this: GameWorld) {
  const counted = await this.driver.factsCountedOf(this.player, [
    'daily-voted-alone',
    'catalog-voted-alone',
  ]);
  assert.ok(counted.length > 0, 'No vote alone was counted');
  for (const fact of counted) {
    assert.deepEqual(
      Object.keys(fact).filter((key) => !KEPT_OF_A_VOTE_ALONE.includes(key)),
      [],
    );
  }
});

Then('the product analytics counts no vote alone of the player', async function (this: GameWorld) {
  await castThePendingVote(this);
  assert.deepEqual(await this.driver.factsCountedOf(this.player, ['daily-voted-alone']), []);
});

When(
  'the player opens a dilemma of the catalog and goes back to the list',
  async function (this: GameWorld) {
    await this.driver.comeBackToTheCatalogFromADilemma(this.player);
  },
);

Then(
  'the product analytics counts that the player opened the catalog once',
  async function (this: GameWorld) {
    const counted = await this.driver.factsCountedOf(this.player, ['catalog-opened']);
    assert.equal(counted.length, 1);
  },
);

Then(
  'the product analytics counts nothing about the catalog for the player',
  async function (this: GameWorld) {
    assert.deepEqual(
      await this.driver.factsCountedOf(this.player, ['catalog-opened', 'catalog-voted-alone']),
      [],
    );
  },
);

Then(
  'the first visit is recorded as coming from the invitation to a room',
  async function (this: GameWorld) {
    const [visit] = await this.driver.factsCountedOf(this.player, ['first-visit']);
    assert.equal((visit?.origin as { ref?: string } | undefined)?.ref, 'room');
  },
);
