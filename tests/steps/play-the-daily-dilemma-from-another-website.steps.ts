import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { WidgetSize } from '../support/driver.ts';
import type { GameWorld } from '../support/world.ts';
import { timeZoneOf } from './play-the-daily-dilemma.steps.ts';

/** The visitors of the scenario of the time zones, by their city. */
const IN_MADRID = 'Visitor in Madrid';
const IN_MEXICO_CITY = 'Visitor in Mexico City';

/** The option the visitor chooses in the widget: the second, so it is not the first by chance. */
const CHOSEN = 1;

const SIZES: readonly WidgetSize[] = ['300 x 250', '728 x 90'];

function sizeNamed(size: string): WidgetSize {
  const named = SIZES.find((each) => each === size);
  assert.ok(named, `the scenario names the slot "${size}"`);
  return named;
}

Given("today's classic dilemma comes from the general catalog", async function (this: GameWorld) {
  await this.driver.scheduleTheDailyDilemmas();
});

When('a visitor sees the widget on another website', async function (this: GameWorld) {
  await this.driver.seeTheWidget();
});

When('a visitor sees the widget', async function (this: GameWorld) {
  await this.driver.seeTheWidget();
});

Then("the visitor sees today's classic dilemma and its options", async function (this: GameWorld) {
  const widget = await this.driver.widgetSeenBy();
  assert.equal(widget.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
  assert.equal(widget.options, 2);
});

Then('does not see how the world voted', async function (this: GameWorld) {
  assert.equal((await this.driver.widgetSeenBy()).showsTheWorld, false);
});

Given('today also has a spicy dilemma', async function (this: GameWorld) {
  // The schedule of the background has a spicy dilemma every day, other than the classic one.
  assert.notEqual(
    await this.driver.dailyDilemmaOfToday('spicy'),
    await this.driver.dailyDilemmaOfToday('classic'),
  );
});

Then("the visitor sees only today's classic dilemma", async function (this: GameWorld) {
  const widget = await this.driver.widgetSeenBy();
  assert.equal(widget.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
});

Given('a visitor in Madrid and a visitor in Mexico City', async function (this: GameWorld) {
  await this.driver.deviceTimeZone(IN_MADRID, timeZoneOf('Madrid'));
  await this.driver.deviceTimeZone(IN_MEXICO_CITY, timeZoneOf('Mexico City'));
  await this.driver.seeTheWidget({}, IN_MADRID);
  await this.driver.seeTheWidget({}, IN_MEXICO_CITY);
  this.dailyDilemmaBefore = (await this.driver.widgetSeenBy(IN_MADRID)).dilemmaId ?? undefined;
  assert.ok(this.dailyDilemmaBefore, 'the widget showed no dilemma in Madrid');
  assert.equal((await this.driver.widgetSeenBy(IN_MEXICO_CITY)).dilemmaId, this.dailyDilemmaBefore);
});

Then('the visitor in Madrid sees the next dilemma in the widget', async function (this: GameWorld) {
  await this.driver.seeTheWidget({}, IN_MADRID);
  const { dilemmaId } = await this.driver.widgetSeenBy(IN_MADRID);
  assert.ok(dilemmaId);
  assert.notEqual(dilemmaId, this.dailyDilemmaBefore);
});

Then("the visitor in Mexico City still sees today's dilemma", async function (this: GameWorld) {
  await this.driver.seeTheWidget({}, IN_MEXICO_CITY);
  assert.equal((await this.driver.widgetSeenBy(IN_MEXICO_CITY)).dilemmaId, this.dailyDilemmaBefore);
});

Given('the visitor already completed the first access', async function (this: GameWorld) {
  await this.driver.visitorWithTheFirstAccessDone();
});

When('the visitor chooses an option in the widget', async function (this: GameWorld) {
  await this.driver.seeTheWidget();
  await this.driver.chooseInTheWidget(CHOSEN);
});

Then(
  "the app opens today's classic dilemma with that option chosen, ready to predict and vote",
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.dailyVoteOpenedFromTheWidget(), {
      dilemmaId: await this.driver.dailyDilemmaOfToday('classic'),
      chosen: CHOSEN,
      readyToPredict: true,
    });
  },
);

Then("then sees today's classic dilemma with that option chosen", async function (this: GameWorld) {
  const vote = await this.driver.dailyVoteOpenedFromTheWidget();
  assert.equal(vote?.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
  assert.equal(vote.chosen, CHOSEN);
});

When('a website embeds the widget in English', async function (this: GameWorld) {
  await this.driver.seeTheWidget({ language: 'en' });
});

Then("the visitor sees today's classic dilemma in English", async function (this: GameWorld) {
  const widget = await this.driver.widgetSeenBy();
  assert.equal(widget.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
  assert.equal(widget.language, 'en');
});

When(
  'a visitor of {string} chooses an option in the widget',
  async function (this: GameWorld, source: string) {
    await this.driver.seeTheWidget({ source });
    await this.driver.chooseInTheWidget(CHOSEN);
  },
);

Then(
  'the app is opened with {string} as the source of the campaign',
  async function (this: GameWorld, source: string) {
    assert.equal(await this.driver.campaignSourceOfTheApp(), source);
  },
);

Given('no classic dilemma is scheduled for today', async function (this: GameWorld) {
  await this.driver.noClassicDilemmaToday();
});

Then('the visitor sees that there is no daily dilemma today', async function (this: GameWorld) {
  const widget = await this.driver.widgetSeenBy();
  assert.equal(widget.dilemmaId, null);
  assert.equal(widget.options, 0);
});

Then('can open TheLever', async function (this: GameWorld) {
  assert.equal((await this.driver.widgetSeenBy()).opensTheApp, true);
});

Then("nothing is stored on the visitor's device", async function (this: GameWorld) {
  assert.equal(await this.driver.storedOnTheDeviceOf(), false);
});

When('a website embeds the widget in a {} slot', async function (this: GameWorld, size: string) {
  await this.driver.seeTheWidget({ size: sizeNamed(size) });
});

Then(
  'the widget shows its {} layout without cutting the dilemma',
  async function (this: GameWorld, size: string) {
    assert.deepEqual(await this.driver.widgetLayoutSeenBy(), {
      layout: sizeNamed(size),
      cutsTheDilemma: false,
    });
  },
);
