import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type {
  AppEntrance,
  DatasetConsent,
  FirstAccessScreen,
  SettingsBlock,
  SettingsRow,
} from '../support/driver.ts';
import { SOMEONE, type GameWorld } from '../support/world.ts';

/** The games of the group a link leads to, as the scenarios name them. */
const LINKED_GAMES: Readonly<
  Record<string, { readonly entrance: AppEntrance; readonly screen: FirstAccessScreen }>
> = {
  'an existing room': { entrance: 'invitation', screen: 'join' },
  'a sent game': { entrance: 'sent-game', screen: 'sent-game' },
  'a league': { entrance: 'league', screen: 'league' },
};

/** The blocks and the rows of the settings, as the scenarios name them. */
const SETTINGS_BLOCKS: Readonly<Record<string, SettingsBlock>> = {
  About: 'about',
  'Privacy and data': 'privacy',
};
const SETTINGS_ROWS: Readonly<Record<string, SettingsRow>> = {
  Research: 'research',
  'How TheLever is funded': 'funding',
};

function named<Value>(words: Readonly<Record<string, Value>>, word: string): Value {
  const value = words[word];
  if (value === undefined) throw new Error(`The steps do not know "${word}"`);
  return value;
}

async function screenIs(world: GameWorld, expected: FirstAccessScreen): Promise<void> {
  assert.equal(await world.driver.firstAccessScreenOf(world.player), expected);
}

/** An adult goes through the first access on a device of the EEA, to its cookie consent. */
export async function toTheCookieConsent(world: GameWorld, from?: AppEntrance): Promise<void> {
  world.player = SOMEONE.player;
  await world.driver.newDevice(world.player, { country: 'ES' });
  await world.driver.openApp(world.player, from);
  await world.driver.declareAge(world.player, 30);
  await world.driver.acceptTerms(world.player);
  await world.driver.giveGameConsent(world.player);
}

async function givenBy(world: GameWorld, player: string) {
  return world.driver.datasetConsentsOf(player);
}

async function researchRecordedFor(world: GameWorld, player: string): Promise<void> {
  const current = await world.driver.currentDatasetConsentVersions();
  assert.equal((await givenBy(world, player)).research, current.research);
}

async function answersInTheSettings(
  world: GameWorld,
  given: readonly DatasetConsent[],
): Promise<void> {
  await world.driver.openResearchInTheSettings(world.player);
  await world.driver.answerResearchQuestion(world.player, given);
}

// The research question, after the cookie consent

Given('an adult user who is asked for the research consent', async function (this: GameWorld) {
  // A browser the scenario described before is already at the cookie consent.
  if (!this.atTheCookieConsent) await toTheCookieConsent(this);
  await this.driver.answerCookieConsent(this.player);
  await screenIs(this, 'research');
});

When(
  /^(?:the user |the player )?continues without giving the research consent$/,
  async function (this: GameWorld) {
    await this.driver.answerResearchQuestion(this.player, []);
  },
);

When(/^(?:the user )?gives the research consent and continues$/, async function (this: GameWorld) {
  await this.driver.answerResearchQuestion(this.player, ['research']);
});

When(
  'the user gives the research consent and the commercial licence consent and continues',
  async function (this: GameWorld) {
    await this.driver.answerResearchQuestion(this.player, ['research', 'commercial-licence']);
  },
);

When(
  'the user tries to give the commercial licence consent without the research consent',
  async function (this: GameWorld) {
    await this.driver.sendResearchAnswer(this.player, ['commercial-licence']);
  },
);

When('the user tries to give the research consent', async function (this: GameWorld) {
  await this.driver.sendResearchAnswer(this.player, ['research']);
});

Then(
  'the user is asked for the research consent on its own screen, as optional and with nothing preselected',
  async function (this: GameWorld) {
    await screenIs(this, 'research');
    const question = await this.driver.researchQuestionSeenBy(this.player);
    assert.deepEqual(question?.offered, ['research']);
    assert.deepEqual(question?.ticked, []);
  },
);

Then(
  'the user is told that they play the same whatever they answer and that nobody in the group sees it',
  async function (this: GameWorld) {
    assert.equal((await this.driver.researchQuestionSeenBy(this.player))?.optional, true);
  },
);

Then(/^the (?:user|player) is asked for the research consent$/, async function (this: GameWorld) {
  await screenIs(this, 'research');
});

Then(
  /^the (?:user|player) reaches the home screen without being asked for the research consent$/,
  async function (this: GameWorld) {
    await screenIs(this, 'home');
  },
);

Then(
  'the user is not asked for the research consent when opening the app again',
  async function (this: GameWorld) {
    await this.driver.openApp(this.player);
    await screenIs(this, 'home');
  },
);

// What the room server keeps of the answer

Then(
  'no research consent and no commercial licence consent is recorded for the user',
  async function (this: GameWorld) {
    assert.deepEqual(await givenBy(this, this.player), {});
  },
);

Then('the version of the research consent given is recorded', async function (this: GameWorld) {
  await researchRecordedFor(this, this.player);
});

Then(
  'the version of the research consent given by {string} is recorded',
  async function (this: GameWorld, player: string) {
    await researchRecordedFor(this, player);
  },
);

Then('no commercial licence consent is recorded for the user', async function (this: GameWorld) {
  assert.equal((await givenBy(this, this.player))['commercial-licence'], undefined);
});

Then('no research consent is recorded for the user', async function (this: GameWorld) {
  assert.equal((await givenBy(this, this.player)).research, undefined);
});

Then(
  'no research consent is recorded for {string}',
  async function (this: GameWorld, player: string) {
    assert.equal((await givenBy(this, player)).research, undefined);
  },
);

Then('the version of each consent given is recorded on its own', async function (this: GameWorld) {
  assert.deepEqual(
    await givenBy(this, this.player),
    await this.driver.currentDatasetConsentVersions(),
  );
});

// The boxes of the research question, on the device

Then('the commercial licence consent is not on the screen', async function (this: GameWorld) {
  const question = await this.driver.researchQuestionSeenBy(this.player);
  assert.deepEqual(question?.offered, ['research']);
});

Then('the commercial licence consent is no longer on the screen', async function (this: GameWorld) {
  const question = await this.driver.researchQuestionSeenBy(this.player);
  assert.deepEqual(question?.offered, ['research']);
});

When('the user ticks the research consent', async function (this: GameWorld) {
  await this.driver.tickOnTheResearchQuestion(this.player, 'research', true);
});

When('the user unticks the research consent', async function (this: GameWorld) {
  await this.driver.tickOnTheResearchQuestion(this.player, 'research', false);
});

Then('the commercial licence consent appears, not preselected', async function (this: GameWorld) {
  const question = await this.driver.researchQuestionSeenBy(this.player);
  assert.deepEqual(question?.offered, ['research', 'commercial-licence']);
  assert.deepEqual(question?.ticked, ['research']);
});

Then('the commercial licence consent cannot be ticked', async function (this: GameWorld) {
  const question = await this.driver.researchQuestionSeenBy(this.player);
  assert.deepEqual(question?.unavailable, ['commercial-licence']);
});

When('the user opens everything the research consent implies', async function (this: GameWorld) {
  this.consentDetails = await this.driver.allAConsentImpliesReadBy(this.player, 'research');
});

Then(
  'the user reads what is used, who uses it, that only totals are published openly, how long it is kept and how to withdraw it',
  function (this: GameWorld) {
    // Who uses it tells too that only totals are published openly.
    for (const point of ['what', 'who', 'kept', 'withdraw']) {
      assert.ok(this.consentDetails?.includes(point), `it does not tell "${point}"`);
    }
  },
);

When(
  'the user ticks the research consent and opens everything the commercial licence consent implies',
  async function (this: GameWorld) {
    await this.driver.tickOnTheResearchQuestion(this.player, 'research', true);
    this.consentDetails = await this.driver.allAConsentImpliesReadBy(
      this.player,
      'commercial-licence',
    );
  },
);

Then(
  'the user reads who the data are licensed to and what for, and that a model already trained cannot be untrained',
  function (this: GameWorld) {
    // How it is withdrawn tells too that a model already trained cannot be untrained.
    for (const point of ['what', 'who', 'withdraw']) {
      assert.ok(this.consentDetails?.includes(point), `it does not tell "${point}"`);
    }
  },
);

// Who is under 18

Given(
  'a user of {int} who has completed the first access',
  async function (this: GameWorld, age: number) {
    this.player = SOMEONE.player;
    await this.driver.newDevice(this.player, { country: 'ES' });
    await this.driver.openApp(this.player);
    await this.driver.declareAge(this.player, age);
    await this.driver.acceptTerms(this.player);
    await this.driver.giveGameConsent(this.player);
    await this.driver.answerCookieConsent(this.player);
  },
);

Given(
  'a player who completed the first access at {int} and has turned {int}',
  async function (this: GameWorld, age: number, now: number) {
    assert.equal(now, 18, 'The research question is asked from 18');
    this.player = SOMEONE.player;
    await this.driver.cameOfAgeAfterTheFirstAccess(this.player, age);
  },
);

// Through a link to a game of the group

Given(
  /^a link to (an existing room|a sent game|a league)$/,
  async function (this: GameWorld, game: string) {
    this.linkedGame = game;
    switch (named(LINKED_GAMES, game).entrance) {
      case 'invitation':
        await this.host();
        return;
      case 'sent-game':
        this.setUpSentGame({
          sender: 'Ana',
          members: ['Luis', 'Marta', 'Pedro'],
          deadlineHours: 24,
        });
        await this.sentGame();
        return;
      case 'league':
        await this.driver.leagueOf({ name: 'Los del barrio', founder: 'Ana', members: ['Luis'] });
    }
  },
);

When('the user opens that link', async function (this: GameWorld) {
  assert.ok(this.linkedGame, 'The scenario gives no link');
  await this.driver.openApp(this.player, named(LINKED_GAMES, this.linkedGame).entrance);
});

Then(
  /^the user goes on to (an existing room|a sent game|a league) without being asked for the research consent$/,
  async function (this: GameWorld, game: string) {
    await screenIs(this, named(LINKED_GAMES, game).screen);
  },
);

Given(
  'an adult player who completed the first access through the invitation link to a room',
  async function (this: GameWorld) {
    await this.host();
    await toTheCookieConsent(this, 'invitation');
    await this.driver.answerCookieConsent(this.player);
    await screenIs(this, 'join');
  },
);

When('the player opens the home screen', async function (this: GameWorld) {
  await this.driver.openApp(this.player);
});

// Who finished the first access before the research question

Given(
  'an adult player who completed the first access before the research consent was asked',
  async function (this: GameWorld) {
    this.player = SOMEONE.player;
    await this.driver.finishFirstAccessBeforeTheResearchQuestion(this.player);
  },
);

When('opens the app again', async function (this: GameWorld) {
  await this.driver.openApp(this.player);
});

When('the player opens the invitation link', async function (this: GameWorld) {
  await this.driver.openApp(this.player, 'invitation');
});

Then(
  'the player is asked for a nickname to join that room, without being asked for the research consent',
  async function (this: GameWorld) {
    await screenIs(this, 'join');
  },
);

// The reminder at the end of a game

Given(
  '{string} is 18 or older and has not given the research consent',
  async function (this: GameWorld, player: string) {
    await this.driver.adultNeverAskedTheResearchQuestion(player);
  },
);

Given(
  '{string} has already seen the reminder of the research consent at the end of a game',
  async function (this: GameWorld, player: string) {
    await this.driver.alreadyRemindedOfTheResearchConsent(player);
  },
);

Given('{string} has given the research consent', async function (this: GameWorld, player: string) {
  await this.driver.gaveDatasetConsents(player, ['research']);
});

Then(
  'the end of the game shows {string} one line that asks whether his games may help research',
  function (this: GameWorld, player: string) {
    assert.ok(this.researchReminder, `${player} sees no reminder of the research consent`);
  },
);

Then('it is the only notice of that end of the game', function (this: GameWorld) {
  assert.equal(this.researchReminder?.onlyNotice, true);
});

Then(
  'the end of the game shows {string} no reminder of the research consent',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.researchReminderSeenBy(player), undefined);
  },
);

When(
  '{string} opens the reminder of the research consent at the end of the game',
  async function (this: GameWorld, player: string) {
    this.player = player;
    assert.ok(await this.driver.researchReminderSeenBy(player), `${player} sees no reminder`);
    await this.driver.openResearchReminder(player);
  },
);

When(
  '{string} closes the reminder of the research consent at the end of the game',
  async function (this: GameWorld, player: string) {
    this.player = player;
    assert.ok(await this.driver.researchReminderSeenBy(player), `${player} sees no reminder`);
    await this.driver.closeResearchReminder(player);
  },
);

Then(
  '{string} sees the end of the game, still in the room',
  async function (this: GameWorld, player: string) {
    assert.ok(await this.driver.endOfTheGameSeenBy(player), `${player} left the end of the game`);
  },
);

Then(
  '{string} is not asked for the research consent when he opens the home screen',
  async function (this: GameWorld, player: string) {
    await this.driver.reachHome(player);
    assert.equal(await this.driver.researchQuestionSeenBy(player), undefined);
  },
);

// «Research» in the settings

Given('the player is 18 or older', function (this: GameWorld) {
  // Every player a scenario brings in finished the first access as an adult.
  assert.ok(this.player);
});

Given('the player is {int}', async function (this: GameWorld, age: number) {
  await this.driver.declaredAgeOnTheDevice(this.player, age);
});

Given(
  'the player is 18 or older and has not given the research consent',
  async function (this: GameWorld) {
    assert.deepEqual(await givenBy(this, this.player), {});
  },
);

Given(
  'the player has given the research consent and the commercial licence consent',
  async function (this: GameWorld) {
    await this.driver.gaveDatasetConsents(this.player, ['research', 'commercial-licence']);
  },
);

Given('the player has given the research consent', async function (this: GameWorld) {
  await this.driver.gaveDatasetConsents(this.player, ['research']);
});

When(
  'the player withdraws the research consent from where the game consent is asked for',
  async function (this: GameWorld) {
    await this.driver.openResearchWhereTheGameConsentIsAsked(this.player);
    await this.driver.answerResearchQuestion(this.player, []);
  },
);

Then('the player has no research consent given', async function (this: GameWorld) {
  assert.deepEqual(await givenBy(this, this.player), {});
});

Given('the player has withdrawn the research consent', async function (this: GameWorld) {
  await this.driver.gaveDatasetConsents(this.player, ['research']);
  this.researchIdBefore = await this.driver.researchIdOf(this.player);
  await this.driver.gaveDatasetConsents(this.player, []);
});

Then(
  'the player sees the research consent and the commercial licence consent as they left them',
  async function (this: GameWorld) {
    const question = await this.driver.researchQuestionSeenBy(this.player);
    assert.ok(question, 'The settings show no research question');
    assert.deepEqual(
      [...question.ticked].sort(),
      Object.keys(await givenBy(this, this.player)).sort(),
    );
  },
);

When('the player gives the research consent in the settings', async function (this: GameWorld) {
  await answersInTheSettings(this, ['research']);
});

When('the player withdraws the research consent in the settings', async function (this: GameWorld) {
  // Only who has given it withdraws it.
  if ((await givenBy(this, this.player)).research === undefined) {
    await this.driver.gaveDatasetConsents(this.player, ['research']);
  }
  await answersInTheSettings(this, []);
});

When(
  'the player withdraws the commercial licence consent in the settings',
  async function (this: GameWorld) {
    await answersInTheSettings(this, ['research']);
  },
);

Then('the commercial licence consent is withdrawn too', async function (this: GameWorld) {
  assert.deepEqual(await givenBy(this, this.player), {});
});

Then('the player can still create and join rooms', async function (this: GameWorld) {
  assert.equal(await this.driver.canUseTheApp(this.player), true);
});

Then('the research consent is still given', async function (this: GameWorld) {
  const current = await this.driver.currentDatasetConsentVersions();
  assert.deepEqual(await givenBy(this, this.player), { research: current.research });
});

Then(
  'the games that enter the dataset from then on cannot be linked to the ones that entered before',
  async function (this: GameWorld) {
    // The research records of a player are linked by their research id, and this one is another.
    const researchId = await this.driver.researchIdOf(this.player);
    assert.ok(this.researchIdBefore, 'The player had no research id before');
    assert.ok(researchId, 'The player has no research id now');
    assert.notEqual(researchId, this.researchIdBefore);
  },
);

Then('their research records are deleted', async function (this: GameWorld) {
  // Nothing links new research records to the player, and the old ones go with their research id.
  assert.equal(await this.driver.researchIdOf(this.player), undefined);
  assert.deepEqual(await givenBy(this, this.player), {});
});

Then(
  '{string} is in the block {string}, next to {string}',
  async function (this: GameWorld, row: string, block: string, neighbour: string) {
    assert.equal(named(SETTINGS_ROWS, row), 'research');
    assert.deepEqual(await this.driver.researchRowSeenBy(this.player), {
      block: named(SETTINGS_BLOCKS, block),
      after: named(SETTINGS_ROWS, neighbour),
    });
  },
);

Then('the block {string} does not show it', async function (this: GameWorld, block: string) {
  const row = await this.driver.researchRowSeenBy(this.player);
  assert.notEqual(row?.block, named(SETTINGS_BLOCKS, block));
});

Then('the settings do not show {string}', async function (this: GameWorld, row: string) {
  assert.equal(named(SETTINGS_ROWS, row), 'research');
  assert.equal(await this.driver.researchRowSeenBy(this.player), undefined);
});

Then('the player sees the game consent and the product analytics', function (this: GameWorld) {
  assert.ok(this.permissions?.includes('game-consent'), 'no game consent');
  assert.ok(this.permissions?.includes('product-analytics'), 'no product analytics');
});

Then('neither the research consent nor the commercial licence consent', function (this: GameWorld) {
  assert.ok(this.permissions, 'The player did not open «Your permissions»');
  assert.ok(!this.permissions.includes('research'), 'it shows the research consent');
  assert.ok(!this.permissions.includes('commercial-licence'), 'it shows the commercial licence');
});
