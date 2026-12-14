import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { GameWorld } from '../support/world.ts';

/** The time zones the scenarios name by their city. */
export const TIME_ZONES: Readonly<Record<string, string>> = {
  Madrid: 'Europe/Madrid',
  'Mexico City': 'America/Mexico_City',
};

export function timeZoneOf(city: string): string {
  const timeZone = TIME_ZONES[city];
  assert.ok(timeZone, `the scenario names "${city}"`);
  return timeZone;
}

Given("today's dilemma comes from the general catalog", async function (this: GameWorld) {
  await this.driver.scheduleTheDailyDilemmas();
});

When('the player reaches the home screen', async function (this: GameWorld) {
  await this.driver.openTheHome(this.player);
});

Then("the player sees today's dilemma", async function (this: GameWorld) {
  const daily = await this.driver.dailyDilemmasSeenBy(this.player);
  assert.equal(daily[0]?.ambience, 'classic');
  assert.equal(daily[0]?.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
});

Then(
  "the player sees today's classic dilemma and today's spicy dilemma",
  async function (this: GameWorld) {
    await this.driver.openTheHome(this.player);
    const daily = await this.driver.dailyDilemmasSeenBy(this.player);
    assert.deepEqual(
      daily.map(({ ambience, dilemmaId }) => ({ ambience, dilemmaId })),
      [
        { ambience: 'classic', dilemmaId: await this.driver.dailyDilemmaOfToday('classic') },
        { ambience: 'spicy', dilemmaId: await this.driver.dailyDilemmaOfToday('spicy') },
      ],
    );
  },
);

Then("the player sees today's classic dilemma", async function (this: GameWorld) {
  await this.driver.openTheHome(this.player);
  const daily = await this.driver.dailyDilemmasSeenBy(this.player);
  assert.equal(daily[0]?.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
});

Then("does not see today's spicy dilemma", async function (this: GameWorld) {
  const daily = await this.driver.dailyDilemmasSeenBy(this.player);
  assert.ok(daily.every(({ ambience }) => ambience !== 'spicy'));
});

// The same dilemma everywhere, each one from their own midnight

Given('two players with the app in Spanish and in English', async function (this: GameWorld) {
  await this.driver.finishFirstAccess('Lucía');
  await this.driver.finishFirstAccess('Lucy');
  await this.driver.deviceLanguage('Lucy', 'en');
});

When('both open the app on the same day', async function (this: GameWorld) {
  await this.driver.openTheHome('Lucía');
  await this.driver.openTheHome('Lucy');
});

Then('both get the same dilemma, each in their language', async function (this: GameWorld) {
  const [spanish] = await this.driver.dailyDilemmasSeenBy('Lucía');
  const [english] = await this.driver.dailyDilemmasSeenBy('Lucy');
  assert.ok(spanish && english);
  assert.equal(spanish.dilemmaId, english.dilemmaId);
  assert.equal(spanish.language, 'es');
  assert.equal(english.language, 'en');
});

Given('a player in Madrid and a player in Mexico City', async function (this: GameWorld) {
  await this.driver.finishFirstAccess('In Madrid');
  await this.driver.finishFirstAccess('In Mexico City');
  await this.driver.deviceTimeZone('In Mexico City', timeZoneOf('Mexico City'));
  await this.driver.openTheHome('In Madrid');
  await this.driver.openTheHome('In Mexico City');
  this.dailyDilemmaBefore = (await this.driver.dailyDilemmasSeenBy('In Madrid'))[0]?.dilemmaId;
});

When('it is midnight in {word}', async function (this: GameWorld, city: string) {
  await this.driver.untilMidnightIn(timeZoneOf(city));
});

Then('the player in Madrid gets the next dilemma', async function (this: GameWorld) {
  await this.driver.openTheHome('In Madrid');
  const [daily] = await this.driver.dailyDilemmasSeenBy('In Madrid');
  assert.ok(daily);
  assert.notEqual(daily.dilemmaId, this.dailyDilemmaBefore);
});

Then("the player in Mexico City still has today's dilemma", async function (this: GameWorld) {
  await this.driver.openTheHome('In Mexico City');
  const [daily] = await this.driver.dailyDilemmasSeenBy('In Mexico City');
  assert.equal(daily?.dilemmaId, this.dailyDilemmaBefore);
});

// Voting it

When("the player votes today's dilemma", function (this: GameWorld) {
  // The vote goes with the prediction of the next step, as the screen sends both.
  this.dailyVotePending = true;
});

When(
  'predicts that {int} % and {int} % of the world will vote each option',
  async function (this: GameWorld, first: number, second: number) {
    this.dailyVotePending = false;
    this.worldPrediction = [first, second];
    await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [first, second] });
  },
);

When('the player votes it', async function (this: GameWorld) {
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
});

Then('the player sees how the world voted', async function (this: GameWorld) {
  const result = await this.driver.dailyResultSeenBy(this.player);
  assert.equal(result?.shown, true);
  assert.ok(result.options.length >= 2);
  // What the job published, without the vote of the player, which alone publishes nothing more.
  if (this.worldAnswersPublishedByTheJob !== undefined) {
    assert.equal(result.answers, this.worldAnswersPublishedByTheJob);
  }
});

Then('how many voted the same as the player', async function (this: GameWorld) {
  const result = await this.driver.dailyResultSeenBy(this.player);
  assert.ok(result?.shown);
  assert.equal(typeof result.yourPercentage, 'number');
});

Then('how close the prediction was', async function (this: GameWorld) {
  const result = await this.driver.dailyResultSeenBy(this.player);
  assert.ok(result?.shown);
  assert.ok(this.worldPrediction, 'the scenario predicted nothing');
  // As in an anonymous room, 100 × (1 − ½ Σ |predicted − real|); the real shares are exact on the
  // server and rounded on screen, so a point either way.
  const off = result.options.reduce(
    (total, percentage, at) => total + Math.abs((this.worldPrediction?.[at] ?? 0) - percentage),
    0,
  );
  assert.ok(result.predictionPoints !== null, 'the result says no points of the prediction');
  assert.ok(Math.abs(result.predictionPoints - (100 - off / 2)) <= 1);
});

Given(
  "today's dilemma has fewer than {int} answers",
  async function (this: GameWorld, answers: number) {
    // Fewer still once the player votes: the vote that reaches them shows the result.
    await this.driver.worldAnswersOfTheDailyDilemma({ answers: answers - 2, published: false });
  },
);

Given(
  "{int} other players voted today's dilemma",
  async function (this: GameWorld, answers: number) {
    await this.driver.worldAnswersOfTheDailyDilemma({ answers, published: false });
    this.worldAnswersBefore = answers;
  },
);

Given('the hourly job runs', async function (this: GameWorld) {
  await this.driver.sweep();
  this.worldAnswersPublishedByTheJob = this.worldAnswersBefore;
});

Then('the player sees that there are still few answers', async function (this: GameWorld) {
  const result = await this.driver.dailyResultSeenBy(this.player);
  assert.equal(result?.shown, false);
});

Given("the player already voted today's dilemma", async function (this: GameWorld) {
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
});

Then('the player sees the result instead of the vote', async function (this: GameWorld) {
  const [daily] = await this.driver.dailyDilemmasSeenBy(this.player);
  assert.equal(daily?.voted, true);
  assert.ok(await this.driver.dailyResultSeenBy(this.player));
});

// The card

Given(
  '{int} % of the world voted the same as the player',
  async function (this: GameWorld, percentage: number) {
    await this.driver.worldAnswersOfTheDailyDilemma({ answers: 100, firstOption: percentage });
    await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50], option: 0 });
  },
);

When('the player shares the result', async function (this: GameWorld) {
  await this.driver.shareTheDailyResult(this.player);
});

Then('the card shows the dilemma and how the world voted', async function (this: GameWorld) {
  const card = await this.driver.dailyCardOf(this.player);
  assert.equal(card?.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
  assert.deepEqual(card.percentages, [63, 37]);
});

Then('it shows nothing about how the player voted', async function (this: GameWorld) {
  const card = await this.driver.dailyCardOf(this.player);
  assert.equal(card?.markedOption, null);
  assert.equal(card?.thoughtLike, null);
});

When('the player turns on showing the vote', async function (this: GameWorld) {
  await this.driver.shareTheDailyResult(this.player);
  await this.driver.showTheVoteOnTheDailyCard(this.player);
});

Then('the card marks the option the player voted', async function (this: GameWorld) {
  assert.equal((await this.driver.dailyCardOf(this.player))?.markedOption, 0);
});

Then(
  'says that the player thought like {int} %',
  async function (this: GameWorld, percentage: number) {
    assert.equal((await this.driver.dailyCardOf(this.player))?.thoughtLike, percentage);
  },
);

Then(
  'the player is told that whoever sees the card will know the vote',
  async function (this: GameWorld) {
    assert.equal((await this.driver.dailyCardOf(this.player))?.warnedOfTheVote, true);
  },
);

// To the league

Given('the player is in the league {string}', async function (this: GameWorld, name: string) {
  await this.driver.leagueOf({ name, founder: this.player, members: [] });
});

When('the player chooses to play it with the league', async function (this: GameWorld) {
  await this.driver.playTheDailyDilemmaWithTheLeague(this.player);
});

Then(
  "the player plays today's dilemma in {string}",
  async function (this: GameWorld, name: string) {
    const day = await this.driver.leagueDaySeenBy(this.player);
    assert.equal(day?.leagueName, name);
    assert.equal(day.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
  },
);

// What is kept

Given(
  'the player voted a daily dilemma {int} days ago',
  async function (this: GameWorld, days: number) {
    this.worldAnswersBefore = await this.driver.worldAnswersCountedOfTheDailyDilemma();
    await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
    await this.driver.timePasses(days * 24 * 60 * 60 * 1000);
    await this.driver.sweep();
  },
);

Then(
  "the individual vote is no longer kept outside the player's history",
  async function (this: GameWorld) {
    assert.equal(await this.driver.dailyVoteKeptOf(this.player), false);
  },
);

Then('the vote still counts in the world result', async function (this: GameWorld) {
  assert.equal(
    await this.driver.worldAnswersCountedOfTheDailyDilemma(),
    (this.worldAnswersBefore ?? 0) + 1,
  );
});

When("the player tries to vote today's dilemma", async function (this: GameWorld) {
  await this.driver.tryToVoteTheDailyDilemma(this.player);
});
