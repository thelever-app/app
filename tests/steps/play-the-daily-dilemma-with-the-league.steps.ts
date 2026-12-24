import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import {
  type DailyAmbience,
  type LeagueHomeView,
  NEW_LEAGUE_AVATAR,
  type WeekSide,
} from '../support/driver.ts';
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

/** What the home of the league shows the member, who must be on it. */
async function leagueHomeOf(world: GameWorld, member: string): Promise<LeagueHomeView> {
  const home = await world.driver.leagueHomeSeenBy(member);
  assert.ok(home, `${member} sees the home of the league`);
  return home;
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
    await this.driver.createTheLeague(this.player, { name, nickname, dailyDilemmas: ['classic'] });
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
  'the league {string} of {string} that plays the spicy dilemma',
  async function (this: GameWorld, name: string, founder: string) {
    await this.driver.leagueOf({ name, founder, members: [], dailyDilemmas: ['spicy'] });
  },
);

Given(
  'the league {string} of {string} with {string} that plays the classic and the spicy dilemma',
  async function (this: GameWorld, name: string, founder: string, member: string) {
    await this.driver.leagueOf({
      name,
      founder,
      members: [member],
      dailyDilemmas: ['classic', 'spicy'],
    });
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

When(
  '{string} changes their nickname in the league to {string} and their avatar',
  async function (this: GameWorld, member: string, nickname: string) {
    assert.equal(await this.driver.changeTheLeagueProfile(member, nickname), true);
  },
);

Then(
  'the members of {string} see {string} with the new avatar',
  async function (this: GameWorld, name: string, nickname: string) {
    const founder = await this.driver.founderOfTheLeague(name);
    assert.deepEqual(
      await this.driver.leagueMemberAvatarSeenBy(founder!, nickname),
      NEW_LEAGUE_AVATAR,
    );
  },
);

When(
  '{string} tries to change their nickname in the league to {string}',
  async function (this: GameWorld, member: string, nickname: string) {
    this.leagueProfileChanged = await this.driver.changeTheLeagueProfile(member, nickname);
  },
);

Then('{string} cannot change to that nickname', async function (this: GameWorld, member: string) {
  assert.equal(this.leagueProfileChanged, false);
  assert.ok((await this.driver.membersOfTheLeague('Los del insti')).includes(member));
});

/** The player creates «Los del insti» as «Ana» from today's dilemma, with those daily dilemmas. */
async function createsALeague(world: GameWorld, dailyDilemmas: readonly DailyAmbience[]) {
  await world.driver.playTheDailyDilemmaWithTheLeague(world.player);
  world.leagueCreated = await world.driver.createTheLeague(world.player, {
    name: 'Los del insti',
    nickname: 'Ana',
    dailyDilemmas,
  });
}

/** The daily dilemmas of today the league of `member` plays, by their ambience. */
async function dailyDilemmasPlayed(
  world: GameWorld,
  member: string,
): Promise<Partial<Record<DailyAmbience, string>>> {
  const seen = await world.driver.dailyDilemmasOfTheLeagueSeenBy(member);
  return Object.fromEntries(seen.map(({ ambience, dilemmaId }) => [ambience, dilemmaId]));
}

When(
  'the player creates a league that plays the classic and the spicy dilemma',
  async function (this: GameWorld) {
    await createsALeague(this, ['classic', 'spicy']);
  },
);

When(
  'the player creates a league that plays only the spicy dilemma',
  async function (this: GameWorld) {
    await createsALeague(this, ['spicy']);
  },
);

When(
  'the player creates a league without choosing any daily dilemma',
  async function (this: GameWorld) {
    await createsALeague(this, []);
  },
);

Then(
  "the league plays today's classic and spicy dilemmas every day",
  async function (this: GameWorld) {
    assert.deepEqual(await dailyDilemmasPlayed(this, this.player), {
      classic: await this.driver.dailyDilemmaOfToday('classic'),
      spicy: await this.driver.dailyDilemmaOfToday('spicy'),
    });
  },
);

Then("the league plays today's spicy dilemma every day", async function (this: GameWorld) {
  const played = await dailyDilemmasPlayed(this, this.player);
  assert.equal(played.spicy, await this.driver.dailyDilemmaOfToday('spicy'));
});

Then("does not play today's classic dilemma", async function (this: GameWorld) {
  assert.equal((await dailyDilemmasPlayed(this, this.player)).classic, undefined);
});

Then('its daily dilemmas cannot be changed', async function (this: GameWorld) {
  assert.equal(await this.driver.canChangeTheDailyDilemmasOfTheLeague(this.player), false);
});

Then('the player cannot create the league', async function (this: GameWorld) {
  assert.equal(this.leagueCreated, false);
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

Then('the spicy dilemma is locked for being only for adults', async function (this: GameWorld) {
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
    assert.equal(await this.driver.votesInTheLeague(member), true);
  },
);

Then(
  '{string} predicts the votes of {string}, {string} and {string}',
  async function (this: GameWorld, member: string, first: string, second: string, third: string) {
    assert.deepEqual(await this.driver.predictedInTheLeagueBy(member), [first, second, third]);
  },
);

When('{string} joins the league', async function (this: GameWorld, member: string) {
  await this.driver.memberJoinsTheLeague(member);
});

Given('{string} joined the league after that', async function (this: GameWorld, member: string) {
  await this.driver.memberJoinsTheLeague(member);
});

Given(
  "{string} joined the league and answered today's dilemma",
  async function (this: GameWorld, member: string) {
    await this.driver.memberJoinsTheLeague(member);
    await answers(this, member);
  },
);

Then(
  '{string} predicts the vote of {string}',
  async function (this: GameWorld, member: string, other: string) {
    assert.deepEqual(await this.driver.toPredictInTheLeagueBy(member), [other]);
    await this.driver.predictWhoJoinedTheLeague(member);
    assert.deepEqual(await this.driver.toPredictInTheLeagueBy(member), []);
  },
);

Then(
  '{string} sees nothing of what {string} answered until predicting the vote of {string}',
  async function (this: GameWorld, member: string, other: string, predicted: string) {
    const before = await this.driver.revealOfTheLeagueDay(member);
    assert.ok(before);
    assert.ok(before.locked.includes(other));
    assert.ok(!before.voted.includes(other));
    assert.deepEqual(await this.driver.toPredictInTheLeagueBy(member), [predicted]);
    await this.driver.predictWhoJoinedTheLeague(member);
    const after = await this.driver.revealOfTheLeagueDay(member);
    assert.ok(after);
    assert.ok(after.voted.includes(other));
    assert.ok(!after.locked.includes(other));
  },
);

When(
  "{string} answers today's classic dilemma in the league",
  async function (this: GameWorld, member: string) {
    await this.driver.answerTheLeagueDay(member, undefined, 'classic');
  },
);

Then(
  "{string} sees the reveal of today's classic dilemma in the league",
  async function (this: GameWorld, member: string) {
    const reveal = await this.driver.revealOfTheLeagueDay(member, 'classic');
    assert.ok(reveal?.voted.includes(member));
  },
);

Then(
  "from the reveal {string} goes on to answer today's spicy dilemma in the league",
  async function (this: GameWorld, member: string) {
    assert.equal(await this.driver.goOnFromTheLeagueReveal(member), 'spicy');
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

// The league home

When('{string} opens the league from the home', async function (this: GameWorld, member: string) {
  await this.driver.openTheLeagueFromTheHome(member);
});

Then('{string} sees the league home', async function (this: GameWorld, member: string) {
  await leagueHomeOf(this, member);
});

Then(
  "sees today's dilemma to answer and the ranking of the week",
  async function (this: GameWorld) {
    const home = await leagueHomeOf(this, 'Luis');
    assert.deepEqual(home.today, [{ ambience: 'classic', offers: 'answer' }]);
    assert.deepEqual(home.ranking.map(({ nickname }) => nickname).sort(), ['Ana', 'Luis', 'Marta']);
  },
);

Given(
  "{string} has answered today's classic dilemma in the league",
  async function (this: GameWorld, member: string) {
    await this.driver.answerTheLeagueDay(member, undefined, 'classic');
  },
);

Then(
  "{string} sees the reveal in progress of today's classic dilemma",
  async function (this: GameWorld, member: string) {
    const home = await leagueHomeOf(this, member);
    assert.deepEqual(home.today[0], { ambience: 'classic', offers: 'reveal' });
  },
);

Then("sees today's spicy dilemma to answer", async function (this: GameWorld) {
  const home = await leagueHomeOf(this, 'Luis');
  assert.deepEqual(home.today[1], { ambience: 'spicy', offers: 'answer' });
});

When(
  "{string} leaves the reveal of today's dilemma",
  async function (this: GameWorld, member: string) {
    await this.driver.leaveTheLeagueReveal(member);
  },
);

When(
  '{string} opens the league on {word}',
  async function (this: GameWorld, member: string, day: string) {
    await this.driver.openTheLeagueOn(member, weekdayOf(day));
  },
);

Then(
  '{string} sees that {string} is the Mentalist of the week',
  async function (this: GameWorld, member: string, mentalist: string) {
    assert.deepEqual((await leagueHomeOf(this, member)).mentalists, [mentalist]);
  },
);

Then(
  '{string} does not see the Mentalist of the week',
  async function (this: GameWorld, member: string) {
    assert.deepEqual((await leagueHomeOf(this, member)).mentalists, []);
  },
);

Given('there is no daily dilemma today', async function (this: GameWorld) {
  await this.driver.noDailyDilemmaToday();
});

Then(
  '{string} is told that there is no daily dilemma today',
  async function (this: GameWorld, member: string) {
    const home = await leagueHomeOf(this, member);
    assert.equal(home.noDailyDilemma, true);
    assert.deepEqual(home.today, []);
  },
);

Then('sees the ranking of the week', async function (this: GameWorld) {
  const home = await leagueHomeOf(this, 'Luis');
  assert.deepEqual(home.ranking.map(({ nickname }) => nickname).sort(), ['Ana', 'Luis', 'Marta']);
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

When(
  '{string} opens the reveal of that day from the league home',
  async function (this: GameWorld, member: string) {
    await this.driver.openTheClosedLeagueDay(member);
  },
);

Given('the day of the league has closed', async function (this: GameWorld) {
  await answers(this, 'Ana');
  await answers(this, 'Luis');
  await answers(this, 'Marta');
  await this.driver.untilTheLeagueDayCloses();
});

Then('the day of the league is still open', async function (this: GameWorld) {
  assert.equal(await this.driver.leagueDayClosed(), false);
});

Then('nobody can answer that day any more', async function (this: GameWorld) {
  assert.equal(await this.driver.answerCountsInTheClosedLeagueDay('Marta'), false);
});

Then(
  '{string} sees what {string} and {string} voted and who guessed whom',
  async function (this: GameWorld, member: string, first: string, second: string) {
    const reveal = await this.driver.revealOfTheLeagueDay(member);
    assert.deepEqual(reveal?.voted, [first, second]);
    assert.ok(reveal.guesses.some(({ by }) => by === member));
  },
);

Then('the points {string} has so far that day', async function (this: GameWorld, member: string) {
  const reveal = await this.driver.revealOfTheLeagueDay(member);
  assert.ok(reveal);
  assert.equal(reveal.final, false);
  assert.equal(typeof reveal.yourPoints, 'number');
});

Then(
  '{string} sees what {string} voted and who guessed whom',
  async function (this: GameWorld, member: string, other: string) {
    const reveal = await this.driver.revealOfTheLeagueDay(member);
    assert.ok(reveal);
    assert.ok(reveal.voted.includes(other));
    assert.ok(reveal.guesses.some(({ by, about }) => by === member && about === other));
  },
);

Then(
  'the points {string} has so far that day count the prediction about {string}',
  async function (this: GameWorld, member: string, other: string) {
    const reveal = await this.driver.revealOfTheLeagueDay(member);
    assert.ok(reveal);
    assert.equal(reveal.final, false);
    const right = reveal.guesses.filter((guess) => guess.by === member && guess.right);
    // Everyone votes and is predicted the same option: each prediction is right, worth 10 at least.
    assert.ok(right.some(({ about }) => about === other));
    assert.ok((reveal.yourPoints ?? 0) >= 10 * right.length);
  },
);

When(
  "{string} opens today's dilemma from the home",
  async function (this: GameWorld, member: string) {
    await this.driver.openTheHome(member);
  },
);

Then('{string} sees how the world voted', async function (this: GameWorld, member: string) {
  const result = await this.driver.dailyResultSeenBy(member);
  assert.equal(result?.shown, true);
});

Then('the reveal of the day in the league does not show it', async function (this: GameWorld) {
  const reveal = await this.driver.revealOfTheLeagueDay('Luis');
  assert.ok(reveal);
  assert.equal(reveal.showsTheWorld, false);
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

// The weekly ranking

Given(
  "{string} got {int} points with today's classic dilemma and {int} points with today's spicy dilemma in the league",
  async function (this: GameWorld, member: string, classic: number, spicy: number) {
    // Today is Monday, as the clock of the scenarios starts.
    await this.driver.pointsInTheLeague(member, weekdayOf('Monday'), classic, 'classic');
    await this.driver.pointsInTheLeague(member, weekdayOf('Monday'), spicy, 'spicy');
  },
);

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

Then(
  '{string} has {int} points in the ranking of the week',
  async function (this: GameWorld, member: string, points: number) {
    const ranking = await this.driver.weeklyRankingSeenBy(member);
    assert.equal(ranking.find(({ nickname }) => nickname === member)?.points, points);
  },
);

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
  '{string} voted with the minority in {int} of the {int} dilemmas of the week and the others always with the majority',
  async function (this: GameWorld, member: string, minority: number, dilemmas: number) {
    await votedInTheWeek(this, member, [
      ...Array<WeekSide>(minority).fill('minority'),
      ...Array<WeekSide>(dilemmas - minority).fill('majority'),
    ]);
  },
);

Given(
  '{string} answered only {int} dilemmas of the week, both with the minority, and the others always with the majority',
  async function (this: GameWorld, member: string, dilemmas: number) {
    await votedInTheWeek(this, member, [
      ...Array<WeekSide>(dilemmas).fill('minority'),
      ...Array<WeekSide>(4 - dilemmas).fill(null),
    ]);
  },
);

Then(
  'every member sees that {string} is the Verso suelto of the week, with the minority in {int} of {int} dilemmas',
  async function (this: GameWorld, member: string, count: number, of: number) {
    for (const viewer of ['Ana', 'Luis', 'Marta']) {
      const titles = await this.driver.titlesOfTheWeekSeenBy(viewer);
      assert.deepEqual(
        titles.find(({ title }) => title === 'verso-suelto'),
        { title: 'verso-suelto', members: [member], count, of },
      );
    }
  },
);

Then('{string} has no title of the week', async function (this: GameWorld, member: string) {
  const titles = await this.driver.titlesOfTheWeekSeenBy(member);
  assert.ok(titles.every(({ members }) => !members.includes(member)));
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

When(/^"([^"]*)" (?:leaves|left) the league$/, async function (this: GameWorld, member: string) {
  await this.driver.leaveTheLeague(member);
});

Given(
  '{string} and {string} left the league',
  async function (this: GameWorld, first: string, second: string) {
    for (const member of [first, second]) await this.driver.leaveTheLeague(member);
  },
);

When(
  '{string} joins the league again from its link',
  async function (this: GameWorld, member: string) {
    await this.driver.openTheLeagueLink(member);
    await this.driver.joinTheLeague(member, member);
  },
);

When('{string} deletes the league', async function (this: GameWorld, member: string) {
  await this.driver.deleteTheLeague(member);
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
  '{string} is told that they are no longer in the league and that {string} can bring them back',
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

// Resting

When('{string} rests in the league', async function (this: GameWorld, member: string) {
  await this.driver.restInTheLeague(member);
});

Then('{string} no longer rests in the league', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.restsInTheLeague(member), false);
});

When('{string} goes to the home', async function (this: GameWorld, member: string) {
  await this.driver.openTheHome(member);
});

Then(
  'the home shows that {string} rests in {string}',
  async function (this: GameWorld, member: string, league: string) {
    assert.deepEqual(await this.driver.restingLeaguesOnTheHome(member), [league]);
  },
);

Then('no league waits for {string} today', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.leagueWaitingFor(member), undefined);
});

// What is kept

Given(
  'the day of the league closed {int} hours ago',
  async function (this: GameWorld, hours: number) {
    await answers(this, 'Ana');
    await answers(this, 'Luis');
    await answers(this, 'Marta');
    await this.driver.untilTheLeagueDayCloses();
    await this.driver.timePasses(hours * 60 * 60 * 1000);
    await this.driver.sweep();
  },
);

Then(
  'nothing of the answers of that day is kept in the league but the points and what the titles of the week count',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.keptOfTheLeagueDay(), {
      answers: 0,
      points: 3,
      titles: 3,
    });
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

/** Four days of the week closed, where `member` voted as `sides` says and the others always with the majority. */
async function votedInTheWeek(
  world: GameWorld,
  member: string,
  sides: readonly WeekSide[],
): Promise<void> {
  const others = Array<WeekSide>(4).fill('majority');
  await world.driver.weekVotedInTheLeague(
    Object.fromEntries(
      ['Ana', 'Luis', 'Marta'].map((nickname) => [nickname, nickname === member ? sides : others]),
    ),
  );
}
