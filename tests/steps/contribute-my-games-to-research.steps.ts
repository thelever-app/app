import { Given, Then, When } from '@cucumber/cucumber';
import type { ResearchEvent } from '@thelever-app/research';
import assert from 'node:assert/strict';
import type { DatasetConsent } from '../support/driver.ts';
import { SOMEONE, type GameWorld } from '../support/world.ts';
import { pickTheDilemmasWithTheGap, positionOfTheDilemmaAbout } from './decision-phase.steps.ts';
import { createsADilemma } from './my-dilemmas.steps.ts';
import { toTheCookieConsent } from './research-consent.steps.ts';

const HOUR = 60 * 60;
const ADULT_AGE = 30;
const THE_THREE = ['Ana', 'Luis', 'Marta'] as const;
const ANOTHER_LEAGUE = 'Los del trabajo';
const A_DILEMMA = 'Test dilemma voted alone';
const WORLD_PREDICTION = [70, 30] as const;

type EventOf<Kind extends ResearchEvent['kind']> = Extract<ResearchEvent, { kind: Kind }>;

async function eventsOf<Kind extends ResearchEvent['kind']>(
  world: GameWorld,
  kind: Kind,
): Promise<EventOf<Kind>[]> {
  const dataset = await world.driver.dataset();
  return dataset.filter((event): event is EventOf<Kind> => event.kind === kind);
}

/** The research records of a player who has given the research consent, one at least. */
async function recordsOf(world: GameWorld, player: string) {
  const researchId = await world.driver.researchIdOf(player);
  assert.ok(researchId, `${player} has no research id`);
  const records = (await world.driver.dataset()).filter(
    (event) => 'researchId' in event && event.researchId === researchId,
  );
  assert.ok(records.length > 0, `The dataset has nothing of ${player}`);
  return records as Extract<ResearchEvent, { researchId: string }>[];
}

async function recordsOfKind<Kind extends ResearchEvent['kind']>(
  world: GameWorld,
  player: string,
  kind: Kind,
): Promise<EventOf<Kind>[]> {
  const records: readonly ResearchEvent[] = await recordsOf(world, player);
  return records.filter((event): event is EventOf<Kind> => event.kind === kind);
}

/** Neither under their research id nor by anything that names them. */
async function nothingOf(world: GameWorld, player: string): Promise<void> {
  const dataset = await world.driver.dataset();
  const researchId = await world.driver.researchIdOf(player);
  const written = JSON.stringify(dataset);
  for (const name of await world.driver.whatNames(player)) {
    assert.ok(!written.includes(name), `The dataset has "${name}", of ${player}`);
  }
  if (researchId) assert.ok(!written.includes(researchId), `The dataset has ${player}`);
}

async function theOnlyGame(world: GameWorld): Promise<EventOf<'game-played'>> {
  const [game, ...others] = await eventsOf(world, 'game-played');
  assert.ok(game, 'The dataset has no game');
  assert.equal(others.length, 0, 'The dataset has more than one game');
  return game;
}

/**
 * The hours pass since what was played closed, with what the scenario says happened an hour later,
 * and the scheduled job runs, as it does every hour.
 */
async function hoursPassSinceClosing(world: GameWorld, hours: number): Promise<void> {
  assert.ok(world.closeWhatWasPlayed, 'The scenario closes nothing');
  for (const step of world.beforeClosing) await step();
  await world.closeWhatWasPlayed();
  await world.driver.runTheHourlyJob();
  await world.driver.letTimePass(HOUR);
  for (const step of world.anHourAfterClosing) await step();
  await world.driver.runTheHourlyJob();
  await world.driver.letTimePass((hours - 1) * HOUR);
  await world.driver.runTheHourlyJob();
}

async function gives(world: GameWorld, player: string): Promise<void> {
  await world.driver.gaveDatasetConsents(player, ['research']);
}

async function withdraws(world: GameWorld, player: string): Promise<void> {
  world.researchIdBefore = await world.driver.researchIdOf(player);
  await world.driver.gaveDatasetConsents(player, []);
}

// Who plays, and who has given the research consent

Given('the three are 18 or older', async function (this: GameWorld) {
  for (const player of THE_THREE) await this.driver.declaredAgeOnTheDevice(player, ADULT_AGE);
});

Given(
  '{string} was {int} when she played',
  async function (this: GameWorld, player: string, age: number) {
    await this.driver.declaredAgeOnTheDevice(player, age);
  },
);

Given(
  '{string} and {string} have given the research consent',
  async function (this: GameWorld, first: string, second: string) {
    for (const player of [first, second]) await gives(this, player);
  },
);

Given(
  '{string} had given the research consent before the game',
  async function (this: GameWorld, player: string) {
    await gives(this, player);
  },
);

Given(
  '{string} gives the research consent one hour after the room closed',
  function (this: GameWorld, player: string) {
    this.anHourAfterClosing.push(() => gives(this, player));
  },
);

Given(
  '{string} withdraws the research consent one hour after the room closed',
  function (this: GameWorld, player: string) {
    this.anHourAfterClosing.push(() => withdraws(this, player));
  },
);

// A game in a room

Given('they have played a game of {int} dilemmas', function (this: GameWorld, count: number) {
  this.dilemmaCount = count;
  this.reactions.set(
    1,
    this.present().map((player) => ({ player, to: null, emoji: '😮' })),
  );
  this.requestEnd();
});

Given('the room has closed', function (this: GameWorld) {
  this.closeWhatWasPlayed = async () => {
    await this.endIfRequested();
    const host = this.present()[0]!;
    this.whatOpensIt = [
      ...(await this.driver.whatOpensWhatWasPlayed()),
      await this.driver.roomCodeSeenBy(host),
    ];
    for (const player of this.present()) {
      await this.driver.leave(player);
      this.away.add(player);
    }
  };
});

Given(
  '{string} has played a game in another room that has closed too',
  function (this: GameWorld, player: string) {
    this.anHourAfterClosing.push(() => this.driver.playAGameInARoomThatCloses(player));
  },
);

Given(
  '{string} predicted the vote of {string} and reacted to her',
  function (this: GameWorld, player: string, about: string) {
    // Everyone predicts the vote of the others unless their plan says otherwise.
    for (const position of [1, 2, 3]) {
      this.reactions.set(position, [{ player, to: about, emoji: '😮' }]);
    }
  },
);

Given(
  '{string} was the person in the gap of the second dilemma',
  async function (this: GameWorld, person: string) {
    await pickTheDilemmasWithTheGap(this);
    this.position = await positionOfTheDilemmaAbout(this, person);
    // The person in the gap casts no vote to react to.
    this.reactions.delete(this.position);
  },
);

Given(
  '{string} ran out of time in the first dilemma',
  async function (this: GameWorld, player: string) {
    await this.game();
    for (const other of this.present()) if (other !== player) await this.driver.answer(other);
    await this.driver.runOutRound();
  },
);

Given(
  '{string} liked the first dilemma in its reveal',
  async function (this: GameWorld, player: string) {
    await this.toRevealOf(1);
    await this.driver.like(player);
    this.dilemmaId = (await this.driver.dilemmasOfTheGame())[0]!;
  },
);

Given(
  'the third dilemma of the game was a private dilemma of {string}',
  async function (this: GameWorld, creator: string) {
    const round = 3;
    const dilemmaId = await createsADilemma(this, creator);
    assert.ok(await this.driver.tryToSetRound(creator, round, { origin: 'specific' }));
    assert.ok(await this.driver.chooseRoundDilemma(creator, round, dilemmaId, 'mine'));
    await this.game();
    this.privateText = await this.driver.textKeptFor(await this.driver.positionChosenBy(creator));
  },
);

Given('the players played a rematch before the room closed', function (this: GameWorld) {
  this.beforeClosing.push(() => this.playTheRematch());
});

Given('the first try to delete the game data of the room fails', async function (this: GameWorld) {
  await this.driver.theNextDeletionOfARoomFails();
});

When(
  /^(\d+) hours have passed since (?:the room|both rooms|the sent game|that day) closed(?: for the league| for both leagues)?$/,
  async function (this: GameWorld, hours: string) {
    await hoursPassSinceClosing(this, Number(hours));
  },
);

When('the next try deletes the game data of the room', async function (this: GameWorld) {
  await this.driver.letTimePass(HOUR);
  await this.driver.runTheHourlyJob();
  assert.equal(await this.driver.isGameDataKept(), false);
  // Whatever run comes after finds nothing to take to the dataset.
  await this.driver.letTimePass(HOUR);
  await this.driver.runTheHourlyJob();
});

Then('the dataset has nothing of that game', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.dataset(), []);
});

Then('the game data of the room are still kept', async function (this: GameWorld) {
  assert.equal(await this.driver.isGameDataKept(), true);
});

Then('the game data of the room are deleted', async function (this: GameWorld) {
  assert.equal(await this.driver.isGameDataKept(), false);
});

Then('the dataset has nothing of {string}', async function (this: GameWorld, player: string) {
  await nothingOf(this, player);
});

/** Their vote of each of the three dilemmas, once. */
async function votesOfTheThreeDilemmas(world: GameWorld, player: string) {
  const votes = await recordsOfKind(world, player, 'vote-cast');
  assert.deepEqual(votes.map(({ position }) => position).sort(), [0, 1, 2]);
  for (const { vote } of votes) assert.deepEqual(vote, { given: true, option: 0 });
  return votes;
}

Then(
  'the dataset has the votes, predictions, reactions and response times of {string} and {string} in that game',
  async function (this: GameWorld, first: string, second: string) {
    for (const [player, other] of [
      [first, second],
      [second, first],
    ] as const) {
      for (const { responseMs } of await votesOfTheThreeDilemmas(this, player)) {
        assert.equal(typeof responseMs, 'number');
      }
      // One in each dilemma about the other: what they predicted of who is outside does not enter.
      const about = await this.driver.researchIdOf(other);
      const predictions = await recordsOfKind(this, player, 'prediction-made');
      assert.deepEqual(
        predictions.map(({ prediction }) => prediction),
        [0, 1, 2].map(() => ({ of: 'vote', about, option: 0 })),
      );
      const reactions = await recordsOfKind(this, player, 'reaction-made');
      assert.deepEqual(
        reactions.map(({ position, emoji, to }) => ({ position, emoji, to })),
        [{ position: 0, emoji: '😮', to: { kind: 'dilemma' } }],
      );
    }
  },
);

Then(
  'the dataset has the votes of {string} in that game',
  async function (this: GameWorld, player: string) {
    await votesOfTheThreeDilemmas(this, player);
  },
);

Then(
  'the dataset has the votes of {string} in that game only once',
  async function (this: GameWorld, player: string) {
    await votesOfTheThreeDilemmas(this, player);
    await theOnlyGame(this);
  },
);

Then(
  'that game is in the dataset with {int} players, {int} of them outside the dataset',
  async function (this: GameWorld, players: number, outside: number) {
    const game = await theOnlyGame(this);
    assert.equal(game.players, players);
    assert.equal(game.playersOutside, outside);
  },
);

Then(
  'the research records of {string} carry no nickname, avatar, identifier of her device or her account, email, IP address or region',
  async function (this: GameWorld, player: string) {
    this.player = player;
    const written = JSON.stringify(await recordsOf(this, player));
    for (const name of await this.driver.whatNames(player)) {
      assert.ok(!written.includes(name), `The records of ${player} carry "${name}"`);
    }
    assert.doesNotMatch(written, /"(nickname|avatar|identity|playerId|email|ip|region|country)"/i);
  },
);

Then(
  'they carry the date and the part of the day of the game, not the time',
  async function (this: GameWorld) {
    const records = await recordsOf(this, this.player);
    for (const { date, partOfDay } of records) {
      assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(partOfDay, 'morning');
    }
    assert.doesNotMatch(JSON.stringify(records), /\d{2}:\d{2}/);
  },
);

/** Neither the game nor what the player did in it leads to what the group opened with a link. */
async function nothingOpensIt(world: GameWorld): Promise<void> {
  const written = JSON.stringify(await world.driver.dataset());
  assert.ok(world.whatOpensIt.length > 0, 'The scenario kept nothing that opens what was played');
  for (const identifier of world.whatOpensIt) {
    assert.ok(!written.includes(identifier), `The dataset carries "${identifier}"`);
  }
}

Then('they carry no identifier that opens the room', async function (this: GameWorld) {
  await nothingOpensIt(this);
});

Then(
  'the research records of {string} carry no identifier that opens the sent game',
  async function (this: GameWorld, player: string) {
    await recordsOf(this, player);
    await nothingOpensIt(this);
  },
);

Then(
  'the research records of {string} in both games carry the same research id',
  async function (this: GameWorld, player: string) {
    this.player = player;
    const votes = await eventsOf(this, 'vote-cast');
    assert.equal(new Set(votes.map(({ game }) => game)).size, 2);
    assert.deepEqual(
      [...new Set(votes.map(({ researchId }) => researchId))],
      [await this.driver.researchIdOf(player)],
    );
  },
);

Then(
  'that research id is not the identifier of her device or her account',
  async function (this: GameWorld) {
    const researchId = await this.driver.researchIdOf(this.player);
    assert.ok(researchId && !(await this.driver.whatNames(this.player)).includes(researchId));
  },
);

Then(
  'the research records of {string} carry the version of the research consent she has given',
  async function (this: GameWorld, player: string) {
    const { research } = await this.driver.datasetConsentsOf(player);
    for (const { consent } of await recordsOf(this, player)) {
      assert.equal(consent.onEntering, research);
    }
  },
);

Then(
  'the dataset has no prediction or reaction of {string} about {string}',
  async function (this: GameWorld, player: string, about: string) {
    // Only who is outside could be in them: nobody else has given the research consent.
    assert.deepEqual(await recordsOfKind(this, player, 'prediction-made'), []);
    assert.deepEqual(await recordsOfKind(this, player, 'reaction-made'), []);
    await nothingOf(this, about);
  },
);

Then(
  'the second dilemma is in the dataset with a member of the group outside the dataset in the gap',
  async function (this: GameWorld) {
    const dilemmas = await eventsOf(this, 'dilemma-played');
    const dilemma = dilemmas.find(({ position }) => position + 1 === this.position);
    assert.deepEqual(dilemma?.gap, { researchId: null });
  },
);

Then(
  'the dataset has that {string} did not vote the first dilemma because she ran out of time',
  async function (this: GameWorld, player: string) {
    const votes = await recordsOfKind(this, player, 'vote-cast');
    const first = votes.find(({ position }) => position === 0);
    assert.deepEqual(first?.vote, { given: false, reason: 'not-answered' });
    const [dilemma] = await eventsOf(this, 'dilemma-played');
    assert.equal(dilemma?.position, 0);
    assert.equal(dilemma.revealedBy, 'time');
  },
);

Then(
  'the dataset has the like of {string} to the first dilemma',
  async function (this: GameWorld, player: string) {
    const likes = await recordsOfKind(this, player, 'dilemma-liked');
    assert.deepEqual(
      likes.map(({ dilemma }) => dilemma.id),
      [this.dilemmaId],
    );
  },
);

Then(
  'the dataset has the vote of {string} on the third dilemma with the identifier of that dilemma',
  async function (this: GameWorld, player: string) {
    const votes = await recordsOfKind(this, player, 'vote-cast');
    assert.equal(votes.filter(({ dilemma }) => dilemma.id === this.dilemmaId).length, 1);
    const played = await eventsOf(this, 'dilemma-played');
    assert.deepEqual(
      played.filter((dilemma) => dilemma.private).map(({ dilemma }) => dilemma.id),
      [this.dilemmaId],
    );
  },
);

Then('the dataset does not have the text of that dilemma', async function (this: GameWorld) {
  assert.ok(this.privateText, 'The scenario kept no text');
  assert.ok(!JSON.stringify(await this.driver.dataset()).includes(this.privateText));
});

Then(
  'the dataset has two games of the same room, the first and the second',
  async function (this: GameWorld) {
    const games = await eventsOf(this, 'game-played');
    assert.deepEqual(games.map(({ orderInSession }) => orderInSession).sort(), [1, 2]);
    assert.equal(new Set(games.map(({ game }) => game)).size, 2);
    const [session, ...others] = new Set(games.map((game) => game.session));
    assert.ok(session, 'The games say no room');
    assert.deepEqual(others, []);
  },
);

// A sent game

Given(
  'a sent game of {string} with members {string}, {string} and {string}',
  async function (this: GameWorld, sender: string, first: string, second: string, third: string) {
    const members = [first, second, third].filter((member) => member !== sender);
    this.setUpSentGame({ sender, members, deadlineHours: 24 });
    // Each one on a device of their own, by their name.
    for (const member of members) this.memberDevices.set(member, member);
    await this.sentGame();
    for (const member of members) await this.claimed(member);
  },
);

Given('the three have answered it', async function (this: GameWorld) {
  for (const member of THE_THREE) await this.driver.answerSentDilemmas(this.deviceOf(member));
  // Which closes it: nobody is left to answer.
  this.closeWhatWasPlayed = async () => {
    assert.equal(await this.driver.sentGameClosed(), true);
    this.whatOpensIt = await this.driver.whatOpensWhatWasPlayed();
  };
});

/** Their votes and what they predicted of each other in what was played there. */
async function votesAndPredictionsOf(
  world: GameWorld,
  players: readonly [string, string],
  playedIn: EventOf<'game-played'>['playedIn'],
): Promise<void> {
  const { game, playedIn: where } = await theOnlyGame(world);
  assert.equal(where, playedIn);
  for (const [player, other] of [players, [players[1], players[0]]] as const) {
    const votes = await recordsOfKind(world, player, 'vote-cast');
    assert.ok(votes.length > 0, `The dataset has no vote of ${player}`);
    for (const vote of votes) {
      assert.equal(vote.game, game);
      assert.equal(vote.vote.given, true);
    }
    const about = await world.driver.researchIdOf(other);
    const predictions = await recordsOfKind(world, player, 'prediction-made');
    assert.ok(predictions.length > 0, `The dataset has no prediction of ${player}`);
    for (const { prediction } of predictions) {
      assert.ok(prediction.of === 'vote' && prediction.about === about);
    }
  }
}

Then(
  'the dataset has the votes and predictions of {string} and {string} in that sent game',
  async function (this: GameWorld, first: string, second: string) {
    await votesAndPredictionsOf(this, [first, second], 'sent-game');
  },
);

Then('the answers of the sent game are deleted', async function (this: GameWorld) {
  assert.equal((await this.driver.whatIsKeptOfTheSentGame()).game, false);
});

// The day of a league

Given(
  'a league with members {string}, {string} and {string}',
  async function (this: GameWorld, founder: string, second: string, third: string) {
    await this.driver.scheduleTheDailyDilemmas();
    this.leagueName = 'Los del barrio';
    await this.driver.leagueOf({ name: this.leagueName, founder, members: [second, third] });
  },
);

Given('the three have voted the daily dilemma of a day', function (this: GameWorld) {
  this.beforeClosing.push(async () => {
    for (const member of THE_THREE) await this.driver.answerTheLeagueDay(member, this.leagueName);
  });
});

Given('that day has closed for the league', function (this: GameWorld) {
  this.closeWhatWasPlayed = () => this.driver.untilTheLeagueDayCloses();
});

Given(
  '{string} is a member of another league that played the same day',
  async function (this: GameWorld, member: string) {
    await this.driver.leagueOf({ name: ANOTHER_LEAGUE, founder: 'Pedro', members: [member] });
    this.beforeClosing.push(async () => {
      for (const one of ['Pedro', member]) {
        await this.driver.answerTheLeagueDay(one, ANOTHER_LEAGUE);
      }
    });
  },
);

Given(
  '{string} leaves the league one hour after that day closed',
  function (this: GameWorld, member: string) {
    this.anHourAfterClosing.push(() => this.driver.leaveTheLeague(member));
  },
);

Then(
  'the dataset has the votes and predictions of {string} and {string} that day in that league',
  async function (this: GameWorld, first: string, second: string) {
    await votesAndPredictionsOf(this, [first, second], 'league');
  },
);

Then('the answers of that day are deleted from the league', async function (this: GameWorld) {
  for (const member of THE_THREE) {
    assert.equal(await this.driver.leagueAnswerKeptOf(member), false, member);
  }
});

Then(
  'the dataset has the vote of {string} that day once in each league',
  async function (this: GameWorld, player: string) {
    const games = await eventsOf(this, 'game-played');
    assert.deepEqual(
      games.map(({ playedIn }) => playedIn),
      ['league', 'league'],
    );
    const votes = await recordsOfKind(this, player, 'vote-cast');
    assert.deepEqual(votes.map(({ game }) => game).sort(), games.map(({ game }) => game).sort());
    // Given alone in neither: each one is the vote of a group.
    assert.deepEqual(await eventsOf(this, 'dilemma-voted-alone'), []);
  },
);

Then(
  'the dataset has nothing of {string} that day in that league',
  async function (this: GameWorld, player: string) {
    await nothingOf(this, player);
  },
);

// Votes given alone

Given('an adult player who has given the research consent', async function (this: GameWorld) {
  await this.driver.finishFirstAccess(this.player);
  await gives(this, this.player);
});

Given('an adult player who has not given the research consent', async function (this: GameWorld) {
  await this.driver.finishFirstAccess(this.player);
});

Given('a player of {int}', async function (this: GameWorld, age: number) {
  await this.declaredAge(age);
});

When(
  'the player votes the daily dilemma alone predicting how the world will split',
  async function (this: GameWorld) {
    await this.driver.scheduleTheDailyDilemmas();
    await this.driver.voteTheDailyDilemma(this.player, {
      worldPrediction: WORLD_PREDICTION,
      option: 1,
    });
  },
);

Given(
  'the player has voted the daily dilemma alone from its link',
  async function (this: GameWorld) {
    await this.driver.scheduleTheDailyDilemmas();
    this.dailyDilemmaVotedFromItsLink = await this.driver.dailyDilemmaOfToday('classic');
    await this.driver.voteTheDailyDilemmaFromItsLink(this.player);
  },
);

Then('the dataset has that vote only once', async function (this: GameWorld) {
  const vote = await theOnlyVoteAlone(this);
  assert.equal(vote.votedFrom, 'link');
  assert.equal(vote.dilemma.id, this.dailyDilemmaVotedFromItsLink);
});

When('the player votes the daily dilemma alone', async function (this: GameWorld) {
  // Scheduled once: again, the world would have no votes.
  if (!this.dailyDilemmaVotedFromItsLink) await this.driver.scheduleTheDailyDilemmas();
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
});

When('the player votes a dilemma alone from its link', async function (this: GameWorld) {
  this.dilemmaId = await this.driver.catalogDilemmaNamed(A_DILEMMA);
  await this.driver.voteAlone(A_DILEMMA, this.player);
});

When('the player votes a dilemma alone from the catalog', async function (this: GameWorld) {
  this.dilemmaId = await this.driver.catalogDilemmaNamed(A_DILEMMA);
  assert.ok(await this.driver.voteAloneFromTheCatalog(this.player, this.dilemmaId));
});

async function theOnlyVoteAlone(world: GameWorld): Promise<EventOf<'dilemma-voted-alone'>> {
  const [vote, ...others] = await recordsOfKind(world, world.player, 'dilemma-voted-alone');
  assert.ok(vote, 'The dataset has no vote given alone');
  assert.deepEqual(others, []);
  assert.equal((await world.driver.dataset()).length, 1);
  return vote;
}

Then(
  'the dataset has that vote as given alone in the daily dilemma, with that prediction',
  async function (this: GameWorld) {
    const { votedFrom, option, worldPrediction } = await theOnlyVoteAlone(this);
    assert.equal(votedFrom, 'daily');
    assert.equal(option, 1);
    assert.deepEqual(
      worldPrediction,
      WORLD_PREDICTION.map((percentage, at) => ({ option: at, percentage })),
    );
  },
);

Then(
  /^the dataset has that vote as given alone from (its link|the catalog), without a prediction$/,
  async function (this: GameWorld, place: string) {
    const vote = await theOnlyVoteAlone(this);
    assert.equal(vote.votedFrom, place === 'its link' ? 'link' : 'catalog');
    assert.equal(vote.dilemma.id, this.dilemmaId);
    assert.equal(vote.option, 0);
    assert.equal(vote.worldPrediction, null);
  },
);

Then('the dataset has no vote given alone', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.dataset(), []);
});

// Taking the games out

/** A game of the player in a room of their own enters the dataset. */
async function aGameEnters(world: GameWorld, player: string): Promise<void> {
  await world.driver.playAGameInARoomThatCloses(player);
  await world.driver.letTimePass(24 * HOUR);
  await world.driver.runTheHourlyJob();
  await recordsOf(world, player);
}

Given(
  'the dataset has research records of {string}',
  async function (this: GameWorld, player: string) {
    await aGameEnters(this, player);
  },
);

When('{string} withdraws the research consent', async function (this: GameWorld, player: string) {
  await withdraws(this, player);
});

Given(
  '{string} has withdrawn the research consent',
  async function (this: GameWorld, player: string) {
    await withdraws(this, player);
  },
);

When(
  '{string} requests the deletion of her data',
  async function (this: GameWorld, player: string) {
    this.researchIdBefore = await this.driver.researchIdOf(player);
    await this.driver.requestDataDeletion(player);
    await this.driver.runTheDeletionJob();
  },
);

Then(
  'the research records of {string} are deleted within one month',
  async function (this: GameWorld, player: string) {
    assert.ok(this.researchIdBefore, `${player} had no research id`);
    await this.driver.letTimePass(HOUR);
    await this.driver.runTheHourlyJob();
    // Nobody else played those games with the research consent, so nothing of them stays.
    assert.deepEqual(await this.driver.dataset(), []);
  },
);

When('{string} gives the research consent again', async function (this: GameWorld, player: string) {
  await gives(this, player);
});

When('a game of {string} enters the dataset', async function (this: GameWorld, player: string) {
  this.player = player;
  await aGameEnters(this, player);
});

Then(
  'its research records carry a research id different from the one {string} had before',
  async function (this: GameWorld, player: string) {
    assert.ok(this.researchIdBefore, `${player} had no research id before`);
    await recordsOf(this, player);
    assert.notEqual(await this.driver.researchIdOf(player), this.researchIdBefore);
    const written = JSON.stringify(await this.driver.dataset());
    assert.ok(!written.includes(this.researchIdBefore), 'The dataset still has the one before');
  },
);

// The consent counters

/** The moments an answer is counted at, as the scenarios name them. */
const MOMENTS: Readonly<Record<string, string>> = {
  'in the first access': 'first-access',
  'when opening the app': 'app-open',
  'at the reminder': 'reminder',
  'in the settings': 'settings',
};
const OUTCOMES: Readonly<Record<string, string>> = {
  given: 'given',
  'not given': 'not-given',
  withdrawn: 'withdrawn',
};

Given('an adult player who uses the app in Spanish', async function (this: GameWorld) {
  // Each answer brings the player on to the moment it is given at; the driver answers in Spanish.
  await toTheCookieConsent(this);
});

Given('an adult player who objects to product analytics', async function (this: GameWorld) {
  await this.driver.finishFirstAccessBeforeTheResearchQuestion(this.player);
  await this.driver.objectToProductAnalytics(this.player);
});

async function answersInTheFirstAccess(
  world: GameWorld,
  given: readonly DatasetConsent[],
): Promise<void> {
  await world.driver.answerCookieConsent(world.player);
  await world.driver.answerResearchQuestion(world.player, given);
}

When(
  /^the player (gives|continues without giving) the research consent in the first access$/,
  async function (this: GameWorld, answer: string) {
    await answersInTheFirstAccess(this, answer === 'gives' ? ['research'] : []);
  },
);

When(
  'the player gives the research consent and the commercial licence consent in the first access',
  async function (this: GameWorld) {
    await answersInTheFirstAccess(this, ['research', 'commercial-licence']);
  },
);

When(
  /^the player (gives|continues without giving) the research consent when opening the app$/,
  async function (this: GameWorld, answer: string) {
    await this.driver.answerCookieConsent(this.player);
    await this.driver.openApp(this.player);
    await this.driver.answerResearchQuestion(this.player, answer === 'gives' ? ['research'] : []);
  },
);

/** The end of a game shows the player the reminder of the research consent. */
async function seesTheReminder(world: GameWorld): Promise<void> {
  await world.driver.answerCookieConsent(world.player);
  await world.isInTheRoom(world.player);
  await world.isInTheRoom(SOMEONE.anotherPlayer);
  await world.driver.adultNeverAskedTheResearchQuestion(world.player);
  world.requestEnd();
  await world.endIfRequested();
  assert.ok(await world.driver.researchReminderSeenBy(world.player), 'There is no reminder');
}

When('the player gives the research consent at the reminder', async function (this: GameWorld) {
  await seesTheReminder(this);
  await this.driver.openResearchReminder(this.player);
  await this.driver.answerResearchQuestion(this.player, ['research']);
});

When(
  'the player closes the reminder of the research consent at the reminder',
  async function (this: GameWorld) {
    await seesTheReminder(this);
    await this.driver.closeResearchReminder(this.player);
  },
);

Then(
  /^the consent counters count one research consent (given|not given|withdrawn) (in the first access|when opening the app|at the reminder|in the settings) in Spanish$/,
  async function (this: GameWorld, outcome: string, moment: string) {
    const counts = await this.driver.consentCounts();
    assert.deepEqual(
      counts.filter((count) => count.consent === 'research' && count.outcome === OUTCOMES[outcome]),
      [
        {
          consent: 'research',
          outcome: OUTCOMES[outcome],
          moment: MOMENTS[moment],
          language: 'es',
        },
      ],
    );
  },
);

Then('the count carries nothing that identifies the player', async function (this: GameWorld) {
  const written = JSON.stringify(await this.driver.consentCounts());
  for (const name of await this.driver.whatNames(this.player)) {
    assert.ok(!written.includes(name), `The count carries "${name}"`);
  }
  const researchId = await this.driver.researchIdOf(this.player);
  assert.ok(!researchId || !written.includes(researchId), 'The count carries the research id');
});

Then(
  'the consent counters count one research consent given and one commercial licence consent given in the first access in Spanish',
  async function (this: GameWorld) {
    const given = { outcome: 'given', moment: 'first-access', language: 'es' };
    assert.deepEqual(await this.driver.consentCounts(), [
      { consent: 'research', ...given },
      { consent: 'commercial-licence', ...given },
    ]);
  },
);

Then('the consent counters count nothing', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.consentCounts(), []);
});
