import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { AppPlace } from '../support/driver.ts';
import type { GameWorld } from '../support/world.ts';

/** The age a player declares when the scenario does not say. */
export const DECLARED_AGE = 30;

/** The device the account of the scenario was created on, apart from the player's. */
const HOLDER = 'Holder';

/** The email a device registers an account with, from the name of its user. */
function emailOf(user: string): string {
  return `${user.toLowerCase().replaceAll(' ', '.')}@example.test`;
}

/** The other device of `user`, which the scenario calls "another device". */
function anotherDeviceOf(user: string): string {
  return `Another device of ${user}`;
}

/** The account the scenario speaks of, which a step must have created. */
function accountOf(world: GameWorld): string {
  assert.ok(world.account, 'The scenario has no account yet');
  return world.account;
}

/** `user` registers an account on their device: the account the scenario speaks of. */
export async function registers(world: GameWorld, user: string): Promise<void> {
  world.account = emailOf(user);
  await world.driver.register(user, world.account);
}

/**
 * The account of the scenario, created on a device of its own that went through the first access
 * with that age, unless a step created it.
 */
async function existingAccount(world: GameWorld, holder = HOLDER, age = DECLARED_AGE) {
  if (world.account) return;
  await world.declaredAge(age, holder);
  await registers(world, holder);
}

/** `user` signs in to the account of the scenario on another device of theirs, at its first access. */
async function signsInOnAnotherDevice(world: GameWorld, user: string): Promise<string> {
  const device = anotherDeviceOf(user);
  await world.driver.newDevice(device, { country: 'ES' });
  await world.driver.openApp(device);
  await world.driver.signIn(device, accountOf(world));
  await world.driver.answerCookieConsent(device);
  return device;
}

// Registering

Given(
  'a player without an account who has played {int} games',
  async function (this: GameWorld, games: number) {
    this.player = 'Luis';
    await this.declaredAge(DECLARED_AGE);
    await this.driver.playGames(this.player, games);
  },
);

When('the player registers an account', async function (this: GameWorld) {
  await registers(this, this.player);
});

Then(
  'the account keeps the declared age, the accepted terms, the game consent, the settings and the {int} games of the history',
  async function (this: GameWorld, games: number) {
    assert.equal(await this.driver.signedInAs(this.player), this.account);
    assert.equal(await this.driver.declaredAgeOf(this.player), DECLARED_AGE);
    for (const document of ['terms-of-use', 'game-consent'] as const) {
      assert.equal(
        await this.driver.acceptedVersionOf(this.player, document),
        await this.driver.currentVersionOf(document),
      );
    }
    // The settings are kept on the device, whose identity registering does not change: the app
    // asks for nothing again.
    assert.equal(await this.driver.firstAccessScreenOf(this.player), 'home');
    assert.equal((await this.driver.historyKeptInTheAccount(this.player)).length, games);
  },
);

// Signing in

Given(
  'a device where a player declared an age of {int} and played {int} games',
  async function (this: GameWorld, age: number, games: number) {
    this.player = 'Luis';
    await this.declaredAge(age);
    await this.driver.playGames(this.player, games);
  },
);

Given(
  'an existing account with a declared age of {int} and {int} games',
  async function (this: GameWorld, age: number, games: number) {
    await existingAccount(this, HOLDER, age);
    await this.driver.playGames(HOLDER, games);
  },
);

When('the player signs in to that account on the device', async function (this: GameWorld) {
  await this.driver.signIn(this.player, accountOf(this));
});

When('the player signs in to an existing account on the device', async function (this: GameWorld) {
  await existingAccount(this);
  await this.driver.signIn(this.player, accountOf(this));
});

When('the player signs in to the account on another device', async function (this: GameWorld) {
  this.player = await signsInOnAnotherDevice(this, this.player);
});

When('signs in on another device', async function (this: GameWorld) {
  this.player = await signsInOnAnotherDevice(this, this.player);
});

Then('the age that applies is {int}', async function (this: GameWorld, age: number) {
  assert.equal(await this.driver.declaredAgeOf(this.player), age);
});

Then('the history shows the {int} games', async function (this: GameWorld, games: number) {
  assert.equal((await this.driver.historySeenBy(this.player)).length, games);
});

// Signing out

Given(
  'a player who is signed in and is in the league {string}',
  async function (this: GameWorld, name: string) {
    this.player = 'Luis';
    await this.declaredAge(DECLARED_AGE);
    await registers(this, this.player);
    // What the device keeps on signing out, which the scenario checks: the objection too.
    await this.driver.objectToProductAnalytics(this.player);
    await this.driver.leagueOf({ name, founder: this.player, members: [] });
    await this.driver.playGames(this.player, 1);
    assert.deepEqual(await this.driver.leaguesOnTheHome(this.player), [name]);
    assert.equal((await this.driver.historySeenBy(this.player)).length, 1);
    assert.ok((await this.driver.dilemmasPlayedOnTheDevice(this.player)).length > 0);
  },
);

When('the player signs out', async function (this: GameWorld) {
  await this.driver.signOut(this.player);
});

Then('the device is no longer linked to the account', async function (this: GameWorld) {
  assert.equal(await this.driver.signedInAs(this.player), undefined);
});

Then(
  'the device no longer shows the history, the dilemmas played nor the leagues of the account',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.historySeenBy(this.player), []);
    assert.deepEqual(await this.driver.dilemmasPlayedOnTheDevice(this.player), []);
    assert.deepEqual(await this.driver.leaguesOnTheHome(this.player), []);
  },
);

Then(
  'the device keeps the declared age, the accepted terms, the game consent and the objection to product analytics',
  async function (this: GameWorld) {
    assert.equal(await this.driver.declaredAgeOf(this.player), DECLARED_AGE);
    for (const document of ['terms-of-use', 'game-consent'] as const) {
      assert.equal(
        await this.driver.acceptedVersionOf(this.player, document),
        await this.driver.currentVersionOf(document),
      );
    }
    assert.equal(await this.driver.firstAccessScreenOf(this.player), 'home');
    await this.driver.openApp(this.player);
    assert.equal(await this.driver.analyticsEventsOf(this.player), 0);
  },
);

// What the device had passes to the account

Given(
  'a device without an account that is in the league {string} and sent a game to the group',
  async function (this: GameWorld, name: string) {
    this.player = 'Luis';
    this.leagueName = name;
    await this.driver.finishFirstAccess(this.player);
    await this.driver.scheduleTheDailyDilemmas();
    await this.driver.leagueOf({ name, founder: this.player, members: ['Ana'] });
    // A day of the league, which gives the device its points.
    await this.driver.answerTheLeagueDay(this.player);
    await this.driver.answerTheLeagueDay('Ana');
    await this.driver.untilTheLeagueDayCloses();
    this.rankingBefore = await this.driver.weeklyRankingSeenBy(this.player);
    this.setUpSentGame({ sender: this.player, members: ['Marta', 'Pedro'] });
    await this.sentGame();
  },
);

Then(
  'the account is in {string} with the nickname, the points and the role of the device',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.signedInAs(this.player), this.account);
    assert.deepEqual(await this.driver.leaguesOnTheHome(this.player), [name]);
    assert.equal(await this.driver.nicknameInTheLeague(this.player, name), this.player);
    assert.ok(
      this.rankingBefore.some(({ points }) => points > 0),
      'The device had no points',
    );
    assert.deepEqual(await this.driver.weeklyRankingSeenBy(this.player), this.rankingBefore);
    assert.equal(await this.driver.founderOfTheLeague(name), this.player);
    assert.equal(await this.driver.canManageTheLeague(this.player), true);
  },
);

Then('the account can close the sent game as its sender', async function (this: GameWorld) {
  assert.equal(await this.driver.canManage(this.player), true);
  await this.driver.closeNow(this.player);
  assert.equal(await this.driver.sentGameClosed(), true);
});

Given(
  'a device that is in the league {string} as {string}',
  async function (this: GameWorld, name: string, nickname: string) {
    this.player = nickname;
    this.leagueName = name;
    await this.driver.finishFirstAccess(this.player);
    await this.driver.leagueOf({ name, founder: 'Ana', members: [nickname] });
  },
);

Given(
  'an existing account that is in {string} as {string}',
  async function (this: GameWorld, name: string, nickname: string) {
    await existingAccount(this, nickname);
    await this.driver.memberJoinsTheLeague(nickname);
    assert.equal(await this.driver.nicknameInTheLeague(nickname, name), nickname);
  },
);

Then(
  'the player is in {string} as {string}',
  async function (this: GameWorld, name: string, nickname: string) {
    assert.equal(await this.driver.nicknameInTheLeague(this.player, name), nickname);
  },
);

Then(
  '{string} leaves the league as a member who deleted their data',
  async function (this: GameWorld, nickname: string) {
    assert.ok(this.leagueName, 'The scenario names no league');
    assert.ok(!(await this.driver.membersOfTheLeague(this.leagueName)).includes(nickname));
    const ranking = await this.driver.weeklyRankingSeenBy(this.player);
    assert.ok(!ranking.some((line) => line.nickname === nickname));
  },
);

Given(
  'a player with an account who founded the league {string}',
  async function (this: GameWorld, name: string) {
    this.player = 'Luis';
    this.leagueName = name;
    await this.driver.finishFirstAccess(this.player);
    await registers(this, this.player);
    await this.driver.leagueOf({ name, founder: this.player, members: ['Ana'] });
  },
);

Then(
  'the player sees {string} on the home of that device',
  async function (this: GameWorld, name: string) {
    assert.deepEqual(await this.driver.leaguesOnTheHome(this.player), [name]);
  },
);

Then('can take a member out of the league', async function (this: GameWorld) {
  assert.ok(this.leagueName, 'The scenario names no league');
  await this.driver.takeOutOfTheLeague(this.player, 'Ana');
  assert.ok(!(await this.driver.membersOfTheLeague(this.leagueName)).includes('Ana'));
});

Given('a player with an account who sent a game to the group', async function (this: GameWorld) {
  this.player = 'Luis';
  await this.driver.finishFirstAccess(this.player);
  await registers(this, this.player);
  this.setUpSentGame({ sender: this.player, members: ['Ana', 'Marta'] });
  // Once another member has answered, the sender closes the game instead of deleting it.
  await this.driver.answerSentDilemmas(await this.claimed('Ana'), 1);
});

Then('the player sees the sent game on the home of that device', async function (this: GameWorld) {
  const [sent] = await this.driver.sentGamesOnTheHome(this.player);
  assert.equal(sent?.sender, this.sentGameSetup().sender);
});

Then('can close it', async function (this: GameWorld) {
  await this.driver.openTheSentGameLink(this.player);
  assert.equal(await this.driver.canManage(this.player), true);
  await this.driver.closeNow(this.player);
  assert.equal(await this.driver.sentGameClosed(), true);
});

Given(
  "a player with an account who voted today's dilemma on their phone",
  async function (this: GameWorld) {
    this.player = 'Luis';
    await this.driver.finishFirstAccess(this.player);
    await registers(this, this.player);
    await this.driver.scheduleTheDailyDilemmas();
    await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
  },
);

Given('a device without an account that voted a dilemma alone', async function (this: GameWorld) {
  this.player = 'Luis';
  this.dilemmaName = 'El tranvía';
  await this.driver.finishFirstAccess(this.player);
  await this.driver.catalogDilemmaNamed(this.dilemmaName);
  await this.driver.voteAlone(this.dilemmaName, this.player);
});

Then('the account cannot vote that dilemma alone again', async function (this: GameWorld) {
  assert.equal(await this.driver.tryToVoteAlone(this.player, this.dilemmaName), false);
});

Given('a device without an account that liked a dilemma', async function (this: GameWorld) {
  this.player = 'Luis';
  await this.driver.finishFirstAccess(this.player);
  await this.hostIs('Ana');
  await this.isInTheRoom(this.player);
  this.requestGame();
  await this.toRevealOf(1);
  await this.driver.like(this.player);
});

Given('an existing account that liked the same dilemma', async function (this: GameWorld) {
  await existingAccount(this);
  await this.driver.likedBefore(HOLDER, 1);
  assert.equal(await this.driver.likesCountedFor(1), 2);
});

Then('the dilemma has one like of the account', async function (this: GameWorld) {
  assert.ok(await this.driver.likeRecordedFor(this.player, 1), 'The account has no like');
  assert.equal(await this.driver.likesCountedFor(1), 1);
});

Given('a device without an account that reported a dilemma', async function (this: GameWorld) {
  this.player = 'Luis';
  await this.driver.finishFirstAccess(this.player);
  await this.hostIs('Ana');
  await this.isInTheRoom(this.player);
  await this.isInTheRoom('Marta');
  await this.game();
  this.dilemmaId = (await this.driver.report(this.player, 'offensive')).dilemmaId;
});

When('the report is decided', async function (this: GameWorld) {
  await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, 'withdraw');
});

Then(
  'the player sees the decision the next time they open the app',
  async function (this: GameWorld) {
    const [notice] = await this.driver.moderationNoticesOn(this.player);
    assert.equal(notice?.about, 'report');
    assert.equal(notice.outcome, 'withdrawn');
  },
);

Given(
  'a device without an account that objected to product analytics',
  async function (this: GameWorld) {
    this.player = 'Luis';
    await this.driver.finishFirstAccess(this.player);
    await this.driver.objectToProductAnalytics(this.player);
  },
);

Given('an existing account that did not', async function (this: GameWorld) {
  await existingAccount(this);
  assert.ok((await this.driver.analyticsEventsOf(HOLDER)) > 0);
});

Then('no analytics event of the account is recorded', async function (this: GameWorld) {
  await this.driver.openApp(this.player);
  assert.equal(await this.driver.analyticsEventsOf(this.player), 0);
});

Given(
  'a device without an account that is in the league {string}',
  async function (this: GameWorld, name: string) {
    this.player = 'Luis';
    this.leagueName = name;
    await this.driver.finishFirstAccess(this.player);
    await this.driver.leagueOf({ name, founder: this.player, members: [] });
  },
);

Then(
  'the identity of the device no longer exists in the authentication provider',
  async function (this: GameWorld) {
    assert.equal(await this.driver.identityBeforeSigningInExists(this.player), false);
  },
);

Then(
  'deleting the data of the account also deletes what stayed under the identity of the device',
  async function (this: GameWorld) {
    assert.ok('firstAccess' in (await this.driver.personalDataBeforeSigningIn(this.player)));
    await this.driver.requestDataDeletion(this.player);
    await this.driver.runTheDeletionJob();
    const kept = await this.driver.personalDataBeforeSigningIn(this.player);
    assert.deepEqual(Object.keys(kept), ['consent']);
  },
);

// One player in a room, whatever the device

Given(
  'a room with players {string}, {string} and {string} at the end of the game',
  async function (this: GameWorld, host: string, second: string, third: string) {
    await this.hostIs(host);
    await this.isInTheRoom(second);
    await this.isInTheRoom(third);
    this.requestEnd();
  },
);

When('{string} signs in to an existing account', async function (this: GameWorld, player: string) {
  await existingAccount(this);
  await this.driver.signIn(player, accountOf(this));
});

Then(
  '{string} is in the lobby of the rematch as {string}',
  async function (this: GameWorld, player: string, nickname: string) {
    assert.equal(await this.driver.isInTheLobby(player), true);
    assert.equal(await this.driver.nicknameOfIn(player, player), nickname);
  },
);

Given(
  'a room with players {string}, {string} and {string}, where {string} is signed in to an account',
  async function (this: GameWorld, host: string, second: string, third: string, signedIn: string) {
    assert.ok([host, second, third].includes(signedIn), `${signedIn} is not in the room`);
    await registers(this, signedIn);
    await this.hostIs(host);
    await this.isInTheRoom(second);
    await this.isInTheRoom(third);
    await this.game();
  },
);

When(
  '{string} opens the room on another device signed in to the same account',
  async function (this: GameWorld, player: string) {
    const device = await signsInOnAnotherDevice(this, player);
    await this.driver.joinRoom(device, player);
  },
);

Then('the room has one {string}', async function (this: GameWorld, nickname: string) {
  const seen = await this.driver.playersSeenBy(await this.host());
  assert.equal(seen.filter((player) => player.nickname === nickname).length, 1);
});

Then('{string} can play from either device', async function (this: GameWorld, player: string) {
  await this.driver.answer(anotherDeviceOf(player));
  assert.equal(await this.driver.hasAnswered(player), true);
  // The first device answers it again, which the game takes as a change of the same answer.
  await this.driver.answer(player);
  assert.ok(await this.driver.answerRecordedFor(player, 1));
});

// Signing in from a blocked country

Given(
  'an account with a declared age, accepted terms and the game consent',
  async function (this: GameWorld) {
    await existingAccount(this);
  },
);

When('the user tries to sign in to that account on a new device', async function (this: GameWorld) {
  await this.driver.openApp(this.player);
  await this.driver.signIn(this.player, accountOf(this));
});

// Signing in on the screen

/** What opening the link told `user`, which a step must have opened. */
async function outcomeSeenBy(world: GameWorld, user: string) {
  const outcome = await world.driver.signInOutcomeSeenBy(user);
  assert.ok(outcome, `${user} opened no sign-in link`);
  return outcome;
}

/** The sign-in places of the scenarios, by their names. */
const PLACES: Readonly<Record<string, AppPlace>> = {
  'the home': 'home',
  'the end of the game': 'end-of-the-game',
  'the settings': 'settings',
  'the history': 'history',
};

Then(
  'the player is told the email is used to sign in, for notices about their data, to verify data requests and to tell them moderation decisions',
  async function (this: GameWorld) {
    const { uses } = await this.driver.emailUseToldTo(this.player);
    assert.deepEqual([...uses].sort(), [
      'data-notices',
      'data-requests',
      'moderation-decisions',
      'sign-in',
    ]);
  },
);

Then(
  'that it is used for news or advertising only with their permission',
  async function (this: GameWorld) {
    assert.equal((await this.driver.emailUseToldTo(this.player)).newsOnlyWithPermission, true);
  },
);

When('the player enters their email to register', async function (this: GameWorld) {
  this.account = emailOf(this.player);
  await this.driver.requestSignInLink(this.player, this.account);
});

Then('a sign-in link is sent to that email', async function (this: GameWorld) {
  assert.equal(await this.driver.signInLinksSentTo(accountOf(this)), 1);
});

Given('a player who has requested a sign-in link', async function (this: GameWorld) {
  await this.driver.finishFirstAccess(this.player);
  this.account = emailOf(this.player);
  await this.driver.requestSignInLink(this.player, this.account);
});

When('the player opens the link on the same device', async function (this: GameWorld) {
  await this.driver.openTheSignInLink(this.player, accountOf(this));
});

Then('the player is signed in', async function (this: GameWorld) {
  assert.equal(await this.driver.signedInAs(this.player), accountOf(this));
});

Then('is told the account was created', async function (this: GameWorld) {
  assert.deepEqual(await outcomeSeenBy(this, this.player), {
    kind: 'created',
    email: accountOf(this),
  });
});

Given('an account already exists for {string}', async function (this: GameWorld, email: string) {
  await this.declaredAge(DECLARED_AGE, HOLDER);
  this.account = email;
  await this.driver.register(HOLDER, email);
});

When(
  'the player requests a sign-in link for {string} and opens it',
  async function (this: GameWorld, email: string) {
    await this.driver.requestSignInLink(this.player, email);
    await this.driver.openTheSignInLink(this.player, email);
  },
);

Then('the player is signed in to that existing account', async function (this: GameWorld) {
  assert.equal(await this.driver.signedInAs(this.player), accountOf(this));
});

Then('is told they signed in to their account', async function (this: GameWorld) {
  assert.deepEqual(await outcomeSeenBy(this, this.player), {
    kind: 'signed-in',
    email: accountOf(this),
  });
});

Then('the player is told they signed in to their account', async function (this: GameWorld) {
  assert.deepEqual(await outcomeSeenBy(this, this.player), {
    kind: 'signed-in',
    email: accountOf(this),
  });
});

Given('a player who requested a sign-in link on their phone', async function (this: GameWorld) {
  await this.driver.finishFirstAccess(this.player);
  this.account = emailOf(this.player);
  await this.driver.requestSignInLink(this.player, this.account);
});

When('the player opens the link on another device', async function (this: GameWorld) {
  const device = anotherDeviceOf(this.player);
  await this.driver.newDevice(device, { country: 'ES' });
  await this.driver.openTheSignInLink(device, accountOf(this));
  this.player = device;
});

Then('the player is asked to confirm their email on that device', async function (this: GameWorld) {
  assert.deepEqual(await outcomeSeenBy(this, this.player), { kind: 'email-needed' });
});

Then('is signed in after confirming it', async function (this: GameWorld) {
  await this.driver.confirmTheEmail(this.player, accountOf(this));
  const outcome = await outcomeSeenBy(this, this.player);
  assert.ok(outcome.kind === 'created' || outcome.kind === 'signed-in', `It says ${outcome.kind}`);
  assert.equal(outcome.email, accountOf(this));
});

Given('a sign-in link that has expired', async function (this: GameWorld) {
  await this.driver.finishFirstAccess(this.player);
  this.account = emailOf(this.player);
  await this.driver.requestSignInLink(this.player, this.account);
  await this.driver.expireTheSignInLink(this.account);
});

When('the player opens it', async function (this: GameWorld) {
  await this.driver.openTheSignInLink(this.player, accountOf(this));
});

Then('the player is told the link has expired', async function (this: GameWorld) {
  assert.deepEqual(await outcomeSeenBy(this, this.player), { kind: 'expired' });
});

Then('can request a new one', async function (this: GameWorld) {
  await this.driver.requestAnotherSignInLink(this.player);
  assert.equal(await this.driver.signInLinksSentTo(accountOf(this)), 2);
  assert.equal((await this.driver.signInWaitSeenBy(this.player))?.sentTo, accountOf(this));
});

Given(
  'a player who has requested a sign-in link for {string}',
  async function (this: GameWorld, email: string) {
    await this.driver.finishFirstAccess(this.player);
    this.account = email;
    await this.driver.requestSignInLink(this.player, email);
  },
);

Then(
  'the player sees that the link was sent to {string}',
  async function (this: GameWorld, email: string) {
    assert.equal((await this.driver.signInWaitSeenBy(this.player))?.sentTo, email);
  },
);

Then('can send it again after {int} seconds', async function (this: GameWorld, seconds: number) {
  const askedAt = Date.now();
  const wait = await this.driver.signInWaitSeenBy(this.player);
  const left = wait?.resendInSeconds;
  assert.ok(left !== undefined && left <= seconds && left > seconds - 5, `It asks for ${left} s`);
  await this.driver.resendTheSignInLink(this.player);
  assert.ok(Date.now() - askedAt >= (left - 1) * 1000, 'It sent the link again before the wait');
  assert.equal(await this.driver.signInLinksSentTo(accountOf(this)), 2);
});

Given(
  'a player who opened "Sign in or create your account" from the settings',
  async function (this: GameWorld) {
    await existingAccount(this);
    await this.driver.openSettings(this.player);
    assert.equal(await this.driver.openTheSignIn(this.player), true);
  },
);

When('the player signs in by opening the link', async function (this: GameWorld) {
  await this.driver.requestSignInLink(this.player, accountOf(this));
  await this.driver.openTheSignInLink(this.player, accountOf(this));
  await this.driver.continueAfterSigningIn(this.player);
});

Then('is back in the settings', async function (this: GameWorld) {
  assert.equal(await this.driver.placeOf(this.player), 'settings');
});

Given(/^a player without an account on (.+)$/, async function (this: GameWorld, where: string) {
  const place = PLACES[where];
  assert.ok(place, `The steps do not know "${where}"`);
  await this.driver.finishFirstAccess(this.player);
  if (place === 'home') await this.driver.openTheHome(this.player);
  if (place === 'settings') await this.driver.openSettings(this.player);
  if (place === 'end-of-the-game' || place === 'history') {
    await this.driver.playGames(this.player, 1);
  }
  if (place === 'history') await this.driver.openTheHistory(this.player);
  assert.equal(await this.driver.placeOf(this.player), place);
});

Then('the player can open "Sign in or create your account"', async function (this: GameWorld) {
  assert.equal(await this.driver.openTheSignIn(this.player), true);
});

When('chooses to sign in to that account', async function (this: GameWorld) {
  await this.driver.signIn(this.player, accountOf(this));
});
