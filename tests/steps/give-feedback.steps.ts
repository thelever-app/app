import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { FeedbackView } from '../support/driver.ts';
import type { GameWorld } from '../support/world.ts';
import { castThePendingVote } from './daily-reminder.steps.ts';

/** Test data: the longest comment the feedback keeps is 500 characters. */
const LONGEST_COMMENT = 500;

/** The improvements of a step, as the glossary names them, separated by commas. */
function improvementsIn(list: string): readonly string[] {
  return list.split(',').map((improvement) => improvement.trim());
}

async function theTeamHas(world: GameWorld, kept: FeedbackView): Promise<void> {
  assert.deepEqual(await world.driver.feedbackKeptOf(world.player), [kept]);
}

// The feedback request

Given(
  'the player has never finished a game nor voted a daily dilemma on the device',
  function (this: GameWorld) {
    // The device of the background has done nothing else.
  },
);

Given('the player has finished a game on the device', async function (this: GameWorld) {
  // Nothing else asks the player for anything at the end of the games of the scenario.
  await this.driver.chanceInvitesToDonate(this.player, false);
  await this.driver.finishAGame(this.player);
});

When('the player finishes a game', async function (this: GameWorld) {
  await this.driver.finishAGame(this.player);
});

Then('the player is asked for feedback', async function (this: GameWorld) {
  await castThePendingVote(this);
  assert.equal(await this.driver.askedForFeedback(this.player), true);
});

Then('the player is not asked for feedback', async function (this: GameWorld) {
  await castThePendingVote(this);
  assert.equal(await this.driver.askedForFeedback(this.player), false);
});

Given('the player was asked for feedback and chose not now', async function (this: GameWorld) {
  await this.driver.askForFeedbackAtTheEndOfAGame(this.player);
  await this.driver.feedbackNotNow(this.player);
});

When('the player is asked for feedback at the end of a game', async function (this: GameWorld) {
  await this.driver.askForFeedbackAtTheEndOfAGame(this.player);
});

Then(
  'the product analytics counts that the player was asked for feedback at the end of a game',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.feedbackOffersCountedOf(this.player), ['game-end']);
  },
);

Then(
  'the product analytics does not count that the player was asked for feedback',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.feedbackOffersCountedOf(this.player), []);
    // Nothing else of the player either: the objection deleted what was counted before.
    assert.equal(await this.driver.analyticsEventsOf(this.player), 0);
  },
);

// Giving feedback

When(
  'the player gives the rating {int}, would improve {string} and comments {string}',
  async function (this: GameWorld, rating: number, improvements: string, comment: string) {
    await this.driver.giveFeedbackWhenAsked(this.player, {
      rating,
      improvements: improvementsIn(improvements),
      comment,
    });
    this.feedbackComment = comment;
  },
);

Then(
  'the team has the feedback of the player with the rating {int}, the improvements {string} and that comment, given at the end of a game',
  async function (this: GameWorld, rating: number, improvements: string) {
    await theTeamHas(this, {
      rating,
      improvements: improvementsIn(improvements),
      comment: this.feedbackComment ?? null,
      moment: 'game-end',
    });
  },
);

When(
  'the player gives the rating {int} from Settings',
  async function (this: GameWorld, rating: number) {
    await this.driver.giveFeedbackFromSettings(this.player, {
      rating,
      improvements: [],
      comment: null,
    });
  },
);

Then(
  'the team has the feedback of the player with the rating {int}, no improvements and no comment, given in Settings',
  async function (this: GameWorld, rating: number) {
    await theTeamHas(this, { rating, improvements: [], comment: null, moment: 'settings' });
  },
);

When('the player sends feedback without a rating', async function (this: GameWorld) {
  await this.driver.sendFeedback(this.player, { rating: null, improvements: [], comment: null });
});

When(
  'the player sends feedback with the improvement {string}',
  async function (this: GameWorld, improvement: string) {
    await this.driver.sendFeedback(this.player, {
      rating: 4,
      improvements: [improvement],
      comment: null,
    });
  },
);

When(
  'the player sends feedback with a comment of {int} characters',
  async function (this: GameWorld, characters: number) {
    assert.ok(characters > LONGEST_COMMENT);
    await this.driver.sendFeedback(this.player, {
      rating: 4,
      improvements: [],
      comment: 'a'.repeat(characters),
    });
  },
);

Then('the team has no feedback of the player', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.feedbackKeptOf(this.player), []);
});

Given(
  'the player gave the rating {int}, would improve {string} and commented {string}',
  async function (this: GameWorld, rating: number, improvements: string, comment: string) {
    await this.driver.giveFeedbackFromSettings(this.player, {
      rating,
      improvements: improvementsIn(improvements),
      comment,
    });
  },
);

Then(
  'the copy has the feedback with the rating {int}, the improvements {string} and the comment {string}',
  function (this: GameWorld, rating: number, improvements: string, comment: string) {
    const feedback = this.personalData?.['feedback'] as readonly FeedbackView[] | undefined;
    assert.deepEqual(
      feedback?.map((given) => ({
        rating: given.rating,
        improvements: given.improvements,
        comment: given.comment,
      })),
      [{ rating, improvements: improvementsIn(improvements), comment }],
    );
  },
);
