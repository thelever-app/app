import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { type Category, isCategory } from '@thelever-app/game';
import type { InvitationMethod, RoundSetting, RoundView } from '../support/driver.ts';
import { GAP_DILEMMA_IDS, TWO_OPTION_DILEMMA_IDS } from '../support/test-catalog.ts';
import { SOMEONE, type GameWorld } from '../support/world.ts';
import { aFreeRoundFor, createsADilemma, hasAnAccount, myDilemmaOf } from './my-dilemmas.steps.ts';

/** Test data: a valid code that no room of the scenario has, since the scenario creates none. */
const UNKNOWN_ROOM_CODE = 'ZZZZZ';

/** The name the steps give to someone who joins with a nickname another player already has. */
function namesakeOf(nickname: string): string {
  return `${nickname}, the second one`;
}

// Opening the room

Given('a device that has completed the first access', async function (this: GameWorld) {
  this.player = SOMEONE.player;
  await this.driver.finishFirstAccess(this.player);
});

Given('an existing room in the lobby', async function (this: GameWorld) {
  await this.host();
});

When(
  /^the player uses the room's (invitation link|code|QR)$/,
  async function (this: GameWorld, method: InvitationMethod) {
    await this.host();
    await this.driver.openInvitation(this.player, method);
  },
);

When('confirms a nickname', async function (this: GameWorld) {
  await this.driver.confirmNickname(this.player, this.player);
  this.inRoom.add(this.player);
});

Then('the player enters the lobby', async function (this: GameWorld) {
  assert.ok(await this.driver.isInTheLobby(this.player));
});

Then('sees who is in the room', async function (this: GameWorld) {
  const seen = (await this.driver.playersSeenBy(this.player)).map(({ nickname }) => nickname);
  assert.deepEqual(seen, [...this.inRoom]);
});

Given('a nominal room created by {string}', async function (this: GameWorld, host: string) {
  await this.hostIs(host);
  assert.equal((await this.driver.settingsSeenBy(host)).variant, 'nominal');
});

Given(
  'a room marked as adults only with {int} players',
  async function (this: GameWorld, count: number) {
    await this.driver.changeSettings(await this.host(), { adultsOnly: true });
    for (let number = 2; number <= count; number++) await this.isInTheRoom(`Player ${number}`);
  },
);

Given('a player who last played as {string}', async function (this: GameWorld, nickname: string) {
  this.player = SOMEONE.anotherPlayer;
  await this.driver.lastPlayedAs(this.player, nickname);
});

When('the player opens an invitation link', async function (this: GameWorld) {
  await this.host();
  await this.driver.openInvitation(this.player, 'invitation link');
});

Then('the nickname field shows {string}', async function (this: GameWorld, nickname: string) {
  assert.equal(await this.driver.nicknameFieldSeenBy(this.player), nickname);
});

When('a player opens its invitation link', async function (this: GameWorld) {
  this.player = SOMEONE.anotherPlayer;
  await this.driver.openInvitation(this.player, 'invitation link');
});

Then(
  'the player sees that the room belongs to {string} and is nominal before entering',
  async function (this: GameWorld, host: string) {
    const preview = await this.driver.roomPreviewSeenBy(this.player);
    assert.equal(preview?.host, host);
    assert.equal(preview?.variant, 'nominal');
    assert.equal(await this.driver.isInTheRoom(this.player), false);
  },
);

Then(
  'the player sees that the room is for adults only and has {int} players before entering',
  async function (this: GameWorld, count: number) {
    const preview = await this.driver.roomPreviewSeenBy(this.player);
    assert.equal(preview?.adultsOnly, true);
    assert.equal(preview?.playerCount, count);
    assert.equal(await this.driver.isInTheRoom(this.player), false);
  },
);

Given('a player on the join screen', function (this: GameWorld) {
  this.player = SOMEONE.player;
});

When(
  'the player types the 5 characters of the code of an existing room',
  async function (this: GameWorld) {
    const code = await this.driver.roomCodeSeenBy(await this.host());
    await this.driver.typeRoomCode(this.player, code);
  },
);

Then('the player still sees the join screen', async function (this: GameWorld) {
  assert.ok(await this.driver.isOnJoinCodeScreen(this.player), 'the code went through by itself');
});

Then('sees that room after pressing the button to enter', async function (this: GameWorld) {
  await this.driver.enterTypedCode(this.player);
  const preview = await this.driver.roomPreviewSeenBy(this.player);
  assert.equal(preview?.host, await this.host());
});

Given('a player on the screen to create a room', async function (this: GameWorld) {
  this.player = SOMEONE.player;
  await this.driver.openRoomCreation(this.player);
});

When('the player chooses to join with a code', async function (this: GameWorld) {
  await this.driver.chooseToJoinWithACode(this.player);
});

Then('the player sees the join screen', async function (this: GameWorld) {
  assert.ok(await this.driver.isOnJoinCodeScreen(this.player));
});

When('a player enters a code that does not match any room', async function (this: GameWorld) {
  this.player = SOMEONE.player;
  await this.driver.typeRoomCode(this.player, UNKNOWN_ROOM_CODE);
  await this.driver.enterTypedCode(this.player);
});

Then('the player is told the room does not exist', async function (this: GameWorld) {
  assert.equal(await this.driver.joinRefusalSeenBy(this.player), 'room-does-not-exist');
  assert.equal(await this.driver.roomPreviewSeenBy(this.player), undefined);
});

// Entering the room

Given('a room with {int} players', async function (this: GameWorld, count: number) {
  await this.host();
  for (let number = 2; number <= count; number++) await this.isInTheRoom(`Player ${number}`);
});

When('another player tries to join', async function (this: GameWorld) {
  this.player = SOMEONE.anotherPlayer;
  await this.driver.tryToJoinRoom(this.player);
});

Then('the player is told the room is full', async function (this: GameWorld) {
  assert.equal(await this.driver.joinRefusalSeenBy(this.player), 'room-full');
});

Given('a room marked as adults only', async function (this: GameWorld) {
  await this.driver.changeSettings(await this.host(), { adultsOnly: true });
});

When(
  'a player who declared an age of {int} tries to join',
  async function (this: GameWorld, age: number) {
    this.player = SOMEONE.anotherPlayer;
    await this.driver.newDevice(this.player, { country: 'ES' });
    await this.driver.openApp(this.player);
    await this.driver.declareAge(this.player, age);
    await this.driver.acceptTerms(this.player);
    await this.driver.giveGameConsent(this.player);
    await this.driver.answerCookieConsent(this.player);
    await this.driver.tryToJoinRoom(this.player);
  },
);

Then('the player is told the room is for adults only', async function (this: GameWorld) {
  assert.equal(await this.driver.joinRefusalSeenBy(this.player), 'adults-only');
});

Then('does not enter the room', async function (this: GameWorld) {
  assert.equal(await this.driver.isInTheRoom(this.player), false);
});

// Coming back after being expelled

/**
 * The host expels `player` from the lobby, while they are connected or, if so, away. Marta stays
 * with the host, so they can play the game.
 */
async function expelFromTheLobby(
  world: GameWorld,
  player: string,
  host: string,
  away = false,
): Promise<void> {
  await world.hostIs(host);
  await world.isInTheRoom('Marta');
  await world.isInTheRoom(player);
  if (away) await world.driver.disconnect(player);
  await world.driver.expel(host, player);
  world.inRoom.delete(player);
  world.expelled.push(player);
}

Given(
  '{string} was expelled from the lobby of {string}',
  async function (this: GameWorld, player: string, host: string) {
    await expelFromTheLobby(this, player, host);
  },
);

Given(
  '{string} was expelled from the lobby of {string} while he was disconnected',
  async function (this: GameWorld, player: string, host: string) {
    await expelFromTheLobby(this, player, host, true);
  },
);

Given(
  '{string} and {string} were expelled from the lobby of {string}',
  async function (this: GameWorld, first: string, second: string, host: string) {
    await expelFromTheLobby(this, first, host);
    await expelFromTheLobby(this, second, host);
  },
);

Given(
  '{string} has asked {string} to come back after being expelled',
  async function (this: GameWorld, player: string, host: string) {
    await expelFromTheLobby(this, player, host);
    await this.driver.tryToJoinRoom(player);
    assert.ok(await this.driver.waitsToComeBack(player), `${player} does not wait to come back`);
  },
);

Given(
  '{string} has asked {string} to come back',
  async function (this: GameWorld, player: string, host: string) {
    await this.driver.tryToJoinRoom(player);
    assert.equal(await this.driver.requestToComeBackSeenBy(host), player);
  },
);

When('{string} tries to join that game again', async function (this: GameWorld, player: string) {
  await this.driver.tryToJoinRoom(player);
});

When('{string} asks to come back', async function (this: GameWorld, player: string) {
  await this.driver.tryToJoinRoom(player);
});

When('both ask to come back at the same time', async function (this: GameWorld) {
  // The room server takes them one after the other.
  for (const player of this.expelled) await this.driver.tryToJoinRoom(player);
});

When('{string} reconnects to the room', async function (this: GameWorld, player: string) {
  await this.driver.reconnect(player);
});

When(
  '{string} lets {string} back in',
  async function (this: GameWorld, host: string, player: string) {
    await this.driver.answerRequestToComeBack(host, player, true);
    this.inRoom.add(player);
  },
);

When(
  '{string} does not let {string} back in',
  async function (this: GameWorld, host: string, player: string) {
    await this.driver.answerRequestToComeBack(host, player, false);
  },
);

When('{string} cancels the request', async function (this: GameWorld, player: string) {
  await this.driver.cancelRequestToComeBack(player);
});

Then('{string} does not enter the room', async function (this: GameWorld, player: string) {
  assert.equal(await this.driver.isInTheRoom(player), false);
});

Then(
  '{string} waits for {string} to let him back in',
  async function (this: GameWorld, player: string, host: string) {
    assert.equal(await this.host(), host);
    assert.ok(await this.driver.waitsToComeBack(player), `${player} does not wait to come back`);
  },
);

Then(
  '{string} is asked whether to let {string} back in',
  async function (this: GameWorld, host: string, player: string) {
    assert.equal(await this.driver.requestToComeBackSeenBy(host), player);
  },
);

Then(
  '{string} is no longer asked whether to let {string} back in',
  async function (this: GameWorld, host: string, player: string) {
    assert.notEqual(await this.driver.requestToComeBackSeenBy(host), player);
  },
);

Then('{string} enters the lobby', async function (this: GameWorld, player: string) {
  assert.ok(await this.driver.isInTheLobby(player), `${player} is not in the lobby`);
});

Then(
  '{string} joins the {word} round like any player who joins late',
  async function (this: GameWorld, player: string, ordinal: string) {
    const round = roundCalled(ordinal);
    assert.equal(await this.driver.dilemmaShownTo(player), round);
    assert.ok(await this.driver.canAnswer(player), `${player} cannot answer`);
    assert.deepEqual(
      await this.driver.didNotVoteRecordedFor(player),
      Array.from({ length: round - 1 }, (_, index) => index + 1),
    );
  },
);

Then(
  '{string} is told he cannot join this game again',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.joinRefusalSeenBy(player), 'expelled');
    assert.equal(await this.driver.isInTheRoom(player), false);
  },
);

Then(
  '{string} cannot ask again to come back to this game',
  async function (this: GameWorld, player: string) {
    await this.driver.tryToJoinRoom(player);
    assert.equal(await this.driver.joinRefusalSeenBy(player), 'expelled');
    assert.equal(await this.driver.waitsToComeBack(player), false);
    assert.equal(await this.driver.requestToComeBackSeenBy(await this.host()), undefined);
  },
);

Then('{string} is asked about one of them', async function (this: GameWorld, host: string) {
  const asked = await this.driver.requestToComeBackSeenBy(host);
  assert.ok(asked && this.expelled.includes(asked), `${host} is asked about ${asked}`);
  this.player = asked;
});

Then('once she answers, about the other', async function (this: GameWorld) {
  const host = await this.host();
  await this.driver.answerRequestToComeBack(host, this.player, true);
  const other = this.expelled.find((player) => player !== this.player);
  assert.equal(await this.driver.requestToComeBackSeenBy(host), other);
});

// Avatars and nicknames

Given(
  'a room with {string} and {string}',
  async function (this: GameWorld, host: string, guest: string) {
    await this.hostIs(host);
    await this.isInTheRoom(guest);
  },
);

Then(
  'the player sees the avatars of {string} and {string} before entering',
  async function (this: GameWorld, first: string, second: string) {
    const inside = await this.driver.playersSeenBy(await this.host());
    const avatarOf = (nickname: string) =>
      inside.find((seen) => seen.nickname === nickname)?.avatar;
    const preview = await this.driver.roomPreviewSeenBy(this.player);
    assert.deepEqual(preview?.avatars, [avatarOf(first), avatarOf(second)]);
    assert.equal(await this.driver.isInTheRoom(this.player), false);
  },
);

Given('a room where some avatars are already taken', async function (this: GameWorld) {
  await this.isInTheRoom('Luis');
  await this.isInTheRoom('Marta');
});

Then(
  'the player sees a random avatar that nobody in the room has',
  async function (this: GameWorld) {
    this.avatar = await this.driver.avatarSeenBy(this.player);
    const inside = await this.driver.playersSeenBy(await this.host());
    assert.ok(inside.length > 1, 'nobody else is in the room');
    assert.ok(
      inside.every(({ avatar }) => avatar !== this.avatar),
      'someone in the room has the same avatar',
    );
  },
);

Then('enters the room with it if they do not change it', async function (this: GameWorld) {
  await this.driver.confirmNickname(this.player, this.player);
  this.inRoom.add(this.player);
  const own = (await this.driver.playersSeenBy(this.player)).find(
    ({ nickname }) => nickname === this.player,
  );
  assert.equal(own?.avatar, this.avatar);
});

Given('a player who has opened an invitation link', async function (this: GameWorld) {
  this.player = SOMEONE.anotherPlayer;
  await this.host();
  await this.driver.openInvitation(this.player, 'invitation link');
});

Given('a player in the lobby', async function (this: GameWorld) {
  this.player = SOMEONE.player;
  await this.isInTheRoom(this.player);
});

When('the player chooses another avatar', async function (this: GameWorld) {
  const before = await this.driver.avatarSeenBy(this.player);
  this.avatar = await this.driver.chooseAnotherAvatar(this.player);
  assert.notEqual(this.avatar, before, 'the avatar did not change');
});

When('joins the room', async function (this: GameWorld) {
  await this.driver.confirmNickname(this.player, this.player);
  this.inRoom.add(this.player);
});

Then(
  /^everyone in the lobby sees (?:the new avatar|the player with that avatar)$/,
  async function (this: GameWorld) {
    for (const viewer of this.inRoom) {
      const seen = await this.driver.playersSeenBy(viewer);
      const avatar = seen.find(({ nickname }) => nickname === this.player)?.avatar;
      assert.equal(avatar, this.avatar, `${viewer} does not see the avatar of ${this.player}`);
    }
  },
);

When(
  '{string} changes his nickname to {string}',
  async function (this: GameWorld, player: string, nickname: string) {
    this.avatar = await this.avatarOf(player);
    await this.isInTheRoom(SOMEONE.anotherPlayer);
    await this.driver.changeNickname(player, nickname);
  },
);

Then(
  'everyone in the lobby sees {string} with the avatar {string} had',
  async function (this: GameWorld, nickname: string, player: string) {
    for (const viewer of this.inRoom) {
      const seen = await this.driver.playersSeenBy(viewer);
      const avatar = seen.find((candidate) => candidate.nickname === nickname)?.avatar;
      assert.equal(
        avatar,
        this.avatar,
        `${viewer} does not see ${nickname} with the avatar of ${player}`,
      );
    }
  },
);

Given(
  'a lobby with {string} and {string}, who have the same avatar',
  async function (this: GameWorld, first: string, second: string) {
    await this.hostIs(first);
    await this.isInTheRoom(second);
    await this.driver.chooseAvatar(second, await this.avatarOf(first));
    assert.equal(await this.avatarOf(second), await this.avatarOf(first));
  },
);

When(
  '{string} tries to change his nickname to {string}',
  async function (this: GameWorld, player: string, nickname: string) {
    this.player = player;
    await this.driver.changeNickname(player, nickname);
  },
);

Then('{string} keeps his nickname', async function (this: GameWorld, player: string) {
  assert.equal(await this.driver.nicknameOfIn(await this.host(), player), player);
});

Then('is asked to choose another nickname or another avatar', async function (this: GameWorld) {
  assert.ok(await this.driver.askedToChooseAnotherAvatar(this.player));
});

Then(
  '{string} sees the edit mark on his own avatar',
  async function (this: GameWorld, player: string) {
    this.player = player;
    assert.ok((await this.driver.editMarksSeenBy(player)).includes(player));
  },
);

Then("on nobody else's", async function (this: GameWorld) {
  // Someone else in the lobby, whose row has nothing to edit.
  await this.isInTheRoom(SOMEONE.anotherPlayer);
  assert.deepEqual(await this.driver.editMarksSeenBy(this.player), [this.player]);
});

Given('a lobby with a player called {string}', async function (this: GameWorld, nickname: string) {
  await this.isInTheRoom(nickname);
});

When(
  '{string} joins with the avatar of {string}',
  async function (this: GameWorld, player: string, owner: string) {
    this.player = player;
    this.avatar = await this.avatarOf(owner);
    await this.driver.openInvitation(player, 'invitation link');
    await this.driver.chooseAvatar(player, this.avatar);
    await this.driver.confirmNickname(player, player);
    this.inRoom.add(player);
    this.viewers = [owner, player];
  },
);

Then('both players are in the room with the same avatar', async function (this: GameWorld) {
  const inside = await this.driver.playersSeenBy(await this.host());
  for (const player of this.viewers) {
    const seen = inside.find(({ nickname }) => nickname === player);
    assert.ok(seen, `${player} is not in the room`);
    assert.equal(seen.avatar, this.avatar, `${player} does not have the shared avatar`);
  }
});

When(
  'another player opens its invitation link and types the nickname {string}',
  async function (this: GameWorld, nickname: string) {
    this.player = SOMEONE.anotherPlayer;
    await this.driver.openInvitation(this.player, 'invitation link');
    await this.driver.typeNickname(this.player, nickname);
    this.nickname = nickname;
  },
);

Then(
  'the player is told that someone called {string} is already in the room',
  async function (this: GameWorld, nickname: string) {
    assert.equal(await this.driver.namesakeWarningSeenBy(this.player), nickname);
  },
);

Then('can still join', async function (this: GameWorld) {
  assert.ok(this.nickname, 'no step typed a nickname');
  await this.driver.confirmNickname(this.player, this.nickname);
  assert.ok(await this.driver.isInTheRoom(this.player), `${this.player} could not join`);
});

When(
  /^a player called "([^"]*)" tries to take the avatar of "([^"]*)" (when joining|in the lobby)$/,
  async function (this: GameWorld, nickname: string, owner: string, moment: string) {
    this.player = namesakeOf(owner);
    this.avatar = await this.avatarOf(owner);
    if (moment === 'when joining') {
      await this.driver.openInvitation(this.player, 'invitation link');
      await this.driver.chooseAvatar(this.player, this.avatar);
      await this.driver.confirmNickname(this.player, nickname);
    } else {
      await this.isInTheRoom(this.player, nickname);
      await this.driver.chooseAvatar(this.player, this.avatar);
    }
  },
);

Then('the player does not get that avatar', async function (this: GameWorld) {
  const inside = await this.driver.playersSeenBy(await this.host());
  const lookalikes = inside.filter(({ avatar }) => avatar === this.avatar);
  assert.equal(lookalikes.length, 1, 'two players share the nickname and the avatar');
});

Then('is asked to choose another one', async function (this: GameWorld) {
  assert.ok(await this.driver.askedToChooseAnotherAvatar(this.player));
});

When('another player joins as {string}', async function (this: GameWorld, nickname: string) {
  this.viewers = [nickname, namesakeOf(nickname)];
  await this.isInTheRoom(namesakeOf(nickname), nickname);
});

Then('both players are in the room', async function (this: GameWorld) {
  assert.equal(this.viewers.length, 2, 'no step said who the two players are');
  for (const player of this.viewers) {
    assert.ok(await this.driver.isInTheRoom(player), `${player} is not in the room`);
  }
});

Then('each one is distinguished by their avatar', async function (this: GameWorld) {
  const [first] = this.viewers;
  assert.ok(first, 'no step said who the two players are');
  const namesakes = (await this.driver.playersSeenBy(await this.host())).filter(
    ({ nickname }) => nickname === first,
  );
  assert.equal(namesakes.length, 2);
  assert.notEqual(namesakes[0]?.avatar, namesakes[1]?.avatar);
});

// The rounds in the lobby

/** That round of the room as `viewer` sees it. */
async function roundSeenBy(world: GameWorld, viewer: string, round: number): Promise<RoundView> {
  const seen = (await world.driver.roundsSeenBy(viewer))[round - 1];
  assert.ok(seen, `${viewer} sees no round ${round}`);
  return seen;
}

/** A random round of that category, with any content, as the lobby sets it. */
function randomRoundOf(category: Category): RoundSetting & RoundView {
  return { origin: 'random', categories: [category], content: { age: 'any', compromising: 'any' } };
}

/** The dilemma the scenario calls by that name: one of the player, or one of the catalog. */
function dilemmaNamed(world: GameWorld, name: string): string {
  return world.myDilemmas.get(name) ?? world.dilemmaCalled(name);
}

/** The round is specific or new, as the host sets it if it is random. */
async function roundForADilemma(world: GameWorld, round: number): Promise<void> {
  const host = await world.host();
  if ((await roundSeenBy(world, host, round)).origin === 'random') {
    assert.ok(await world.driver.tryToSetRound(host, round, { origin: 'specific' }));
  }
}

/** `player` puts in that round a dilemma of the catalog that is in no round. */
async function putsADilemma(world: GameWorld, player: string, round: number): Promise<void> {
  await roundForADilemma(world, round);
  await world.isInTheRoom(player);
  world.dilemmaId = await world.unusedDilemma();
  world.round = round;
  world.player = player;
  assert.ok(await world.driver.chooseRoundDilemma(player, round, world.dilemmaId, 'catalog'));
}

/** Who else tried to put the dilemma of a round, after the first. */
const latecomers = new WeakMap<GameWorld, string>();

Given(
  '{string} is in the lobby of the room of {string}',
  async function (this: GameWorld, player: string, host: string) {
    await this.hostIs(host);
    await this.isInTheRoom(player);
  },
);

When(
  '{string} adds a round and sets it as random from {string}',
  async function (this: GameWorld, player: string, category: string) {
    assert.ok(isCategory(category), `${category} is not a category`);
    assert.ok(await this.driver.tryToAddRound(player), `${player} cannot add a round`);
    const round = (await this.driver.roundsSeenBy(player)).length;
    assert.ok(await this.driver.tryToSetRound(player, round, randomRoundOf(category)));
    this.round = round;
    this.categories = [category];
  },
);

Then('everyone in the lobby sees the new round', async function (this: GameWorld) {
  const { round } = this;
  assert.ok(round, 'no step added a round');
  for (const viewer of this.inRoom) {
    const rounds = await this.driver.roundsSeenBy(viewer);
    assert.equal(rounds.length, round, viewer);
    assert.deepEqual(rounds[round - 1], randomRoundOf(this.categories[0]!), viewer);
  }
});

// As a Given the host sets the round; as a Then, every player sees it so.
Given(
  /^round (\d+) is (specific|new) and has no dilemma$/,
  async function (this: GameWorld, round: string, origin: string) {
    const position = Number(round);
    if (this.settingUp) {
      assert.ok(
        await this.driver.tryToSetRound(await this.host(), position, {
          origin: origin === 'new' ? 'new' : 'specific',
        }),
        `round ${round} cannot be ${origin}`,
      );
    }
    for (const viewer of this.inRoom) {
      assert.deepEqual(
        await roundSeenBy(this, viewer, position),
        { origin, putBy: null, dilemmaId: null },
        viewer,
      );
    }
  },
);

Given('{string} has an account', async function (this: GameWorld, player: string) {
  await hasAnAccount(this, player);
});

When(
  '{string} creates a dilemma for round {int} from the lobby',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    this.player = player;
    this.round = round;
    this.preview = await this.driver.previewDilemmaForRound(player, round);
  },
);

When('it passes the automatic filter', async function (this: GameWorld) {
  assert.equal(this.preview?.verdict, 'approved');
  this.saved = await this.driver.saveFromThePreview(this.player);
  assert.ok(this.saved.saved, 'The dilemma was not saved');
  this.myDilemma = { dilemmaId: this.saved.dilemmaId, creator: this.player };
  this.dilemmaId = this.saved.dilemmaId;
});

// Until the reveal, only who put it sees which dilemma a round plays.
Then(
  /^round (\d+) plays (?:that dilemma|"([^"]*)")$/,
  async function (this: GameWorld, round: string, name: string | null) {
    const dilemmaId = name == null ? this.dilemmaId : dilemmaNamed(this, name);
    const seen = await roundSeenBy(this, this.player, Number(round));
    assert.ok(seen.origin !== 'random', `round ${round} is random`);
    assert.deepEqual({ putBy: seen.putBy, dilemmaId: seen.dilemmaId }, { putBy: 'you', dilemmaId });
  },
);

Then('it is saved in the dilemmas of {string}', async function (this: GameWorld, player: string) {
  const mine = await this.driver.myDilemmasSeenBy(player);
  assert.ok(
    mine.some(({ dilemmaId }) => dilemmaId === this.dilemmaId),
    'It is not among them',
  );
});

When(
  '{string} saves a dilemma for round {int} that the automatic filter marks as doubtful',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    this.player = player;
    this.saved = await this.driver.createDilemmaForRound(player, round, { traits: ['doubtful'] });
    assert.ok(this.saved.saved && this.saved.status === 'in-review', 'It is not in review');
    this.myDilemma = { dilemmaId: this.saved.dilemmaId, creator: player };
  },
);

Then('round {int} has no dilemma', async function (this: GameWorld, round: number) {
  for (const viewer of this.inRoom) {
    const seen = await roundSeenBy(this, viewer, round);
    assert.ok(seen.origin !== 'random', `round ${round} is random`);
    assert.deepEqual(
      { putBy: seen.putBy, dilemmaId: seen.dilemmaId },
      { putBy: null, dilemmaId: null },
      viewer,
    );
  }
});

When(
  '{string} creates a new dilemma for round {int} from the lobby that fails the automatic filter',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    this.player = player;
    this.saved = await this.driver.createDilemmaForRound(player, round, {
      traits: ['offensive content'],
    });
    this.accepted = this.saved.saved;
  },
);

When(
  '{string} writes a new dilemma for round {int} that mentions a person by name',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    this.player = player;
    this.preview = await this.driver.previewDilemmaForRound(player, round, {
      traits: ['mentions a real person'],
    });
  },
);

Then(
  '{string} is offered to use the gap {string} instead',
  function (this: GameWorld, player: string, gap: string) {
    assert.equal(this.player, player, `${player} wrote no dilemma`);
    assert.equal(gap, 'someone in the group');
    assert.equal(this.preview?.offersTheGap, true);
  },
);

When(
  '{string} searches the catalog for the dilemma of round {int}',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    assert.ok(await this.driver.canChooseRoundDilemma(player, round), `${player} cannot search`);
    this.dilemmas = await this.driver.searchDilemmas(player);
  },
);

Then('only dilemmas suitable for players from 16 are offered', function (this: GameWorld) {
  assert.ok(this.dilemmas.length > 0, 'the search offers nothing');
  for (const dilemmaId of this.dilemmas) {
    assert.equal(this.driver.catalogEntryOf(dilemmaId).minimumAge, 16);
  }
});

When(
  '{string} tries to choose one of his private dilemmas for adults for round {int}',
  async function (this: GameWorld, player: string, round: number) {
    this.dilemmaId = await createsADilemma(this, player, { traits: ['adults only'] });
    await this.isInTheRoom(player);
    this.accepted = await this.driver.chooseRoundDilemma(player, round, this.dilemmaId, 'mine');
  },
);

When(
  '{string} chooses {string} from the catalog for round {int}',
  async function (this: GameWorld, player: string, name: string, round: number) {
    await this.isInTheRoom(player);
    this.player = player;
    this.round = round;
    this.dilemmaId = dilemmaNamed(this, name);
    assert.ok(await this.driver.chooseRoundDilemma(player, round, this.dilemmaId, 'catalog'));
  },
);

Then(
  'the other players see that another player has put the dilemma of round {int}, without its text',
  async function (this: GameWorld, round: number) {
    const others = [...this.inRoom].filter((player) => player !== this.player);
    assert.ok(others.length > 0, 'nobody else is in the lobby');
    for (const other of others) {
      const seen = await roundSeenBy(this, other, round);
      assert.ok(seen.origin !== 'random', `round ${round} is random`);
      assert.deepEqual(
        { putBy: seen.putBy, dilemmaId: seen.dilemmaId },
        { putBy: 'another', dilemmaId: null },
        other,
      );
      assert.equal(await this.driver.roundTextSeenBy(other, round), undefined, other);
    }
  },
);

Given(
  '{string} has the private dilemma {string}',
  async function (this: GameWorld, player: string, name: string) {
    this.myDilemmas.set(name, await createsADilemma(this, player, { question: name }));
  },
);

When(
  '{string} chooses {string} from his dilemmas for round {int}',
  async function (this: GameWorld, player: string, name: string, round: number) {
    await this.isInTheRoom(player);
    this.player = player;
    this.round = round;
    this.dilemmaId = dilemmaNamed(this, name);
    assert.ok(
      await this.driver.ownDilemmasToChoose(player).then((own) => own.includes(this.dilemmaId)),
    );
    assert.ok(await this.driver.chooseRoundDilemma(player, round, this.dilemmaId, 'mine'));
  },
);

Given('{string} has a private dilemma in review', async function (this: GameWorld, player: string) {
  await createsADilemma(this, player, { traits: ['doubtful'] });
});

Then(
  '{string} cannot choose it for round {int}',
  async function (this: GameWorld, player: string, round: number) {
    const { dilemmaId } = myDilemmaOf(this);
    await this.isInTheRoom(player);
    assert.ok(
      !(await this.driver.ownDilemmasToChoose(player)).includes(dilemmaId),
      'It is offered',
    );
    assert.equal(await this.driver.chooseRoundDilemma(player, round, dilemmaId, 'mine'), false);
  },
);

Given('{string} has a private dilemma', async function (this: GameWorld, player: string) {
  await createsADilemma(this, player);
});

When(
  '{string} chooses the dilemma of a specific round',
  async function (this: GameWorld, player: string) {
    this.player = player;
    await this.driver.openRoundPicker(player, await aFreeRoundFor(this, player));
  },
);

Then('the picker opens on his dilemmas', async function (this: GameWorld) {
  assert.equal(await this.driver.pickerTabSeenBy(this.player), 'mine');
});

Given(
  /^"([^"]*)" has put the dilemma of round (\d+)(?: in the room of "([^"]*)")?$/,
  async function (this: GameWorld, player: string, round: string, host: string | null) {
    if (host != null) await this.hostIs(host);
    await putsADilemma(this, player, Number(round));
  },
);

When(
  '{string} puts a dilemma in round {int}',
  async function (this: GameWorld, player: string, round: number) {
    await putsADilemma(this, player, round);
  },
);

// The host is in the lobby too, so someone else is there to see it.
Then('only {string} sees its text', async function (this: GameWorld, player: string) {
  const { round } = this;
  assert.ok(round, 'no step said which round');
  for (const viewer of this.inRoom) {
    const text = await this.driver.roundTextSeenBy(viewer, round);
    assert.equal(text !== undefined, viewer === player, viewer);
  }
});

Then('only {string} can change it or remove it', async function (this: GameWorld, player: string) {
  const { round } = this;
  assert.ok(round, 'no step said which round');
  for (const viewer of this.inRoom) {
    assert.equal(await this.driver.canChooseRoundDilemma(viewer, round), viewer === player, viewer);
    assert.equal(await this.driver.canClearRoundDilemma(viewer, round), viewer === player, viewer);
  }
});

When('{string} empties round {int}', async function (this: GameWorld, host: string, round: number) {
  await this.hostIs(host);
  assert.ok(await this.driver.emptyRound(host, round), `${host} cannot empty round ${round}`);
});

Then(
  '{string} cannot remove round {int}',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    assert.equal(await this.driver.tryToRemoveRound(player, round), false);
    assert.equal((await this.driver.roundsSeenBy(player)).length >= round, true);
  },
);

When(
  '{string} and {string} put a dilemma in round {int} at the same time',
  async function (this: GameWorld, first: string, second: string, round: number) {
    await this.isInTheRoom(second);
    await putsADilemma(this, first, round);
    const another = await this.unusedDilemma();
    assert.equal(await this.driver.chooseRoundDilemma(second, round, another, 'catalog'), false);
    latecomers.set(this, second);
  },
);

Then(
  'round {int} gets the dilemma of the first of them',
  async function (this: GameWorld, round: number) {
    const seen = await roundSeenBy(this, this.player, round);
    assert.ok(
      seen.origin !== 'random' && seen.putBy === 'you' && seen.dilemmaId === this.dilemmaId,
    );
    const second = latecomers.get(this);
    assert.ok(second, 'nobody came second');
    const other = await roundSeenBy(this, second, round);
    assert.ok(other.origin !== 'random' && other.putBy === 'another', `${second} got it`);
  },
);

Then(
  'the other is told that another player has just put the dilemma of round {int}',
  async function (this: GameWorld, round: number) {
    const second = latecomers.get(this);
    assert.ok(second, 'nobody came second');
    assert.equal(await this.driver.roundTakenToldTo(second), round);
  },
);

Then('no player in the lobby sees who put it', async function (this: GameWorld) {
  const { round } = this;
  assert.ok(round, 'no step said which round');
  for (const viewer of this.inRoom) {
    assert.deepEqual(await this.driver.choosersSeenBy(viewer), [], viewer);
  }
});

Then(
  'round {int} plays a random dilemma from every category',
  async function (this: GameWorld, round: number) {
    const host = await this.host();
    const rounds = await this.driver.roundsSeenBy(host);
    const dilemmas = await this.driver.dilemmasOfTheGame();
    assert.equal(dilemmas.length, rounds.length, 'the game does not play every round');
    const dilemmaId = dilemmas[round - 1];
    assert.ok(dilemmaId, `the game plays no round ${round}`);
    assert.equal(this.driver.catalogEntryOf(dilemmaId).minimumAge, 16);
  },
);

// Joining once the game has started

const ROUNDS: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4 };

/** The round the scenario names. */
function roundCalled(ordinal: string): number {
  const position = ROUNDS[ordinal];
  assert.ok(position, `the scenario says the "${ordinal}" round`);
  return position;
}

/** Ana hosts Luis and Marta in a game of three dilemmas, which starts once a step needs it. */
async function gameOfThree(world: GameWorld): Promise<void> {
  await world.hostIs('Ana');
  await world.isInTheRoom('Luis');
  await world.isInTheRoom('Marta');
  world.dilemmaCount = 3;
  world.requestGame();
}

Given(
  'a game on the decision phase of its {word} round',
  async function (this: GameWorld, ordinal: string) {
    await gameOfThree(this);
    await this.toRound(roundCalled(ordinal));
  },
);

Given(
  'a game on the reveal of its {word} round',
  async function (this: GameWorld, ordinal: string) {
    await gameOfThree(this);
    await this.toRevealOf(roundCalled(ordinal));
  },
);

/**
 * A nominal game of Ana, Luis and Marta playing those dilemmas, one per round, on the decision phase
 * of the round in that position.
 */
async function nominalGameOn(world: GameWorld, position: number, dilemmaIds: readonly string[]) {
  await gameOfThree(world);
  assert.equal((await world.driver.settingsSeenBy('Ana')).variant, 'nominal');
  world.dilemmaCount = dilemmaIds.length;
  await world.driver.setRounds(
    'Ana',
    dilemmaIds.map((dilemmaId) => ({ origin: 'specific', dilemmaId })),
  );
  await world.toRound(position);
}

Given(
  'a nominal game on the decision phase of its {word} round',
  async function (this: GameWorld, ordinal: string) {
    // Without the gap, so whoever joins is predicted like everyone else.
    await nominalGameOn(this, roundCalled(ordinal), TWO_OPTION_DILEMMA_IDS.slice(0, 3));
  },
);

Given(
  'a nominal game of {int} rounds with the gap on the decision phase of its {word} round',
  async function (this: GameWorld, rounds: number, ordinal: string) {
    await nominalGameOn(this, roundCalled(ordinal), GAP_DILEMMA_IDS.slice(0, rounds));
  },
);

Given(
  '{string} joined a nominal game on its {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    await nominalGameOn(this, roundCalled(ordinal), TWO_OPTION_DILEMMA_IDS.slice(0, 3));
    await this.isInTheRoom(player);
  },
);

When('a player joins the room', async function (this: GameWorld) {
  this.player = SOMEONE.anotherPlayer;
  await this.isInTheRoom(this.player);
});

Then('the player can answer the {word} dilemma', async function (this: GameWorld, ordinal: string) {
  assert.equal(await this.driver.dilemmaShownTo(this.player), roundCalled(ordinal));
  assert.ok(await this.driver.canAnswer(this.player), `${this.player} cannot answer`);
});

Then(
  'the player is recorded as {string} for the first two dilemmas',
  async function (this: GameWorld, recorded: string) {
    assert.equal(recorded, 'did not vote');
    assert.deepEqual(await this.driver.didNotVoteRecordedFor(this.player), [1, 2]);
  },
);

Then(
  'the player sees the reveal of the {word} dilemma',
  async function (this: GameWorld, ordinal: string) {
    // A member of a sent game sees its result on their own, with no round in common.
    const position = this.hasSentGame
      ? await this.driver.sentRevealShownTo(this.player)
      : (await this.driver.revealSeenBy(this.player))?.position;
    assert.equal(position, roundCalled(ordinal));
  },
);

Then(
  '{string} makes no predictions in the {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    assert.equal(await this.driver.dilemmaShownTo(player), roundCalled(ordinal));
    assert.deepEqual(await this.driver.playersToPredictBy(player), []);
  },
);

Then(
  'nobody predicts the vote of {string} in the {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    for (const other of this.present().filter((present) => present !== player)) {
      assert.equal(await this.driver.dilemmaShownTo(other), roundCalled(ordinal));
      assert.ok(
        !(await this.driver.playersToPredictBy(other)).includes(player),
        `${other} predicts ${player}`,
      );
    }
  },
);

Then(
  'in the {word} round {string} predicts the votes of the others',
  async function (this: GameWorld, ordinal: string, player: string) {
    await this.toRound(roundCalled(ordinal));
    const others = this.present().filter((present) => present !== player);
    assert.deepEqual((await this.driver.playersToPredictBy(player)).sort(), others.sort());
  },
);

Then(
  'the others predict the vote of {string} in the {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    for (const other of this.present().filter((present) => present !== player)) {
      assert.equal(await this.driver.dilemmaShownTo(other), roundCalled(ordinal));
      assert.ok(
        (await this.driver.playersToPredictBy(other)).includes(player),
        `${other} does not predict ${player}`,
      );
    }
  },
);

Then(
  '{string} is not the person in the gap of the {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    const person = (await this.driver.peopleInTheGap()).get(roundCalled(ordinal));
    assert.ok(person !== undefined, 'the round has no gap');
    assert.notEqual(person, player);
  },
);

Then(
  '{string} is the person in the gap of the {word} or the {word} round',
  async function (this: GameWorld, player: string, first: string, second: string) {
    const people = await this.driver.peopleInTheGap();
    const rounds = [roundCalled(first), roundCalled(second)];
    assert.ok(
      rounds.some((round) => people.get(round) === player),
      `${player} takes the gap of neither round: ${JSON.stringify([...people])}`,
    );
  },
);

When('the game reaches the game results', async function (this: GameWorld) {
  await this.toTheResults();
});

Then(
  '{string} appears in the ranking with the points of the {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    const ranking = (await this.driver.rankingSeenBy('Ana')) ?? [];
    assert.ok(
      ranking.some((ranked) => ranked.player === player),
      `${player} is not in the ranking`,
    );
    const scored = (await this.driver.pointsOf(player)).map(({ position }) => position);
    assert.deepEqual(scored, [roundCalled(ordinal)]);
  },
);

// Inviting once the game has started

Then('any player can share the invitation link of the room', async function (this: GameWorld) {
  for (const player of this.present()) {
    assert.ok(await this.driver.canShareInvitationLink(player), `${player} cannot share it`);
  }
});

Then('any player can show the QR and the code of the room', async function (this: GameWorld) {
  for (const player of this.present()) {
    assert.ok(await this.driver.canShowQrFullScreen(player), `${player} cannot show the QR`);
    assert.match(await this.driver.roomCodeSeenBy(player), /^[A-Z0-9]{5}$/);
  }
});

// The lobby, in a grid, and the name of TheLever

Given('a lobby with {int} players', async function (this: GameWorld, count: number) {
  await this.host();
  for (let number = 2; number <= count; number++) await this.isInTheRoom(`Player ${number}`);
});

Then(
  'the lobby shows them in rows of {int} avatars with their nicknames below',
  async function (this: GameWorld, perRow: number) {
    const grid = await this.driver.lobbyGridSeenBy(await this.host());
    assert.deepEqual(grid.rows.slice(0, -1), Array(grid.rows.length - 1).fill(perRow));
    assert.ok(grid.rows.at(-1)! <= perRow, `The last row has ${grid.rows.at(-1)} avatars`);
    assert.equal(grid.nicknamesBelow, true, 'The nicknames are not below the avatars');
  },
);

Given('a room created by {string}', async function (this: GameWorld, host: string) {
  await this.hostIs(host);
});

Then('the player sees the logo and the name of TheLever', async function (this: GameWorld) {
  assert.ok(await this.driver.brandShownTo(this.player), 'The join screen has no TheLever');
});

Then(
  'the player sees the logo and the name of TheLever in the lobby',
  async function (this: GameWorld) {
    assert.equal(await this.driver.isInTheLobby(this.player), true);
    assert.ok(await this.driver.brandShownTo(this.player), 'The lobby has no TheLever');
  },
);
