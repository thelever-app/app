import { Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { GameWorld } from '../support/world.ts';

// Shared by the daily dilemma and the catalog: what «Compartir el dilema» gives the player to send.

Then(
  'the player has a message with the question of the dilemma and the link of the dilemma',
  async function (this: GameWorld) {
    assert.ok(this.sharedMessage, 'The player shared no dilemma');
    const linked = await this.driver.dilemmaOfTheLink(this.sharedMessage.link);
    assert.equal(linked?.dilemmaId, this.dilemmaId);
    assert.equal(this.sharedMessage.text, linked.text);
    // The link says a player shared it, which the first visit of whoever opens it is recorded with.
    assert.equal(new URL(this.sharedMessage.link).searchParams.get('ref'), 'dilemma');
  },
);

Then('the player is not offered to share the dilemma', async function (this: GameWorld) {
  assert.equal(await this.driver.offeredToShareTheDilemma(this.player), false);
});
