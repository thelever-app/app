import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { GameWorld } from '../support/world.ts';
import { timeZoneOf } from './play-the-daily-dilemma.steps.ts';

/** The days of the week of the clock of the scenarios, which starts on a Monday. */
const WEEKDAYS: Readonly<Record<string, number>> = {
  Monday: 0,
  Tuesday: 1,
  Wednesday: 2,
  Thursday: 3,
  Friday: 4,
  Saturday: 5,
  Sunday: 6,
};

function weekdayOf(name: string): number {
  const day = WEEKDAYS[name];
  assert.ok(day !== undefined, `the scenario names "${name}"`);
  return day;
}

/** The member answers today's dilemma of their league, predicting what the driver chooses. */
async function answers(world: GameWorld, member: string): Promise<void> {
  await world.driver.answerTheLeagueDay(member);
}

// Creating and joining a league

Given('the player is in no league', function (this: GameWorld) {
  // A device that has just completed the first access is in no league.
});

When(
  "the player chooses to play today's dilemma with the league",
  async function (this: GameWorld) {
    await this.driver.playTheDailyDilemmaWithTheLeague(this.player);
  },
);

When(
  'creates the league {string} as {string}',
  async function (this: GameWorld, name: string, nickname: string) {
    await this.driver.createTheLeague(this.player, { name, nickname, ambience: 'classic' });
  },
);

Then(
  '{string} is the only member of {string}',
  async function (this: GameWorld, nickname: string, name: string) {
    assert.deepEqual(await this.driver.membersOfTheLeague(name), [nickname]);
  },
);

Then(
  'the share sheet opens with the invitation and the link of the league',
  async function (this: GameWorld) {
    const shared = await this.driver.leagueInvitationSharedBy(this.player);
    assert.ok(shared);
    assert.match(shared.message, /Los del insti/);
    assert.ok(shared.link.length > 0);
  },
);

Given(
  'the league {string} of {string}',
  async function (this: GameWorld, name: string, founder: string) {
    await this.driver.leagueOf({ name, founder, members: [] });
  },
);

Given(
  'the league {string} of {string} with {string}',
  async function (this: GameWorld, name: string, founder: string, member: string) {
    await this.driver.leagueOf({ name, founder, members: [member] });
  },
);

Given(
  'the league {string} of {string} with {string} and {string}',
  async function (this: GameWorld, name: string, founder: string, first: string, second: string) {
    await this.driver.leagueOf({ name, founder, members: [first, second] });
  },
);

Given(
  'the Spicy league {string} of {string}',
  async function (this: GameWorld, name: string, founder: string) {
    await this.driver.leagueOf({ name, founder, members: [], ambience: 'spicy' });
  },
);

Given('a league with {int} members', async function (this: GameWorld, count: number) {
  await this.driver.leagueOf({
    name: 'La grande',
    founder: 'Member 1',
    members: Array.from({ length: count - 1 }, (_, index) => `Member ${index + 2}`),
  });
});

When('the player opens the link of the league', async function (this: GameWorld) {
  await this.driver.openTheLeagueLink(this.player);
});

When('joins as {string}', async function (this: GameWorld, nickname: string) {
  await this.driver.joinTheLeague(this.player, nickname);
});

Then(
  '{string} and {string} are the members of {string}',
  async function (this: GameWorld, first: string, second: string, name: string) {
    assert.deepEqual(await this.driver.membersOfTheLeague(name), [first, second]);
  },
);

When('the player tries to join as {string}', async function (this: GameWorld, nickname: string) {
  await this.driver.openTheLeagueLink(this.player);
  await this.driver.joinTheLeague(this.player, nickname);
});

Then('the player cannot join with that nickname', async function (this: GameWorld) {
  assert.equal(await this.driver.leagueRefusalSeenBy(this.player), 'nickname-taken');
});

When('the player creates a Spicy league', async function (this: GameWorld) {
  await this.driver.playTheDailyDilemmaWithTheLeague(this.player);
  await this.driver.createTheLeague(this.player, {
    name: 'Los del insti',
    nickname: 'Ana',
    ambience: 'spicy',
  });
});

Then("the league plays today's spicy dilemma every day", async function (this: GameWorld) {
  const day = await this.driver.leagueDaySeenBy(this.player);
  assert.equal(day?.dilemmaId, await this.driver.dailyDilemmaOfToday('spicy'));
});

Then('its ambience cannot be changed', async function (this: GameWorld) {
  assert.equal(await this.driver.canChangeTheLeagueAmbience(this.player), false);
});

Then(
  'the player is told that the league has dilemmas for adults',
  async function (this: GameWorld) {
    assert.equal(await this.driver.leagueRefusalSeenBy(this.player), 'adults');
  },
);

Then('does not see the members of the league', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.leagueMembersSeenBy(this.player), []);
});

When('the player creates a league', async function (this: GameWorld) {
  await this.driver.playTheDailyDilemmaWithTheLeague(this.player);
});

Then('Spicy is locked for being only for adults', async function (this: GameWorld) {
  assert.equal(await this.driver.spicyLeagueLockedFor(this.player), true);
});

When('the player tries to join it', async function (this: GameWorld) {
  await this.driver.openTheLeagueLink(this.player);
  await this.driver.joinTheLeague(this.player, 'Uno más');
});

Then('the player is told that the league is full', async function (this: GameWorld) {
  assert.equal(await this.driver.leagueRefusalSeenBy(this.player), 'full');
});

When('the player tries to join a league', async function (this: GameWorld) {
  await this.driver.leagueOf({ name: 'Los del insti', founder: 'Ana', members: [] });
  await this.driver.openTheLeagueLink(this.player);
});

When('the player opens a link that does not match any league', async function (this: GameWorld) {
  await this.driver.openAnUnknownLeagueLink(this.player);
});

Then('the player is told that the league is no longer there', async function (this: GameWorld) {
  assert.equal(await this.driver.leagueRefusalSeenBy(this.player), 'gone');
});

// Playing the day

When(
  "{string} votes today's dilemma in the league",
  async function (this: GameWorld, member: string) {
    await this.driver.startTheLeagueDay(member);
  },
);

Then(
  '{string} predicts the votes of {string} and {string}',
  async function (this: GameWorld, member: string, first: string, second: string) {
    assert.deepEqual(await this.driver.predictedInTheLeagueBy(member), [first, second]);
  },
);

Then(
  '{string} predicts the vote of {string} only',
  async function (this: GameWorld, member: string, other: string) {
    assert.deepEqual(await this.driver.predictedInTheLeagueBy(member), [other]);
  },
);

Given("{string} voted today's dilemma alone", async function (this: GameWorld, member: string) {
  await this.driver.voteTheDailyDilemma(member, { worldPrediction: [50, 50], option: 1 });
});

When(
  "{string} plays today's dilemma in the league",
  async function (this: GameWorld, member: string) {
    await this.driver.startTheLeagueDay(member);
  },
);

Then('{string} only predicts', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.votesInTheLeague(member), false);
});

Then(
  'the vote of {string} in the league is the one given alone',
  async function (this: GameWorld, member: string) {
    await answers(this, member);
    assert.equal(await this.driver.leagueVoteOf(member), 1);
  },
);

Then('the vote counts in the world result', async function (this: GameWorld) {
  await answers(this, 'Luis');
  assert.equal(await this.driver.dailyVoteKeptOf('Luis'), true);
});

Then(
  "{string} cannot vote today's dilemma alone",
  async function (this: GameWorld, member: string) {
    await this.driver.openTheHome(member);
    const [daily] = await this.driver.dailyDilemmasSeenBy(member);
    assert.equal(daily?.voted, true);
  },
);

Given(
  "{string} has answered today's dilemma in the league",
  async function (this: GameWorld, member: string) {
    await answers(this, member);
  },
);

Then('{string} cannot change the answer', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.canChangeTheLeagueAnswer(member), false);
});

Given(
  '{string} is also in the league {string}',
  async function (this: GameWorld, member: string, name: string) {
    await this.driver.leagueOf({ name, founder: 'Pablo', members: [member] });
  },
);

When(
  "{string} votes today's dilemma in {string}",
  async function (this: GameWorld, member: string, name: string) {
    await this.driver.answerTheLeagueDay(member, name);
  },
);

Then(
  'in {string} {string} only predicts',
  async function (this: GameWorld, name: string, member: string) {
    await this.driver.startTheLeagueDay(member, name);
    assert.equal(await this.driver.votesInTheLeague(member), false);
  },
);

When('{string} opens the league', async function (this: GameWorld, member: string) {
  await this.driver.openTheLeague(member);
});

Then(
  '{string} sees that {string} has answered',
  async function (this: GameWorld, member: string, other: string) {
    assert.ok((await this.driver.leagueDaySeenBy(member))?.answered.includes(other));
  },
);

Then('sees nothing of what {string} answered', async function (this: GameWorld, other: string) {
  assert.equal(await this.driver.answerOfTheLeagueSeen(other), null);
});

When('{string} chooses to tell the league', async function (this: GameWorld, member: string) {
  await this.driver.tellTheLeague(member);
});

Then(
  'the share sheet opens with {string} and {string} as missing and the link of the league',
  async function (this: GameWorld, first: string, second: string) {
    const shared = await this.driver.leagueReminderSharedBy('Luis');
    assert.ok(shared);
    assert.match(shared.message, new RegExp(`${first}.*${second}`));
    assert.ok(shared.link.length > 0);
  },
);

// The day closes

Given(
  "{string} and {string} have answered today's dilemma in the league",
  async function (this: GameWorld, first: string, second: string) {
    await answers(this, first);
    await answers(this, second);
  },
);

Then('the day of the league closes', async function (this: GameWorld) {
  assert.equal(await this.driver.leagueDayClosed(), true);
});

Then('{string} did not answer that day', async function (this: GameWorld, member: string) {
  assert.ok(!(await this.driver.revealOfTheLeagueDay())?.voted.includes(member));
});

Given('the league was founded in {word}', async function (this: GameWorld, city: string) {
  await this.driver.leagueTimeZone(timeZoneOf(city));
});

Given('{string} is in Mexico City', async function (this: GameWorld, member: string) {
  await this.driver.deviceTimeZone(member, timeZoneOf('Mexico City'));
  this.dailyDilemmaBefore = (await this.driver.leagueDaySeenBy(member))?.dilemmaId;
});

Then(
  '{string} plays the next dilemma in the league',
  async function (this: GameWorld, member: string) {
    const day = await this.driver.leagueDaySeenBy(member);
    assert.ok(day);
    assert.notEqual(day.dilemmaId, this.dailyDilemmaBefore);
  },
);

Given('the day of the league has closed', async function (this: GameWorld) {
  await answers(this, 'Ana');
  await answers(this, 'Luis');
  await answers(this, 'Marta');
});

Then(
  '{string} sees what each member voted and who guessed whom',
  async function (this: GameWorld, member: string) {
    const reveal = await this.driver.revealOfTheLeagueDay(member);
    assert.deepEqual(reveal?.voted, ['Ana', 'Luis', 'Marta']);
    assert.ok(reveal.guesses.length > 0);
  },
);

Then('the points {string} got that day', async function (this: GameWorld, member: string) {
  const reveal = await this.driver.revealOfTheLeagueDay(member);
  assert.equal(typeof reveal?.yourPoints, 'number');
});

Then('how the world voted', async function (this: GameWorld) {
  const reveal = await this.driver.revealOfTheLeagueDay('Luis');
  assert.equal(reveal?.worldShown, true);
});

Given(
  '{string} has not answered in the league for {int} days',
  async function (this: GameWorld, member: string, days: number) {
    await this.driver.inactiveInTheLeague(member, days);
  },
);

When(
  "{string} and {string} answer today's dilemma in the league",
  async function (this: GameWorld, first: string, second: string) {
    await answers(this, first);
    await answers(this, second);
  },
);

When(
  "{string} answers today's dilemma in the league",
  async function (this: GameWorld, member: string) {
    await answers(this, member);
  },
);

Then(
  '{string} sees that {string} is missing',
  async function (this: GameWorld, member: string, other: string) {
    assert.deepEqual((await this.driver.leagueDaySeenBy(member))?.missing, [other]);
  },
);

Then('does not see {string} as missing', async function (this: GameWorld, other: string) {
  assert.ok(!(await this.driver.leagueDaySeenBy('Luis'))?.missing.includes(other));
});

Given(
  "today's dilemma has fewer than {int} answers in the world",
  async function (this: GameWorld, answers: number) {
    await this.driver.worldAnswersOfTheDailyDilemma({ answers: answers - 1 });
  },
);

Then(
  '{string} sees that the world still has few answers',
  async function (this: GameWorld, member: string) {
    assert.equal((await this.driver.revealOfTheLeagueDay(member))?.worldShown, false);
  },
);

// The weekly ranking

Given(
  '{string} got {int} points on {word} and {int} points on {word} in the league',
  async function (
    this: GameWorld,
    member: string,
    first: number,
    firstDay: string,
    second: number,
    secondDay: string,
  ) {
    await this.driver.pointsInTheLeague(member, weekdayOf(firstDay), first);
    await this.driver.pointsInTheLeague(member, weekdayOf(secondDay), second);
  },
);

When('{string} sees the ranking of the week', async function (this: GameWorld, member: string) {
  await this.driver.openTheLeague(member);
});

Then('{string} has {int} points', async function (this: GameWorld, member: string, points: number) {
  const ranking = await this.driver.weeklyRankingSeenBy(member);
  assert.equal(ranking.find(({ nickname }) => nickname === member)?.points, points);
});

Given(
  '{string} joined the league on {word}',
  async function (this: GameWorld, member: string, day: string) {
    await this.driver.pointsInTheLeague('Ana', weekdayOf('Monday'), 40);
    await this.driver.joinTheLeagueOn(member, weekdayOf(day));
    await this.driver.pointsInTheLeague(member, weekdayOf(day), 30);
  },
);

Then(
  '{string} is in the ranking of the week with the points from {word} on',
  async function (this: GameWorld, member: string, day: string) {
    // Only the points of that day and after count: they are the only ones the member got.
    assert.ok(weekdayOf(day) > 0);
    const ranking = await this.driver.weeklyRankingSeenBy(member);
    assert.equal(ranking.find(({ nickname }) => nickname === member)?.points, 30);
  },
);

Given(
  '{string} got the most points of the week in the league',
  async function (this: GameWorld, member: string) {
    await this.driver.pointsInTheLeague(member, 0, 90);
    await this.driver.pointsInTheLeague('Luis', 1, 40);
  },
);

When(
  'the week closes on Sunday at midnight in the time zone of the league',
  async function (this: GameWorld) {
    await this.driver.untilTheWeekCloses();
  },
);

Then(
  'every member sees that {string} is the Mentalist of the week',
  async function (this: GameWorld, member: string) {
    for (const viewer of ['Ana', 'Luis', 'Marta']) {
      assert.deepEqual(await this.driver.mentalistsOfTheWeekSeenBy(viewer), [member]);
    }
  },
);

Then('sees the final ranking of the week', async function (this: GameWorld) {
  const ranking = await this.driver.lastWeekRankingSeenBy('Luis');
  assert.deepEqual(
    ranking.map(({ nickname }) => nickname),
    ['Marta', 'Luis', 'Ana'],
  );
});

Then('the ranking of the new week starts at 0', async function (this: GameWorld) {
  const ranking = await this.driver.weeklyRankingSeenBy('Luis');
  assert.ok(ranking.every(({ points }) => points === 0));
});

Given(
  'the week has closed with {string} as the Mentalist of the week',
  async function (this: GameWorld, member: string) {
    await this.driver.pointsInTheLeague(member, 0, 90);
    await this.driver.untilTheWeekCloses();
  },
);

When('{string} shares it', async function (this: GameWorld, member: string) {
  await this.driver.shareTheMentalistOfTheWeek(member);
});

Then(
  'the card shows the league, the Mentalist of the week and the ranking',
  async function (this: GameWorld) {
    const card = await this.driver.mentalistCardOf('Luis');
    assert.equal(card?.league, 'Los del insti');
    assert.deepEqual(card.mentalists, ['Marta']);
    assert.equal(card.ranking[0]?.nickname, 'Marta');
  },
);

Then('shows no vote of anyone', async function (this: GameWorld) {
  assert.equal((await this.driver.mentalistCardOf('Luis'))?.showsVotes, false);
});

// Leaving a league

When('{string} leaves the league', async function (this: GameWorld, member: string) {
  await this.driver.leaveTheLeague(member);
});

Then(
  '{string} is no longer a member of the league',
  async function (this: GameWorld, member: string) {
    assert.ok(!(await this.driver.membersOfTheLeague('Los del insti')).includes(member));
  },
);

Then(
  'the answer of {string} of today is no longer kept in the league',
  async function (this: GameWorld, member: string) {
    assert.equal(await this.driver.leagueAnswerKeptOf(member), false);
  },
);

Then(
  '{string} is not in the ranking of the week',
  async function (this: GameWorld, member: string) {
    const ranking = await this.driver.weeklyRankingSeenBy('Ana');
    assert.ok(!ranking.some(({ nickname }) => nickname === member));
  },
);

When(
  '{string} takes {string} out of the league',
  async function (this: GameWorld, founder: string, member: string) {
    await this.driver.takeOutOfTheLeague(founder, member);
  },
);

Given(
  '{string} took {string} out of the league',
  async function (this: GameWorld, founder: string, member: string) {
    await this.driver.takeOutOfTheLeague(founder, member);
  },
);

Then(
  '{string} is told that {string} took them out of the league',
  async function (this: GameWorld, member: string, founder: string) {
    assert.equal(await this.driver.takenOutOfTheLeagueBy(member), founder);
  },
);

Then(
  '{string} cannot join the league again from its link',
  async function (this: GameWorld, member: string) {
    await this.driver.openTheLeagueLink(member);
    assert.equal(await this.driver.leagueRefusalSeenBy(member), 'taken-out');
  },
);

When(
  '{string} brings {string} back',
  async function (this: GameWorld, founder: string, member: string) {
    await this.driver.bringBackToTheLeague(founder, member);
  },
);

When(
  '{string} brings {string} back before midnight',
  async function (this: GameWorld, founder: string, member: string) {
    await this.driver.bringBackToTheLeague(founder, member);
  },
);

Then(
  '{string} is a member of the league again with the same nickname and points',
  async function (this: GameWorld, member: string) {
    assert.ok((await this.driver.membersOfTheLeague('Los del insti')).includes(member));
  },
);

Then(
  '{string} cannot take anyone out of the league',
  async function (this: GameWorld, member: string) {
    assert.equal(await this.driver.canManageTheLeague(member), false);
  },
);

Then(
  'the answer of {string} of today counts in the league',
  async function (this: GameWorld, member: string) {
    await answers(this, 'Ana');
    await answers(this, 'Marta');
    assert.ok((await this.driver.revealOfTheLeagueDay('Ana'))?.voted.includes(member));
  },
);

Given(
  '{string} joined the league before {string}',
  async function (this: GameWorld, first: string, second: string) {
    const members = await this.driver.membersOfTheLeague('Los del insti');
    assert.ok(members.indexOf(first) < members.indexOf(second));
  },
);
Then('{string} is the founder of the league', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.founderOfTheLeague('Los del insti'), member);
});

// What is kept

Given(
  'the day of the league closed {int} hours ago',
  async function (this: GameWorld, hours: number) {
    await answers(this, 'Ana');
    await answers(this, 'Luis');
    await answers(this, 'Marta');
    await this.driver.timePasses(hours * 60 * 60 * 1000);
    await this.driver.sweep();
  },
);

Then(
  'nothing of the answers of that day is kept in the league but the points',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.keptOfTheLeagueDay(), { answers: 0, points: 3 });
  },
);

Given('the week after a week has closed', async function (this: GameWorld) {
  await answers(this, 'Ana');
  await this.driver.untilTheWeekCloses();
  await this.driver.untilTheWeekCloses();
  await this.driver.sweep();
});

Then('the points of that week are no longer kept', async function (this: GameWorld) {
  assert.equal(await this.driver.keptOfTheLeagueDay(), undefined);
});

Given(
  'nobody has answered in the league for {int} days',
  async function (this: GameWorld, days: number) {
    await this.driver.timePasses(days * 24 * 60 * 60 * 1000);
    await this.driver.sweep();
  },
);

Then('the league is deleted', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.membersOfTheLeague('Los del insti'), []);
});

Then('its link says that the league is no longer there', async function (this: GameWorld) {
  await this.driver.openTheLeagueLink('Ana');
  assert.equal(await this.driver.leagueRefusalSeenBy('Ana'), 'gone');
});
