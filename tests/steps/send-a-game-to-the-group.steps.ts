import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { SentGameSetup } from '../support/driver.ts';
import { ambienceNamed } from '../support/scenario-words.ts';
import { SOMEONE, type GameWorld } from '../support/world.ts';

/** Test data: the group a sender sends to when a step does not name it. */
const SOME_GROUP = ['Luis', 'Marta'] as const;

/** Test data: the nickname the sender plays with when a step does not name it. */
const SOME_SENDER = 'Ana';

/** The sender has the steps to send open and has written someone, as the first step needs. */
async function withSomeoneWritten(world: GameWorld): Promise<void> {
  if ((await world.driver.membersWrittenBy(world.player)).length > 0) return;
  for (const nickname of SOME_GROUP) await world.driver.addMember(world.player, nickname);
}

/** The game the player sends: the one a step set up, or one to some group. */
function setupOf(world: GameWorld): SentGameSetup {
  return world.sendSetup ?? { sender: SOME_SENDER, members: SOME_GROUP };
}

// Sending

When(
  'the player sends to the group a game with {string}, {string} and {string} as {string}',
  async function (this: GameWorld, first: string, second: string, third: string, sender: string) {
    this.memberDevices.set(sender, this.player);
    await this.driver.sendAGame(this.player, { sender, members: [first, second, third] });
  },
);

Then(
  'a sent game is created with {string}, {string}, {string} and {string} as members',
  async function (this: GameWorld, first: string, second: string, third: string, fourth: string) {
    const members = await this.driver.membersOfTheSentGame();
    assert.deepEqual(
      members.map(({ nickname }) => nickname),
      [first, second, third, fourth],
    );
  },
);

Then(
  'the share sheet opens with the message and the link of the sent game',
  async function (this: GameWorld) {
    const shared = await this.driver.invitationSharedBy(this.player);
    assert.ok(shared, 'no share sheet opened on sending');
    assert.equal(shared.sender, await this.driver.senderOfTheSentGame());
    assert.ok(shared.leadsToTheSentGame, 'the link shared does not open the sent game');
  },
);

Then('{string} sees that the game has been sent', async function (this: GameWorld, sender: string) {
  assert.ok(await this.driver.seesTheGameSent(this.deviceOf(sender)));
});

When(
  '{string} sends a game to {string}, {string} and {string}',
  async function (this: GameWorld, sender: string, first: string, second: string, third: string) {
    this.memberDevices.set(sender, this.player);
    await this.driver.openTheScreenToSend(this.player);
    this.avatar = await this.driver.avatarToSendWith(this.player);
    await this.driver.sendAGame(this.player, { sender, members: [first, second, third] });
  },
);

Then(
  '{string} keeps the avatar chosen before sending',
  async function (this: GameWorld, sender: string) {
    const members = await this.driver.membersOfTheSentGame();
    assert.ok(this.avatar, 'no step saw the avatar before sending');
    assert.equal(members.find(({ nickname }) => nickname === sender)?.avatar, this.avatar);
  },
);

Then('no two members of the sent game have the same avatar', async function (this: GameWorld) {
  const avatars = (await this.driver.membersOfTheSentGame()).map(({ avatar }) => avatar);
  assert.equal(new Set(avatars).size, avatars.length);
});

// Who plays

Given('a sender who has added {string}', async function (this: GameWorld, nickname: string) {
  await this.driver.openTheScreenToSend(this.player);
  await this.driver.addMember(this.player, nickname);
  assert.deepEqual(await this.driver.membersWrittenBy(this.player), [nickname]);
});

When('the sender tries to add {string} again', async function (this: GameWorld, nickname: string) {
  this.written = await this.driver.membersWrittenBy(this.player);
  await this.driver.addMember(this.player, nickname);
});

Then('the nickname is not added', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.membersWrittenBy(this.player), this.written);
});

Given('a sender who has added {int} other people', async function (this: GameWorld, count: number) {
  await this.driver.openTheScreenToSend(this.player);
  for (let number = 1; number <= count; number++) {
    await this.driver.addMember(this.player, `Person ${number}`);
  }
  assert.equal((await this.driver.membersWrittenBy(this.player)).length, count);
});

When('the sender tries to add one more', async function (this: GameWorld) {
  this.written = await this.driver.membersWrittenBy(this.player);
  await this.driver.addMember(this.player, 'One more');
});

// The ambience and the settings

Given('a sender who has added only {string}', async function (this: GameWorld, nickname: string) {
  await this.driver.openTheScreenToSend(this.player);
  await this.driver.addMember(this.player, nickname);
});

Given('a sender who declared being {int}', async function (this: GameWorld, age: number) {
  this.player = SOMEONE.anotherPlayer;
  await this.declaredAge(age);
  await this.driver.openTheScreenToSend(this.player);
});

When('the sender reaches the ambience step', async function (this: GameWorld) {
  await withSomeoneWritten(this);
  await this.driver.toTheAmbienceStep(this.player);
});

Then(
  'Classic no filter and Spicy no filter are locked because they need 3 people',
  async function (this: GameWorld) {
    const offered = await this.driver.ambiencesToSendWith(this.player);
    for (const locked of ['classic-no-filter', 'spicy-no-filter']) {
      assert.equal(
        offered.find(({ ambience }) => ambience === locked)?.lockedBecause,
        'too-few-people',
        `${locked} is not locked for needing 3 people`,
      );
    }
  },
);

Then('the settings do not allow an anonymous game', async function (this: GameWorld) {
  await this.driver.toTheSettingsToSend(this.player, 'classic');
  assert.equal(await this.driver.anonymousToSendWith(this.player), false);
});

Then(
  'Spicy and Spicy no filter are locked for being only for adults',
  async function (this: GameWorld) {
    const offered = await this.driver.ambiencesToSendWith(this.player);
    for (const locked of ['spicy', 'spicy-no-filter']) {
      assert.equal(
        offered.find(({ ambience }) => ambience === locked)?.lockedBecause,
        'only-adults',
        `${locked} is not locked for being only for adults`,
      );
    }
  },
);

When('the sender reaches the settings of the game', async function (this: GameWorld) {
  await this.driver.openTheScreenToSend(this.player);
  await withSomeoneWritten(this);
  await this.driver.toTheAmbienceStep(this.player);
  await this.driver.toTheSettingsToSend(this.player, 'classic');
});

Then(
  'the deadline is {int} days, with {int} hours and {int} week as the other options',
  async function (this: GameWorld, days: number, hours: number, weeks: number) {
    assert.deepEqual(await this.driver.deadlinesToSendWith(this.player), {
      chosen: days * 24,
      offered: [hours, days * 24, weeks * 7 * 24],
    });
  },
);

Then('there is no time per dilemma', async function (this: GameWorld) {
  assert.equal(await this.driver.timePerDilemmaToSendWith(this.player), false);
});

Then(
  'the game plays {int} dilemmas, and the sender can set up to {int}',
  async function (this: GameWorld, chosen: number, maximum: number) {
    assert.deepEqual(await this.driver.dilemmasToSendWith(this.player), { chosen, maximum });
  },
);

/** «Predicciones» as the scenarios say it. */
const PREDICTIONS: Readonly<Record<string, 'everyone' | 'three-per-dilemma'>> = {
  everyone: 'everyone',
  '3 per dilemma': 'three-per-dilemma',
};

Then(
  /^the members predict (everyone|3 per dilemma), and the sender can set (everyone|3 per dilemma)$/,
  async function (this: GameWorld, chosen: string, other: string) {
    const setting = await this.driver.predictionsToSendWith(this.player);
    assert.ok(setting, 'the settings have no setting of predictions');
    assert.equal(setting.chosen, PREDICTIONS[chosen]);
    assert.deepEqual([...setting.offered].sort(), [PREDICTIONS[chosen], PREDICTIONS[other]].sort());
  },
);

When('the sender chooses an anonymous game', async function (this: GameWorld) {
  await this.driver.openTheScreenToSend(this.player);
  await withSomeoneWritten(this);
  await this.driver.toTheAmbienceStep(this.player);
  await this.driver.toTheSettingsToSend(this.player, 'classic');
  await this.driver.chooseAnAnonymousGameToSend(this.player);
});

Then('there is no setting of predictions', async function (this: GameWorld) {
  assert.equal(await this.driver.predictionsToSendWith(this.player), undefined);
});

Then('no round can have the players origin', async function (this: GameWorld) {
  const origins = await this.driver.roundOriginsToSendWith(this.player);
  assert.ok(origins.length > 0, 'no round offers where its dilemma comes from');
  // The round the players fill in the lobby: a sent game has no lobby.
  assert.ok(!origins.includes('new'), 'a round can be new');
});

// The message

Given(
  /^a (Classic|Classic no filter|Spicy|Spicy no filter) game of "([^"]*)" with a deadline that ends tomorrow at (\d{2}:\d{2})$/,
  async function (this: GameWorld, ambience: string, sender: string, time: string) {
    // Tomorrow, from today at that time: the deadline of 24 hours.
    this.sendSetup = {
      sender,
      members: SOME_GROUP,
      ambience: ambienceNamed(ambience),
      deadlineHours: 24,
    };
    this.memberDevices.set(sender, this.player);
    await this.driver.openTheScreenToSend(this.player);
    await this.driver.deadlineEndsTomorrowAt(this.player, time);
  },
);

Given('a sender who calls the game {string}', async function (this: GameWorld, name: string) {
  this.sendSetup = { sender: SOME_SENDER, members: SOME_GROUP, name };
  this.memberDevices.set(SOME_SENDER, this.player);
  await this.driver.openTheScreenToSend(this.player);
});

Then(
  'the message says that {string} sent {string}',
  async function (this: GameWorld, sender: string, name: string) {
    const shared = await this.driver.invitationSharedBy(this.deviceOf(sender));
    assert.ok(shared, 'no share sheet opened on sending');
    assert.deepEqual({ sender: shared.sender, name: shared.name }, { sender, name });
  },
);

When('{string} sends it', async function (this: GameWorld, sender: string) {
  await this.driver.sendAGame(this.deviceOf(sender), setupOf(this));
});

Then(
  'the message says that {string} sent it and that it closes tomorrow at {word}',
  async function (this: GameWorld, sender: string, time: string) {
    const shared = await this.driver.invitationSharedBy(this.deviceOf(sender));
    assert.ok(shared, 'no share sheet opened on sending');
    assert.equal(shared.sender, sender);
    assert.deepEqual(shared.closes, { day: 'tomorrow', time });
    assert.ok(shared.leadsToTheSentGame, 'the link shared does not open the sent game');
  },
);

Then('says that it is only for over 18', async function (this: GameWorld) {
  const shared = await this.driver.invitationSharedBy(this.deviceOf(setupOf(this).sender));
  assert.equal(shared?.adultsOnly, true);
});

When('the sender closes the share sheet without sending', async function (this: GameWorld) {
  await this.driver.openTheScreenToSend(this.player);
  await this.driver.closeTheShareSheetOnSending(this.player);
  await this.driver.sendAGame(this.player, setupOf(this));
});

Then('the sender sees that the game has been sent', async function (this: GameWorld) {
  assert.ok(await this.driver.seesTheGameSent(this.player));
});

Then('can share the link again', async function (this: GameWorld) {
  assert.ok(await this.driver.canShareTheSentGameAgain(this.player));
});

// The game consent

Given('the player withdrew the game consent', async function (this: GameWorld) {
  await this.driver.chooseToWithdrawTheGameConsent(this.player);
  await this.driver.confirmTheWithdrawal(this.player);
});

When('the player tries to send a game to the group', async function (this: GameWorld) {
  await this.driver.tryToSendAGame(this.player);
});

Then('the player is asked for the game consent', async function (this: GameWorld) {
  assert.equal(await this.driver.firstAccessScreenOf(this.player), 'game-consent');
  assert.equal(await this.driver.sendScreenSeenBy(this.player), undefined);
});

// Another game to the same group

Given(
  'a sent game of {string} with {string}, {string} and {string} that has closed',
  async function (this: GameWorld, sender: string, first: string, second: string, third: string) {
    this.setUpSentGame({ sender, members: [first, second, third] });
    await this.closeSentGame();
  },
);

When(
  '{string} chooses to send another to the group from the end of the game',
  async function (this: GameWorld, member: string) {
    const device = await this.claimed(member);
    await this.driver.chooseToSendAnother(device);
  },
);

Then(
  '{string} sees the first step with {string}, {string}, {string} and {string} already written',
  async function (
    this: GameWorld,
    member: string,
    first: string,
    second: string,
    third: string,
    fourth: string,
  ) {
    const seen = await this.driver.sendScreenSeenBy(this.deviceOf(member));
    assert.ok(seen, `${member} is not on the steps to send a game`);
    assert.equal(seen.step, 'who');
    assert.deepEqual([seen.sender, ...seen.members], [first, second, third, fourth]);
  },
);

Then('{string} is the sender of the new game', async function (this: GameWorld, member: string) {
  const device = this.deviceOf(member);
  const seen = await this.driver.sendScreenSeenBy(device);
  assert.ok(seen, `${member} is not on the steps to send a game`);
  await this.driver.sendAGame(device, { sender: seen.sender, members: seen.members });
  assert.equal(await this.driver.senderOfTheSentGame(), member);
});

// Sending a dilemma to a group

/** The first step to send a game, as `device` sees it: nobody but the sender written. */
async function seesTheFirstStepAlone(world: GameWorld, device: string): Promise<void> {
  const seen = await world.driver.sendScreenSeenBy(device);
  assert.ok(seen, `${device} is not on the steps to send a game`);
  assert.equal(seen.step, 'who');
  assert.deepEqual(seen.members, []);
}

/** The steps of `device` come with that ambience, and that dilemma as the first round. */
async function setWith(
  world: GameWorld,
  device: string,
  ambience: string,
  dilemmaId: string | undefined,
): Promise<void> {
  assert.equal(await world.driver.ambienceToSendWith(device), ambienceNamed(ambience));
  assert.deepEqual(await world.driver.firstRoundToSendWith(device), {
    origin: 'specific',
    dilemmaId,
  });
}

Given("a player who has voted today's classic dilemma", async function (this: GameWorld) {
  await this.driver.scheduleTheDailyDilemmas();
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
});

When('the player chooses to send it to a group from the result', async function (this: GameWorld) {
  await this.driver.chooseToSendTheDailyDilemma(this.player);
});

Then(
  'the player sees the first step of sending a game with no other nicknames written',
  async function (this: GameWorld) {
    await seesTheFirstStepAlone(this, this.player);
  },
);

Then(
  "the game is set to Classic with today's dilemma as its first round",
  async function (this: GameWorld) {
    await setWith(this, this.player, 'Classic', await this.driver.dailyDilemmaOfToday('classic'));
  },
);

Given(
  'a {word} room of {string} with {string} whose game has ended',
  async function (this: GameWorld, ambience: string, host: string, guest: string) {
    this.beginRoomCreation(host, { ambience: ambienceNamed(ambience) });
    await this.isInTheRoom(guest);
    // The game keeps the ambience the room was created with.
    this.roundsOfTheAmbience = true;
    this.requestEnd();
  },
);

When(
  '{string} chooses to send its second dilemma to a group',
  async function (this: GameWorld, player: string) {
    this.sending = {
      device: player,
      dilemmaId: await this.driver.chooseToSendADilemmaOfTheGame(player, 2),
    };
  },
);

Given(
  'a {word} sent game of {string} with {string}, {string} and {string} that has closed',
  async function (
    this: GameWorld,
    ambience: string,
    sender: string,
    first: string,
    second: string,
    third: string,
  ) {
    this.setUpSentGame({
      sender,
      members: [first, second, third],
      ambience: ambienceNamed(ambience),
    });
    await this.closeSentGame();
  },
);

When(
  '{string} chooses to send its second dilemma to a group from the end of the result',
  async function (this: GameWorld, member: string) {
    const device = await this.claimed(member);
    this.sending = {
      device,
      dilemmaId: await this.driver.chooseToSendADilemmaOfTheSentGame(device, 2),
    };
  },
);

Then(
  '{string} sees the first step of sending a game with no other nicknames written',
  async function (this: GameWorld, player: string) {
    assert.ok(this.sending, `${player} chose no dilemma to send`);
    await seesTheFirstStepAlone(this, this.sending.device);
  },
);

Then(
  'the game is set to {word} with that dilemma as its first round',
  async function (this: GameWorld, ambience: string) {
    assert.ok(this.sending, 'Nobody chose a dilemma to send');
    await setWith(this, this.sending.device, ambience, this.sending.dilemmaId);
  },
);

Given("a player sending today's classic dilemma to a group", async function (this: GameWorld) {
  await this.driver.scheduleTheDailyDilemmas();
  await this.driver.voteTheDailyDilemma(this.player, { worldPrediction: [50, 50] });
  await this.driver.chooseToSendTheDailyDilemma(this.player);
});

When('the player reaches the settings of the game', async function (this: GameWorld) {
  await withSomeoneWritten(this);
  await this.driver.toTheAmbienceStep(this.player);
  const ambience = await this.driver.ambienceToSendWith(this.player);
  assert.ok(ambience, 'The steps come with no ambience');
  await this.driver.toTheSettingsToSend(this.player, ambience);
});

Then(
  "the first round has today's dilemma as its specific dilemma",
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.firstRoundToSendWith(this.player), {
      origin: 'specific',
      dilemmaId: await this.driver.dailyDilemmaOfToday('classic'),
    });
  },
);

Then('the player can change it like any other round', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.roundOriginsToSendWith(this.player), ['random', 'specific']);
});
