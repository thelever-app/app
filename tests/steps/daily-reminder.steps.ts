import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { GameWorld } from '../support/world.ts';
import { timeZoneOf } from './play-the-daily-dilemma.steps.ts';

/** The hour the notices of the daily reminder go out, on the clock of each device. */
const NOTICE_HOUR = 19;

/** The vote of «the player votes today's dilemma», when no step said what they predict. */
export async function castThePendingVote(world: GameWorld): Promise<void> {
  if (!world.dailyVotePending) return;
  world.dailyVotePending = false;
  await world.driver.voteTheDailyDilemma(world.player, { worldPrediction: [50, 50] });
}

/** The device of `user` in that city, with the daily reminder on. */
async function withTheReminderOn(world: GameWorld, user: string, city: string): Promise<void> {
  world.noticesBefore.set(user, 0);
  if (user !== world.player) await world.driver.finishFirstAccess(user);
  await world.driver.deviceTimeZone(user, timeZoneOf(city));
  await world.driver.switchTheDailyReminderInSettings(user, true);
}

/** The clock strikes the hour of the notices in that city, and the hourly job runs. */
async function itIsTheHourOfTheNoticesIn(world: GameWorld, city: string): Promise<void> {
  for (const user of world.noticesBefore.keys()) {
    world.noticesBefore.set(user, (await world.driver.noticesOf(user)).length);
  }
  await world.driver.untilTheHourIn(timeZoneOf(city), NOTICE_HOUR);
  await world.driver.sweep();
}

/** The notices `user` got since the clock last struck the hour of the notices. */
async function newNoticesOf(world: GameWorld, user: string) {
  return (await world.driver.noticesOf(user)).slice(world.noticesBefore.get(user) ?? 0);
}

/** That many days, `user` gets the notice and does not open it. */
async function noticesNotOpened(world: GameWorld, notices: number, city = 'Madrid'): Promise<void> {
  for (let notice = 0; notice < notices; notice++) {
    await itIsTheHourOfTheNoticesIn(world, city);
    assert.equal((await newNoticesOf(world, world.player)).length, 1);
  }
}

async function getsANoticeOfTodaysDilemma(world: GameWorld, user: string): Promise<void> {
  const notices = await newNoticesOf(world, user);
  assert.equal(notices.length, 1);
  assert.equal(notices[0]?.dilemmaId, await world.driver.dailyDilemmaOfToday('classic'));
}

// The offer

Given('the player has never voted a daily dilemma', function (this: GameWorld) {
  // The device of the background has done nothing else.
});

Given('the player turned down the daily reminder', async function (this: GameWorld) {
  await this.driver.turnDownTheDailyReminder(this.player);
});

Then('the player is offered the daily reminder', async function (this: GameWorld) {
  await castThePendingVote(this);
  assert.equal(await this.driver.dailyReminderOfferedTo(this.player), true);
});

Then('{string} is offered the daily reminder', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.dailyReminderOfferedTo(member), true);
});

Then('the player is not offered the daily reminder', async function (this: GameWorld) {
  await castThePendingVote(this);
  assert.equal(await this.driver.dailyReminderOfferedTo(this.player), false);
});

When('accepts the daily reminder', async function (this: GameWorld) {
  await castThePendingVote(this);
  await this.driver.acceptTheDailyReminder(this.player);
  this.dailyReminderSwitched = true;
});

// The same words set the scene before the player touches the reminder and check it after.
Given('the player has the daily reminder on', async function (this: GameWorld) {
  if (this.dailyReminderSwitched) {
    assert.equal(await this.driver.dailyReminderOnFor(this.player), true);
  } else {
    await this.driver.switchTheDailyReminderInSettings(this.player, true);
  }
});

Then('the player does not have the daily reminder on', async function (this: GameWorld) {
  assert.equal(await this.driver.dailyReminderOnFor(this.player), false);
});

// The notices

Given(
  'the player has the daily reminder on in {word}',
  async function (this: GameWorld, city: string) {
    await withTheReminderOn(this, this.player, city);
  },
);

Given(
  'a player with the daily reminder on in Madrid and a player with the daily reminder on in Mexico City',
  async function (this: GameWorld) {
    await withTheReminderOn(this, 'In Madrid', 'Madrid');
    await withTheReminderOn(this, 'In Mexico City', 'Mexico City');
  },
);

Given('has not voted any daily dilemma today', function (this: GameWorld) {
  // Nothing the scenario did voted one.
});

Given("has voted today's dilemma", async function (this: GameWorld) {
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
});

Given(
  'is in the league {string} of {string}',
  async function (this: GameWorld, name: string, founder: string) {
    await this.driver.leagueOf({ name, founder, members: [this.player] });
  },
);

When('it is 19:00 in {word}', async function (this: GameWorld, city: string) {
  await itIsTheHourOfTheNoticesIn(this, city);
});

Then("the player gets a notice of today's dilemma", async function (this: GameWorld) {
  await getsANoticeOfTodaysDilemma(this, this.player);
});

Then('the player gets no notice', async function (this: GameWorld) {
  assert.deepEqual(await newNoticesOf(this, this.player), []);
});

Then("the player in Madrid gets a notice of today's dilemma", async function (this: GameWorld) {
  await getsANoticeOfTodaysDilemma(this, 'In Madrid');
});

Then('the player in Mexico City gets no notice', async function (this: GameWorld) {
  assert.deepEqual(await newNoticesOf(this, 'In Mexico City'), []);
});

Then(
  'the notice says that {string} is waiting for the player',
  async function (this: GameWorld, name: string) {
    const [notice] = await newNoticesOf(this, this.player);
    assert.equal(notice?.league, name);
  },
);

Given('did not open the last {int} notices', async function (this: GameWorld, notices: number) {
  await noticesNotOpened(this, notices);
});

Given('did not open {int} notices in a row', async function (this: GameWorld, notices: number) {
  await noticesNotOpened(this, notices);
});

When('the player opens the next notice', async function (this: GameWorld) {
  await noticesNotOpened(this, 1);
  await this.driver.openTheLastNotice(this.player);
});

When('does not open the {int} notices after it', async function (this: GameWorld, notices: number) {
  await noticesNotOpened(this, notices);
});

// The settings

When('the player turns off the daily reminder in Settings', async function (this: GameWorld) {
  await this.driver.switchTheDailyReminderInSettings(this.player, false);
  this.dailyReminderSwitched = true;
});

When('the player turns on the daily reminder in Settings', async function (this: GameWorld) {
  await this.driver.switchTheDailyReminderInSettings(this.player, true);
  this.dailyReminderSwitched = true;
});

When('the personal data of the player is erased', async function (this: GameWorld) {
  await this.driver.requestDataDeletion(this.player);
  await this.driver.runTheDeletionJob();
});

// What only the browser knows

Given(
  'the player uses an iPhone without the app on the home screen',
  async function (this: GameWorld) {
    await this.driver.deviceWithoutNotices(this.player, 'not-on-the-home-screen');
  },
);

Given('the browser of the player blocks the notices of TheLever', async function (this: GameWorld) {
  await this.driver.deviceWithoutNotices(this.player, 'blocked');
});

When('the player accepts the daily reminder', async function (this: GameWorld) {
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
  await this.driver.acceptTheDailyReminder(this.player);
});

Then('the player is told how to add the app to the home screen', async function (this: GameWorld) {
  assert.equal(await this.driver.dailyReminderRefusalSeenBy(this.player), 'not-on-the-home-screen');
});

Then('the player is told that the browser blocks the notices', async function (this: GameWorld) {
  assert.equal(await this.driver.dailyReminderRefusalSeenBy(this.player), 'blocked');
});
