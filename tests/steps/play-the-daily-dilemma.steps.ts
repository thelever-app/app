import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { NEW_LEAGUE_AVATAR } from '../support/driver.ts';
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

// Sharing the dilemma before voting it

When("the player shares today's dilemma before voting it", async function (this: GameWorld) {
  this.dilemmaId = await this.driver.dailyDilemmaOfToday('classic');
  this.sharedMessage = await this.driver.shareTheDailyDilemma(this.player, 'classic', 'vote');
});

When("the player shares today's spicy dilemma before voting it", async function (this: GameWorld) {
  this.dilemmaId = await this.driver.dailyDilemmaOfToday('spicy');
  this.sharedMessage = await this.driver.shareTheDailyDilemma(this.player, 'spicy', 'vote');
});

When("the player shares today's dilemma from its result", async function (this: GameWorld) {
  this.dilemmaId = await this.driver.dailyDilemmaOfToday('classic');
  this.sharedMessage = await this.driver.shareTheDailyDilemma(this.player, 'classic', 'result');
});

Then('the player can still vote it', async function (this: GameWorld) {
  assert.equal(await this.driver.dailyDilemmaToVoteOn(this.player), true);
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

Then("the card goes with the link of today's dilemma", async function (this: GameWorld) {
  const linked = await this.driver.dilemmaOfTheLink(await this.driver.linkOfTheCardOf(this.player));
  assert.equal(linked?.dilemmaId, await this.driver.dailyDilemmaOfToday('classic'));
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

// The world ranking. Predicting all the world for an option and voting it scores the share of the
// world that option ends with: the scenarios give their points so.

const ALL_TO_THE_FIRST = [100, 0];
const ALL_TO_THE_SECOND = [0, 100];

/** Test data: the points of the 36 players before the player who is 37th, from the first. */
const POINTS_OF_THE_FIRST = Array.from({ length: 36 }, (_, at) => 600 - at * 10);
const POINTS_OF_THE_37TH = 200;
const POINTS_OF_THE_REST = 50;

Then(
  'the player is told that the points of the prediction count in the world ranking when the day ends',
  async function (this: GameWorld) {
    assert.equal(await this.driver.worldPointsPendingToldTo(this.player), true);
  },
);

Given(
  "the player predicted how the world will split today's classic dilemma",
  async function (this: GameWorld) {
    await this.driver.voteTheDailyDilemma(this.player, {
      worldPrediction: ALL_TO_THE_FIRST,
      option: 0,
    });
  },
);

Given('the prediction scores {int} points', async function (this: GameWorld, points: number) {
  await this.driver.worldSplitOfToday('classic', points);
});

Given(
  "the predictions of the player score {int} points in today's classic dilemma and {int} points in today's spicy dilemma",
  async function (this: GameWorld, classic: number, spicy: number) {
    for (const ambience of ['classic', 'spicy'] as const) {
      await this.driver.voteTheDailyDilemma(this.player, {
        worldPrediction: ALL_TO_THE_FIRST,
        option: 0,
        ambience,
      });
    }
    await this.driver.worldSplitOfToday('classic', classic);
    await this.driver.worldSplitOfToday('spicy', spicy);
  },
);

Given(
  "today's classic dilemma ends with {int} answers",
  async function (this: GameWorld, answers: number) {
    // The others first, counted but not published, then the player, with a prediction.
    await this.driver.worldAnswersOfTheDailyDilemma({ answers: answers - 1, published: false });
    await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: ALL_TO_THE_FIRST });
    await this.driver.endTodayEverywhere();
  },
);

Then('nobody gets points for it in the world ranking', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.worldPointsKeptOf(this.player), []);
  assert.equal((await this.driver.worldRankingSeenBy(this.player)).players, 0);
});

When(/^today's dilemmas? ends? everywhere in the world$/, async function (this: GameWorld) {
  await this.driver.endTodayEverywhere();
});

// Said as a Given, it gives the player those points; as a Then, it checks them.
Given(
  'the player has {int} points this week in the classic world ranking',
  async function (this: GameWorld, points: number) {
    if (this.settingUp) {
      await this.driver.worldPointsOfTheWeek({
        ambience: 'classic',
        week: 'this',
        players: [{ user: this.player, points }],
      });
      return;
    }
    await this.driver.openTheWorldRanking(this.player, 'classic');
    assert.equal((await this.driver.worldRankingSeenBy(this.player)).points, points);
  },
);

Then(
  '{int} points this week in the spicy world ranking',
  async function (this: GameWorld, points: number) {
    await this.driver.openTheWorldRanking(this.player, 'spicy');
    assert.equal((await this.driver.worldRankingSeenBy(this.player)).points, points);
  },
);

Given(
  'the player has points this week in the classic world ranking',
  async function (this: GameWorld) {
    await this.driver.worldPointsOfTheWeek({
      ambience: 'classic',
      week: 'this',
      players: [{ user: this.player, points: 120 }],
    });
  },
);

Given('has not chosen a world nickname', function (this: GameWorld) {
  // Nobody has one until they choose it.
});

When('the player opens the world ranking', async function (this: GameWorld) {
  await this.driver.openTheWorldRanking(this.player);
});

Then(
  "the points of today's prediction are not yet in the world ranking",
  async function (this: GameWorld) {
    assert.equal((await this.driver.worldRankingSeenBy(this.player)).points, undefined);
  },
);

Given(
  '{int} players have points this week in the classic world ranking',
  function (this: GameWorld, players: number) {
    // The next step says where the player stands among them.
    this.worldRankingPlayers = players;
  },
);

Given(/^the player is (\d+)(?:st|nd|rd|th)$/, async function (this: GameWorld, written: string) {
  const place = Number(written);
  const players = this.worldRankingPlayers;
  assert.ok(players !== undefined && place === POINTS_OF_THE_FIRST.length + 1);
  await this.driver.worldPointsOfTheWeek({
    ambience: 'classic',
    week: 'this',
    players: [
      ...POINTS_OF_THE_FIRST.map((points) => ({ points })),
      { user: this.player, points: POINTS_OF_THE_37TH },
      ...Array.from({ length: players - place }, () => ({ points: POINTS_OF_THE_REST })),
    ],
  });
});

Then(
  /^the player sees that they are (\d+)(?:st|nd|rd|th) of (\d+)$/,
  async function (this: GameWorld, place: string, players: string) {
    const ranking = await this.driver.worldRankingSeenBy(this.player);
    assert.equal(ranking.place, Number(place));
    assert.equal(ranking.players, Number(players));
  },
);

Then('sees the first {int} with their points', async function (this: GameWorld, first: number) {
  const ranking = await this.driver.worldRankingSeenBy(this.player);
  assert.deepEqual(
    ranking.first.map(({ place, points }) => ({ place, points })),
    POINTS_OF_THE_FIRST.slice(0, first).map((points, at) => ({ place: at + 1, points })),
  );
});

Given(
  '{string} and the player have {int} points this week in the classic world ranking',
  async function (this: GameWorld, other: string, points: number) {
    await this.driver.worldPointsOfTheWeek({
      ambience: 'classic',
      week: 'this',
      players: [
        { user: other, points },
        { user: this.player, points },
      ],
    });
  },
);

Then(
  '{string} and the player have the same place',
  async function (this: GameWorld, other: string) {
    const theirs = await this.driver.worldRankingSeenBy(other);
    const yours = await this.driver.worldRankingSeenBy(this.player);
    assert.ok(yours.place !== undefined);
    assert.equal(theirs.place, yours.place);
  },
);

When('the week ends everywhere in the world', async function (this: GameWorld) {
  await this.driver.endTheWeekEverywhere();
});

Then('the player has no points in the new week', async function (this: GameWorld) {
  await this.driver.openTheWorldRanking(this.player);
  assert.equal((await this.driver.worldRankingSeenBy(this.player)).points, undefined);
});

Given(
  /^the player finished (\d+)(?:st|nd|rd|th) of (\d+) last week in the classic world ranking$/,
  async function (this: GameWorld, written: string, all: string) {
    const place = Number(written);
    const players = Number(all);
    await this.driver.worldPointsOfTheWeek({
      ambience: 'classic',
      week: 'last',
      players: [
        ...Array.from({ length: place - 1 }, () => ({ points: POINTS_OF_THE_37TH + 100 })),
        { user: this.player, points: POINTS_OF_THE_37TH },
        ...Array.from({ length: players - place }, () => ({ points: POINTS_OF_THE_REST })),
      ],
    });
  },
);

Then(
  /^the player sees that they finished (\d+)(?:st|nd|rd|th) of (\d+) last week$/,
  async function (this: GameWorld, place: string, players: string) {
    assert.deepEqual((await this.driver.worldRankingSeenBy(this.player)).lastWeek, {
      place: Number(place),
      players: Number(players),
    });
  },
);

Given(
  'a week of the world ranking ended {int} weeks ago',
  async function (this: GameWorld, weeks: number) {
    await this.driver.worldPointsOfTheWeek({
      ambience: 'classic',
      week: 'last',
      players: [{ user: this.player, points: 120 }],
    });
    await this.driver.weeksPassSinceLastWeekEnded(weeks);
  },
);

Then('that week is no longer kept', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.worldPointsKeptOf(this.player), []);
});

Then(
  'the player can see the classic and the spicy world ranking',
  async function (this: GameWorld) {
    assert.deepEqual((await this.driver.worldRankingSeenBy(this.player)).ambiences, [
      'classic',
      'spicy',
    ]);
  },
);

Then('the player sees the classic world ranking', async function (this: GameWorld) {
  assert.ok((await this.driver.worldRankingSeenBy(this.player)).ambiences.includes('classic'));
});

Then('cannot see the spicy world ranking', async function (this: GameWorld) {
  assert.deepEqual((await this.driver.worldRankingSeenBy(this.player)).ambiences, ['classic']);
});

Then('the player shows as anonymous', async function (this: GameWorld) {
  assert.equal((await this.driver.worldRankingSeenBy(this.player)).nickname, null);
});

When(
  'the player chooses {string} as world nickname and an avatar',
  async function (this: GameWorld, nickname: string) {
    await this.driver.chooseTheWorldNickname(this.player, nickname);
  },
);

Then(
  'the player shows as {string} with that avatar in the world ranking',
  async function (this: GameWorld, nickname: string) {
    const ranking = await this.driver.worldRankingSeenBy(this.player);
    assert.deepEqual(ranking.nickname, { nickname, avatar: NEW_LEAGUE_AVATAR });
    assert.ok(ranking.first.some((place) => place.nickname === nickname));
  },
);

Given(
  '{string} is among the first {int} of the classic world ranking',
  async function (this: GameWorld, nickname: string, first: number) {
    await this.driver.worldPointsOfTheWeek({
      ambience: 'classic',
      week: 'this',
      players: [{ points: 150, nickname }],
    });
    const ranking = await this.driver.worldRankingSeenBy(this.player);
    const place = ranking.first.find((each) => each.nickname === nickname)?.place;
    assert.ok(place !== undefined && place <= first);
  },
);

When(
  'the player reports the world nickname {string}',
  async function (this: GameWorld, nickname: string) {
    await this.driver.reportTheWorldNickname(this.player, nickname);
  },
);

Then(
  'the team gets the report of the world nickname {string}',
  async function (this: GameWorld, nickname: string) {
    await this.driver.syncModeration();
    const issue = (await this.driver.moderationIssues()).find(({ body }) =>
      body.includes('select nickname from moderation_issues'),
    );
    assert.ok(issue, 'No issue of a nickname in the moderation repository');
    // As with the nicknames of the rooms, the issue never has it: the team reads it in the database.
    assert.ok(!`${issue.title} ${issue.body}`.includes(nickname));
  },
);

Given(
  'the world nickname {string} was reported',
  async function (this: GameWorld, nickname: string) {
    // Its player goes by it in the scenario too.
    await this.driver.worldPointsOfTheWeek({
      ambience: 'classic',
      week: 'this',
      players: [{ user: nickname, points: 150 }],
    });
    await this.driver.chooseTheWorldNickname(nickname, nickname);
    await this.driver.reportTheWorldNickname(this.player, nickname);
    this.member = nickname;
  },
);

When('the team withdraws the world nickname', async function (this: GameWorld) {
  assert.ok(this.member, 'The scenario reported no world nickname');
  await this.driver.teamDecides({ nickname: this.member }, 'withdraw');
});

Then('its player shows as anonymous in the world ranking', async function (this: GameWorld) {
  assert.ok(this.member, 'The scenario reported no world nickname');
  assert.equal((await this.driver.worldRankingSeenBy(this.member)).nickname, null);
});

Then(
  'its player sees the reason, the facts, the rule applied, that a person decided it and how to appeal the next time they open the app',
  async function (this: GameWorld) {
    assert.ok(this.member, 'The scenario reported no world nickname');
    const [notice] = await this.driver.moderationNoticesOn(this.member);
    assert.ok(notice, `${this.member} sees no decision on their world nickname`);
    assert.equal(notice.about, 'nickname');
    assert.equal(notice.outcome, 'withdrawn');
    assert.ok(notice.facts, 'The notice gives no facts');
    assert.ok(notice.rule && notice.byAPerson && notice.howToAppeal);
  },
);

Given(
  "the player answered today's classic dilemma in the league {string} without predicting the world",
  async function (this: GameWorld, name: string) {
    await this.driver.leagueOf({ name, founder: this.player, members: [] });
    await this.driver.answerTheLeagueDay(this.player, name, 'classic');
  },
);

Given(
  "the player answered today's classic dilemma in the league {string}",
  async function (this: GameWorld, name: string) {
    await this.driver.leagueOf({ name, founder: this.player, members: [] });
    await this.driver.answerTheLeagueDay(this.player, name, 'classic');
  },
);

Given(
  'then predicted how the world will split it, scoring {int} points',
  async function (this: GameWorld, points: number) {
    // The league answer votes the second option.
    await this.driver.predictTheWorldAfterTheLeague(this.player, ALL_TO_THE_SECOND);
    await this.driver.worldSplitOfToday('classic', 100 - points);
  },
);

Then('the player has no points of today in the world ranking', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.worldPointsKeptOf(this.player), []);
});

When("the player answers today's classic dilemma in the league", async function (this: GameWorld) {
  await this.driver.answerTheLeagueDay(this.player, undefined, 'classic');
});

Then(
  'the player is offered to predict how the world will split it',
  async function (this: GameWorld) {
    assert.equal(await this.driver.worldPredictionOfferedTo(this.player), true);
  },
);

Given('saw how the world voted it', async function (this: GameWorld) {
  assert.equal((await this.driver.dailyResultSeenBy(this.player))?.shown, true);
});

Then(
  'the player can no longer predict how the world will split it',
  async function (this: GameWorld) {
    assert.equal(await this.driver.canPredictTheWorldAfterTheLeague(this.player), false);
  },
);

Then('the player is no longer in the world ranking', async function (this: GameWorld) {
  assert.equal((await this.driver.worldRankingSeenBy(this.player)).players, 0);
});

When('the player asks for a copy of their data', async function (this: GameWorld) {
  this.personalData = await this.driver.personalDataOf(this.player);
});

Then(
  'the copy has the points of each day, each week, the world nickname and the avatar',
  function (this: GameWorld) {
    const { worldRanking } = (this.personalData?.dilemmas ?? {}) as {
      readonly worldRanking?: {
        readonly points: readonly { readonly points: number }[];
        readonly weeks: readonly { readonly ambience: string; readonly points: number }[];
        readonly nickname: unknown;
      } | null;
    };
    assert.ok(worldRanking, 'The copy has no world ranking');
    assert.equal(
      worldRanking.points.reduce((total, { points }) => total + points, 0),
      120,
    );
    assert.deepEqual(
      worldRanking.weeks.map(({ ambience, points }) => ({ ambience, points })),
      [{ ambience: 'classic', points: 120 }],
    );
    // The player chose none: the copy says so.
    assert.ok('nickname' in worldRanking);
  },
);
