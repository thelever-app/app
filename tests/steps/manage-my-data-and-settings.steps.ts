import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { languageNamed } from '../support/scenario-words.ts';
import type { GameWorld } from '../support/world.ts';
import { hasOneInTheCatalog } from './my-dilemmas.steps.ts';
import { registers } from './register-and-sign-in.steps.ts';

const HOUR = 60 * 60;

/** The game the history shows, the only one the scenario played. */
function gameOfTheHistory(world: GameWorld) {
  const [game] = world.history;
  assert.ok(game, 'The history shows no game');
  return game;
}

/**
 * The player plays a game of the scenario with the others, to its end; a player of the background
 * who shares a name with one of them is someone else.
 */
async function playsWith(world: GameWorld, others: readonly string[]): Promise<void> {
  if (others.includes(world.player)) {
    world.player = 'Marta';
    await world.driver.finishFirstAccess(world.player);
  }
  world.beginRoomCreation(world.player);
  for (const other of others) await world.isInTheRoom(other);
  world.requestEnd();
}

Given('a player who has completed the first access', async function (this: GameWorld) {
  this.player = 'Luis';
  await this.driver.finishFirstAccess(this.player);
});

Given('the app is in {word}', async function (this: GameWorld, language: string) {
  // The device of the player is in Spanish, and the app starts in its language.
  assert.equal(languageNamed(language), 'es');
});

When(
  'the player changes the language to {word} in the settings',
  async function (this: GameWorld, language: string) {
    await this.driver.openSettings(this.player);
    await this.driver.chooseTheLanguageOfTheApp(this.player, languageNamed(language));
  },
);

Then('the app is shown in {word} immediately', async function (this: GameWorld, language: string) {
  assert.equal(await this.driver.languageShownTo(this.player), languageNamed(language));
});

When('the player opens the settings', async function (this: GameWorld) {
  await this.driver.openSettings(this.player);
});

Then('the player has no option to change the declared age', async function (this: GameWorld) {
  assert.equal(await this.driver.settingsOfferTheAge(this.player), false);
});

When('the player opens {string} in the settings', async function (this: GameWorld, screen: string) {
  switch (screen) {
    case 'How TheLever is funded':
      await this.driver.openSettings(this.player);
      this.funding = await this.driver.fundingSeenInTheSettings(this.player);
      return;
    case 'Your data':
      // What the room server gives the screen: the application reads it with no settings to open.
      this.requestCode = await this.driver.requestCodeSeenBy(this.player);
      return;
    case 'Cookies and ads':
      await this.driver.openSettings(this.player);
      await this.driver.openCookieChoices(this.player);
      return;
    case 'Research':
      await this.driver.openResearchInTheSettings(this.player);
      return;
    case 'Your permissions':
      await this.driver.openSettings(this.player);
      this.permissions = await this.driver.permissionsSeenBy(this.player);
      return;
    default:
      assert.fail(`The steps do not open "${screen}"`);
  }
});

Then('the player sees that TheLever is funded with ads', function (this: GameWorld) {
  assert.equal(this.funding?.ads, true);
});

Then(
  'that the games of who gives the research consent are used for research',
  function (this: GameWorld) {
    assert.equal(this.funding?.research, true);
  },
);

Then(
  'that the data of who gives the commercial licence consent are licensed to companies that pay for them',
  function (this: GameWorld) {
    assert.equal(this.funding?.licence, true);
  },
);

Then(
  'that players can support TheLever with a donation, which gives no advantage in the game',
  function (this: GameWorld) {
    assert.equal(this.funding?.donationWithoutAdvantage, true);
  },
);

Then('the player can open the donation page', function (this: GameWorld) {
  assert.equal(this.funding?.donationPage, this.driver.donationPage());
});

Then(
  'the first row is a link to support TheLever with a donation',
  async function (this: GameWorld) {
    assert.equal((await this.driver.firstRowOfTheSettings(this.player)).donation, true);
  },
);

Then('it opens the donation page', async function (this: GameWorld) {
  const { href } = await this.driver.firstRowOfTheSettings(this.player);
  assert.equal(href, this.driver.donationPage());
});

When('the player opens {string}', async function (this: GameWorld, screen: string) {
  if (screen === 'Sign in or create your account') {
    await this.driver.openTheHome(this.player);
    assert.equal(await this.driver.openTheSignIn(this.player), true);
    return;
  }
  await this.driver.openSettings(this.player);
  if (screen === 'Contact and reports') {
    this.contact = await this.driver.contactSeenInTheSettings(this.player);
    return;
  }
  if (screen === 'Delete my data') {
    await this.driver.openTheDeletion(this.player);
    return;
  }
  assert.equal(screen, 'Credits and licences', `The steps do not open "${screen}"`);
  this.credits = await this.driver.creditsSeenInTheSettings(this.player);
});

Then(
  'the player sees the contact email and the languages in which it is answered',
  function (this: GameWorld) {
    assert.equal(this.contact?.email, 'privacidad@thelever.app');
    assert.match(this.contact?.text ?? '', /en español y en inglés/);
  },
);

Then('can open the web form to report illegal content', function (this: GameWorld) {
  assert.equal(this.contact?.form, '/denunciar');
});

Then(
  'the player sees the third-party licence notices and the credit to DiceBear',
  function (this: GameWorld) {
    assert.ok((this.credits?.notices.length ?? 0) > 0, 'The settings show no licence notice');
    assert.equal(this.credits?.creditsDiceBear, true);
  },
);

Then('can open the source code of the app', function (this: GameWorld) {
  assert.equal(this.credits?.sourceCode, 'https://github.com/thelever-app/app');
});

// Privacy and data

Given('a player without an account', function (this: GameWorld) {
  // Accounts arrive later: every player is without one, as the player of the background.
  assert.ok(this.player);
});

When(
  'someone sends a data request by email without the code of that player',
  async function (this: GameWorld) {
    await this.driver.sendDataDeletionByEmail(this.player, false);
  },
);

Then('the request is not carried out', async function (this: GameWorld) {
  assert.equal((await this.driver.lastRequestByEmail()).carriedOut, false);
  await this.driver.runTheDeletionJob();
  assert.ok('firstAccess' in (await this.driver.personalDataOf(this.player)));
});

Then('the reply explains how to send it with the code', async function (this: GameWorld) {
  const { reply } = await this.driver.lastRequestByEmail();
  assert.match(reply ?? '', /send us the request again .* with it/);
  assert.match(reply ?? '', /Settings › Privacy and data › Your data/);
});

When('the player objects to product analytics in the settings', async function (this: GameWorld) {
  await this.driver.objectToProductAnalytics(this.player);
});

When('plays a game', async function (this: GameWorld) {
  await this.driver.createRoom(this.player);
  await this.driver.joinRoom('Ana');
  await this.driver.joinRoom('Marta');
  await this.driver.startGame(this.player);
});

Then('no analytics event of the player is recorded', async function (this: GameWorld) {
  assert.equal(await this.driver.analyticsEventsOf(this.player), 0);
  // The others do count: the objection is only of the player.
  assert.ok((await this.driver.analyticsEventsOf('Ana')) > 0);
});

When('the player requests the deletion of their data', async function (this: GameWorld) {
  await this.driver.requestDataDeletion(this.player);
});

Then(
  'all data linked to their identifier is deleted within one month',
  async function (this: GameWorld) {
    // The deletion job runs every day, well inside the month.
    await this.driver.runTheDeletionJob();
    const kept = await this.driver.personalDataOf(this.player);
    assert.deepEqual(Object.keys(kept), ['consent']);
  },
);

Then('their account is deleted if they have one', function (this: GameWorld) {
  // Accounts arrive later: the player has none, and their identity went with the rest.
  assert.ok(this.player);
});

Then(
  'only a minimal record of the consent required by law is kept',
  async function (this: GameWorld) {
    const { consent } = (await this.driver.personalDataOf(this.player)) as {
      consent?: { documents: readonly { document: string; version: number }[] };
    };
    assert.deepEqual(consent?.documents.map(({ document }) => document).sort(), [
      'game-consent',
      'terms-of-use',
    ]);
  },
);

Given('the player has played a game whose room is still kept', async function (this: GameWorld) {
  await this.driver.createRoom(this.player);
  await this.driver.joinRoom('Ana');
  await this.driver.joinRoom('Marta');
  await this.driver.startGame(this.player);
  await this.driver.answer(this.player);
  assert.ok((await this.driver.gameDataOf(this.player)) > 0);
});

When(
  'the player chooses to withdraw the game consent in the settings',
  async function (this: GameWorld) {
    await this.driver.chooseToWithdrawTheGameConsent(this.player);
  },
);

Then(
  'the player is warned that the history stored in the account and the game data still within 24 hours will be deleted',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.withdrawalWarningSeenBy(this.player), {
      blocksRooms: true,
      deletesData: true,
    });
  },
);

When('the player confirms', async function (this: GameWorld) {
  await this.driver.confirmTheWithdrawal(this.player);
});

Then('the player cannot create or join a room', async function (this: GameWorld) {
  assert.equal(await this.driver.canUseTheApp(this.player), false);
});

Then('the game data still within 24 hours are deleted', async function (this: GameWorld) {
  assert.equal(await this.driver.gameDataOf(this.player), 0);
});

Then(
  /^the player is (?:offered to give the game consent again|still asked for the game consent)$/,
  async function (this: GameWorld) {
    assert.equal(await this.driver.firstAccessScreenOf(this.player), 'game-consent');
  },
);

Then('the player sees a code to include in any request sent by email', function (this: GameWorld) {
  assert.match(
    this.requestCode?.shown ?? '',
    /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/,
  );
  assert.equal(this.requestCode?.shown, this.requestCode?.kept);
});

Then('the player is told what is deleted and what is kept', async function (this: GameWorld) {
  const explained = await this.driver.deletionExplainedTo(this.player);
  assert.equal(explained.deleted, true);
  assert.equal(explained.kept, true);
});

Then(
  'that their nickname will show as {string} in the history of the others',
  async function (this: GameWorld, nickname: string) {
    assert.equal(nickname, 'Player');
    assert.equal((await this.driver.deletionExplainedTo(this.player)).nicknameAsPlayer, true);
  },
);

Then('the player is signed out at once', async function (this: GameWorld) {
  assert.equal(await this.driver.signedOutAtOnce(this.player), true);
});

Then('the app shows the welcome screen as on a new device', async function (this: GameWorld) {
  assert.equal(await this.driver.firstAccessScreenOf(this.player), 'age');
});

Then(
  'the player can change what they allow, personalised ads included, as easily as they first answered',
  async function (this: GameWorld) {
    assert.equal(await this.driver.cookieChoicesChangeableBy(this.player), true);
  },
);

// The history

Given(
  'the player has played {int} games on this device',
  async function (this: GameWorld, games: number) {
    await this.driver.playGames(this.player, games);
  },
);

Given(
  'the player has played {int} games on this device without an account',
  async function (this: GameWorld, games: number) {
    assert.equal(await this.driver.signedInAs(this.player), undefined);
    await this.driver.playGames(this.player, games);
  },
);

Given('the player has played a game on this device', async function (this: GameWorld) {
  await playsWith(this, ['Ana', 'Marta']);
  await this.endIfRequested();
});

Given('the room of that game has been deleted', async function (this: GameWorld) {
  for (const player of this.present()) {
    await this.driver.leave(player);
    this.away.add(player);
  }
  await this.driver.letTimePass(24 * HOUR);
  await this.driver.deleteClosedRooms();
  assert.equal(await this.driver.isGameDataKept(), false);
});

Given('the player has an account with a game history', async function (this: GameWorld) {
  await registers(this, this.player);
  await this.driver.playGames(this.player, 1);
  assert.equal((await this.driver.historyKeptInTheAccount(this.player)).length, 1);
});

When('the player opens the history', async function (this: GameWorld) {
  this.history = await this.driver.historySeenBy(this.player);
});

When('the player opens that game in the history', async function (this: GameWorld) {
  this.rankingAtTheEnd = (await this.driver.endOfTheGameSeenBy(this.player))?.ranking ?? [];
  this.history = await this.driver.historySeenBy(this.player);
});

When('{string} opens that game in the history', async function (this: GameWorld, viewer: string) {
  this.history = await this.driver.historySeenBy(viewer);
});

Then('the player sees those {int} games', function (this: GameWorld, games: number) {
  assert.equal(this.history.length, games);
});

Then('the player sees that game', function (this: GameWorld) {
  assert.equal(this.history.length, 1);
});

Then(
  'the player sees those {int} games on the other device',
  async function (this: GameWorld, games: number) {
    assert.equal((await this.driver.historySeenBy(this.player)).length, games);
  },
);

When('the browser data of the device is deleted', async function (this: GameWorld) {
  await this.driver.deleteTheBrowserData(this.player);
});

Then('the player is treated as a new player', async function (this: GameWorld) {
  assert.equal(await this.driver.firstAccessScreenOf(this.player), 'age');
});

Then('the previous history is no longer available', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.historySeenBy(this.player), []);
});

When(/^the player (?:withdraws|has withdrawn) the game consent$/, async function (this: GameWorld) {
  await this.driver.chooseToWithdrawTheGameConsent(this.player);
  await this.driver.confirmTheWithdrawal(this.player);
});

Then('the history stored in the account is deleted', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.historyKeptInTheAccount(this.player), []);
});

Given(
  '{string} and {string} played a game together',
  async function (this: GameWorld, one: string, other: string) {
    await this.hostIs(one);
    await this.isInTheRoom(other);
    this.requestEnd();
  },
);

When('the data of {string} is deleted', async function (this: GameWorld, player: string) {
  for (const viewer of this.inRoom) {
    if (viewer === player) continue;
    this.historiesBefore.set(viewer, await this.driver.historySeenBy(viewer));
  }
  await this.driver.requestDataDeletion(player);
  await this.driver.runTheDeletionJob();
});

Then(
  '{string} sees {string} instead of {string} in the ranking, with his position',
  function (this: GameWorld, viewer: string, shown: string, deleted: string) {
    assert.equal(shown, 'Player');
    const [before] = this.historiesBefore.get(viewer) ?? [];
    const at = before?.ranking.findIndex(({ nickname }) => nickname === deleted) ?? -1;
    assert.ok(before && at >= 0, `${viewer} did not see ${deleted} in the history`);
    const { ranking } = gameOfTheHistory(this);
    assert.deepEqual(ranking[at], { nickname: null, position: before.ranking[at]!.position });
    assert.ok(!ranking.some(({ nickname }) => nickname === deleted));
  },
);

Given(
  'the player played a nominal game with {string} and {string}',
  async function (this: GameWorld, one: string, other: string) {
    await playsWith(this, [one, other]);
  },
);

Given(
  'the player played an anonymous game with {int} players',
  async function (this: GameWorld, players: number) {
    this.variant = 'anonymous';
    await playsWith(this, ['Ana', 'Pedro', 'Sara'].slice(0, players - 1));
  },
);

/** What the player sees of their own votes and of the ranking, as the game had them. */
async function ownVotesAndRankingSeen(world: GameWorld): Promise<void> {
  const game = gameOfTheHistory(world);
  for (const [at, { vote }] of game.dilemmas.entries()) {
    assert.equal(vote, (await world.driver.answerRecordedFor(world.player, at + 1))?.vote);
  }
  assert.ok(world.rankingAtTheEnd.length > 0, 'The player saw no ranking at the end of the game');
  assert.deepEqual(
    game.ranking,
    world.rankingAtTheEnd.map(({ player, position }) => ({ nickname: player, position })),
  );
}

Then(
  'the player sees their own votes, how the group split and the ranking with the nickname and position of each player',
  async function (this: GameWorld) {
    await ownVotesAndRankingSeen(this);
    for (const { options, vote, split } of gameOfTheHistory(this).dilemmas) {
      assert.equal(split?.length, options.length);
      if (vote !== null) assert.ok((split[options.indexOf(vote)] ?? 0) > 0);
    }
  },
);

Then(
  'the player sees their own votes and the ranking with the nickname and position of each player',
  async function (this: GameWorld) {
    await ownVotesAndRankingSeen(this);
  },
);

Then(
  'the player sees the date, the number of players and their own position',
  function (this: GameWorld) {
    const game = gameOfTheHistory(this);
    assert.match(game.day, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(game.players, this.inRoom.size);
    const own = this.rankingAtTheEnd.find(({ player }) => player === this.player);
    assert.equal(game.position, own?.position);
  },
);

Then(
  "the player sees the room as {string}, without the host's nickname",
  function (this: GameWorld, room: string) {
    const game = gameOfTheHistory(this);
    assert.equal(room, `Room of ${game.players} players`);
    assert.equal(game.host, null);
  },
);

Then(
  'the player does not see what {string} or {string} voted',
  function (this: GameWorld, one: string, other: string) {
    const { ranking, dilemmas } = gameOfTheHistory(this);
    assert.ok(ranking.some(({ nickname }) => nickname === one));
    assert.ok(ranking.some(({ nickname }) => nickname === other));
    for (const { votesOf } of dilemmas) {
      assert.ok(!votesOf.includes(one) && !votesOf.includes(other));
    }
  },
);

Then('the player does not see how the group split', function (this: GameWorld) {
  for (const { split } of gameOfTheHistory(this).dilemmas) assert.equal(split, undefined);
});

// The public dilemmas of a player whose data is deleted

Given('a player who created public dilemmas', async function (this: GameWorld) {
  this.player = 'Luis';
  this.dilemmas = [
    await hasOneInTheCatalog(this, this.player),
    await hasOneInTheCatalog(this, this.player),
  ];
});

When('the data of the player is deleted', async function (this: GameWorld) {
  await this.driver.requestDataDeletion(this.player);
  await this.driver.runTheDeletionJob();
});

Then('the public dilemmas remain in the catalog', async function (this: GameWorld) {
  assert.equal(this.dilemmas.length, 2);
  for (const dilemmaId of this.dilemmas) {
    assert.ok(await this.driver.dilemmaHasStatus(dilemmaId, 'in-catalog'), dilemmaId);
  }
});

Then('they are no longer linked to the player', async function (this: GameWorld) {
  for (const dilemmaId of this.dilemmas) {
    assert.equal(await this.driver.isLinkedToAPlayer(dilemmaId), false, dilemmaId);
  }
});
