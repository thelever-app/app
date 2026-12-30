import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { SOMEONE, type GameWorld } from '../support/world.ts';

/** The dilemmas as the scenarios count them. */
const ORDINALS: Readonly<Record<string, number>> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
};

function ordinalOf(ordinal: string): number {
  const position = ORDINALS[ordinal];
  assert.ok(position, `the scenario says the "${ordinal}" dilemma`);
  return position;
}

/** The positions (from 1) from `from` to `to`. */
function positions(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

/** The sent game of the scenario plays that many dilemmas. */
async function playsDilemmas(world: GameWorld, total: number): Promise<void> {
  await world.sentGame();
  assert.equal(await world.driver.dilemmasOfTheSentGame(), total);
}

/** The member claims their nickname and answers that many dilemmas, every one if none. */
async function answered(world: GameWorld, member: string, count?: number): Promise<void> {
  const device = await world.claimed(member);
  await world.driver.answerSentDilemmas(device, count);
}

/** The position of the dilemma the device of the member is on. */
async function positionOf(world: GameWorld, member: string): Promise<number | undefined> {
  return (await world.driver.sentDilemmaSeenBy(world.deviceOf(member)))?.position;
}

Given(
  'a sent game of {string} with {string}, {string} and {string} and a deadline of {int} hours',
  function (
    this: GameWorld,
    sender: string,
    first: string,
    second: string,
    third: string,
    hours: number,
  ) {
    assert.ok(hours === 24 || hours === 72 || hours === 168, `${hours} hours is not a deadline`);
    this.setUpSentGame({ sender, members: [first, second, third], deadlineHours: hours });
  },
);

// Claiming a nickname

Given(
  '{string} has already been claimed on another device',
  async function (this: GameWorld, member: string) {
    await this.sentGame();
    this.memberDevices.set(member, member);
    await this.driver.claimOnAnotherDevice(member, member);
  },
);

When('the player opens the link of the sent game', async function (this: GameWorld) {
  await this.sentGame();
  await this.driver.openTheSentGameLink(this.player);
});

Then('the player sees every member with their avatar', async function (this: GameWorld) {
  const seen = await this.driver.membersSeenBy(this.player);
  const kept = await this.driver.membersOfTheSentGame();
  assert.deepEqual(
    seen.map(({ nickname, avatar }) => ({ nickname, avatar })),
    kept.map(({ nickname, avatar }) => ({ nickname, avatar })),
  );
});

Then(
  'cannot claim {string} nor {string}',
  async function (this: GameWorld, first: string, second: string) {
    const seen = await this.driver.membersSeenBy(this.player);
    for (const nickname of [first, second]) {
      assert.equal(seen.find((member) => member.nickname === nickname)?.claimable, false);
    }
  },
);

When('the player claims {string}', async function (this: GameWorld, member: string) {
  await this.sentGame();
  this.memberDevices.set(member, this.player);
  await this.driver.claimNickname(this.player, member);
});

When(
  'the player claims {string} with another avatar',
  async function (this: GameWorld, member: string) {
    await this.sentGame();
    this.memberDevices.set(member, this.player);
    this.chosenAvatar = await this.driver.claimNicknameWithAnotherAvatar(this.player, member);
  },
);

Then('{string} has that avatar in the sent game', async function (this: GameWorld, member: string) {
  const kept = await this.driver.membersOfTheSentGame();
  assert.equal(kept.find(({ nickname }) => nickname === member)?.avatar, this.chosenAvatar);
});

Then(
  'the player answers the first dilemma as {string}',
  async function (this: GameWorld, member: string) {
    assert.equal(await this.driver.nicknameClaimedBy(this.player), member);
    assert.equal((await this.driver.sentDilemmaSeenBy(this.player))?.position, 1);
  },
);

Given(
  /^the player claimed "([^"]*)"(?: on this device)?$/,
  async function (this: GameWorld, member: string) {
    // Another member already plays on that device: the player is someone else, on another one.
    if (
      [...this.memberDevices].some(([other, device]) => other !== member && device === this.player)
    ) {
      this.player = SOMEONE.anotherPlayer;
    }
    this.memberDevices.set(member, this.player);
    await this.claimed(member);
  },
);

When('the player opens the link of the sent game again', async function (this: GameWorld) {
  await this.driver.openTheSentGameLink(this.player);
});

Then('the player is not asked who they are', async function (this: GameWorld) {
  assert.equal(await this.driver.askedWhoTheyAre(this.player), false);
  assert.ok(await this.driver.sentDilemmaSeenBy(this.player), 'the player sees no dilemma');
});

Given('every member has been claimed on other devices', async function (this: GameWorld) {
  const { sender, members } = await this.sentGame();
  for (const member of members.filter((nickname) => nickname !== sender)) {
    this.memberDevices.set(member, member);
    await this.driver.claimOnAnotherDevice(member, member);
  }
});

Then('the player is told that every nickname has been claimed', async function (this: GameWorld) {
  assert.equal(await this.driver.sentGameRefusalSeenBy(this.player), 'taken');
});

When(
  'two devices claim {string} at the same time',
  async function (this: GameWorld, member: string) {
    await this.sentGame();
    this.viewers = ['A device', 'Another device'];
    await this.driver.claimAtOnce(this.viewers, member);
  },
);

Then('only one of them gets {string}', async function (this: GameWorld, member: string) {
  const claimed = await Promise.all(
    this.viewers.map((device) => this.driver.nicknameClaimedBy(device)),
  );
  assert.equal(claimed.filter((nickname) => nickname === member).length, 1);
  this.viewers = this.viewers.filter((_, index) => claimed[index] !== member);
});

Then('the other is told to choose another nickname', async function (this: GameWorld) {
  const [other] = this.viewers;
  assert.ok(other, 'every device got the nickname');
  assert.equal(await this.driver.nicknameClaimedBy(other), undefined);
  assert.ok(await this.driver.toldToChooseAnotherNickname(other));
});

Given('the sent game is Spicy', function (this: GameWorld) {
  this.changeSentGame({ ambience: 'spicy' });
});

Given('the player declared being {int}', async function (this: GameWorld, age: number) {
  this.player = SOMEONE.anotherPlayer;
  await this.declaredAge(age);
});

Then('the player is told that the game has dilemmas for adults', async function (this: GameWorld) {
  assert.equal(await this.driver.sentGameRefusalSeenBy(this.player), 'adults');
});

Then('does not see the members', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.membersSeenBy(this.player), []);
});

When('the player opens a link that does not match any sent game', async function (this: GameWorld) {
  await this.driver.openAnUnknownSentGameLink(this.player);
});

Then('the player is told that the game is no longer there', async function (this: GameWorld) {
  assert.equal(await this.driver.sentGameRefusalSeenBy(this.player), 'gone');
});

// Answering at your own pace

Then(
  /^"([^"]*)" goes on (?:to|with) the (\w+) dilemma$/,
  async function (this: GameWorld, member: string, ordinal: string) {
    assert.equal(await positionOf(this, member), ordinalOf(ordinal));
  },
);

Then('no dilemma has a timer', async function (this: GameWorld) {
  assert.ok(this.member, 'no step answered a dilemma');
  assert.equal(await this.driver.timerSeenBy(this.deviceOf(this.member)), false);
});

Given(
  '{string} has answered {int} of the {int} dilemmas',
  async function (this: GameWorld, member: string, count: number, total: number) {
    await playsDilemmas(this, total);
    await answered(this, member, count);
  },
);

When(
  '{string} opens the link of the sent game again',
  async function (this: GameWorld, member: string) {
    await this.driver.openTheSentGameLink(this.deviceOf(member));
  },
);

Given(
  '{string} has answered the {int} dilemmas',
  async function (this: GameWorld, member: string, total: number) {
    await playsDilemmas(this, total);
    await answered(this, member);
  },
);

When('{string} chooses to change the answers', async function (this: GameWorld, member: string) {
  this.member = member;
  await this.driver.chooseToChangeTheAnswers(this.deviceOf(member));
});

Then(
  '{string} sees the first dilemma with the answer already given',
  async function (this: GameWorld, member: string) {
    const device = this.deviceOf(member);
    this.voteBefore = await this.driver.sentVoteOf(device, 1);
    assert.ok(this.voteBefore, `${member} has no vote in the first dilemma`);
    assert.deepEqual(await this.driver.sentDilemmaSeenBy(device), {
      position: 1,
      chosen: this.voteBefore,
    });
  },
);

Then('can change it', async function (this: GameWorld) {
  assert.ok(this.member, 'no step said who changes the answers');
  const device = this.deviceOf(this.member);
  await this.driver.changeTheSentAnswer(device);
  const after = await this.driver.sentVoteOf(device, 1);
  assert.ok(after, `${this.member} has no vote in the first dilemma`);
  assert.notEqual(after, this.voteBefore);
});

Given('the sent game is anonymous', function (this: GameWorld) {
  this.changeSentGame({ anonymous: true });
});

Given(
  '{string} and {string} have answered the {int} dilemmas',
  async function (this: GameWorld, first: string, second: string, total: number) {
    await playsDilemmas(this, total);
    for (const member of [first, second]) await answered(this, member);
  },
);

When('{string} finishes', async function (this: GameWorld, member: string) {
  this.member = member;
  await this.driver.finishTheSentGame(this.deviceOf(member));
});

Then(
  '{string} sees that {string} and {string} are missing',
  async function (this: GameWorld, member: string, first: string, second: string) {
    assert.deepEqual(await this.driver.missingSeenBy(this.deviceOf(member)), [first, second]);
  },
);

Then(
  '{string} sees that {string}, {string} and {string} are missing',
  async function (this: GameWorld, member: string, first: string, second: string, third: string) {
    assert.deepEqual(await this.driver.missingSeenBy(this.deviceOf(member)), [
      first,
      second,
      third,
    ]);
  },
);

Then('sees no answer of anyone', async function (this: GameWorld) {
  assert.ok(this.member, 'no step said who looks');
  assert.equal(await this.driver.othersAnswersSeenBy(this.deviceOf(this.member)), 0);
});

Given(
  '{string} and {string} are missing',
  async function (this: GameWorld, first: string, second: string) {
    const { sender, members } = await this.sentGame();
    this.missing = [first, second];
    for (const member of [sender, ...members].filter((name) => !this.missing.includes(name))) {
      await answered(this, member);
    }
  },
);

When('{string} chooses to remind the group', async function (this: GameWorld, member: string) {
  this.member = member;
  await this.driver.remindTheGroup(this.deviceOf(member));
});

Then(
  'the share sheet opens with who is missing, when the game closes and the link',
  async function (this: GameWorld) {
    assert.ok(this.member, 'no step said who reminds the group');
    assert.deepEqual(await this.driver.reminderSharedBy(this.deviceOf(this.member)), {
      missing: this.missing,
      saysWhenItCloses: true,
      leadsToTheSentGame: true,
    });
  },
);

// The sent game closes

Given(
  '{string}, {string} and {string} have answered the {int} dilemmas',
  async function (this: GameWorld, first: string, second: string, third: string, total: number) {
    await playsDilemmas(this, total);
    for (const member of [first, second, third]) await answered(this, member);
    assert.equal(await this.driver.sentGameClosed(), false);
  },
);

/** The sent game of the scenario gets members up to that many, the sender too, and predicts 3 per dilemma. */
async function withMembersPredictingThree(world: GameWorld, members: number): Promise<void> {
  const { sender, members: others } = world.sentGameSetup();
  const more = Array.from(
    { length: members - 1 - others.length },
    (_, index) => ['Sara', 'Hugo', 'Lola', 'Iker', 'Nora', 'Leo'][index] ?? `Member ${index + 1}`,
  );
  world.changeSentGame({ sender, members: [...others, ...more], predictions: 'three-per-dilemma' });
}

Given(
  'the sent game has {int} members and predicts 3 per dilemma',
  async function (this: GameWorld, members: number) {
    await withMembersPredictingThree(this, members);
  },
);

Given(
  'the sent game has {int} members, plays {int} dilemmas and predicts 3 per dilemma',
  async function (this: GameWorld, members: number, total: number) {
    await withMembersPredictingThree(this, members);
    await playsDilemmas(this, total);
  },
);

Then(
  '{string} predicts the votes of {int} other members',
  async function (this: GameWorld, member: string, count: number) {
    const predicted = await this.driver.sentPredictionsOf(this.deviceOf(member), 1);
    assert.equal(predicted?.length, count);
    assert.ok(!predicted.includes(member), `${member} predicts their own vote`);
  },
);

Then(
  '{string} has predicted each other member {int} or {int} times',
  async function (this: GameWorld, member: string, fewest: number, most: number) {
    const { sender, members } = await this.sentGame();
    const total = await this.driver.dilemmasOfTheSentGame();
    const times = new Map<string, number>();
    for (let position = 1; position <= total; position++) {
      for (const other of (await this.driver.sentPredictionsOf(this.deviceOf(member), position)) ??
        []) {
        times.set(other, (times.get(other) ?? 0) + 1);
      }
    }
    for (const other of [sender, ...members].filter((nickname) => nickname !== member)) {
      const count = times.get(other) ?? 0;
      assert.ok(count >= fewest && count <= most, `${member} predicted ${other} ${count} times`);
    }
  },
);

When(
  '{string} answers the {int} dilemmas',
  async function (this: GameWorld, member: string, total: number) {
    await playsDilemmas(this, total);
    this.member = member;
    await answered(this, member);
  },
);

Then('the sent game closes', async function (this: GameWorld) {
  assert.equal(await this.driver.sentGameClosed(), true);
});

Then(
  '{string} is told that the result is ready and can tell the group',
  async function (this: GameWorld, member: string) {
    assert.deepEqual(await this.driver.resultReadyToldTo(this.deviceOf(member)), {
      ready: true,
      canTellTheGroup: true,
    });
  },
);

When('the deadline ends', async function (this: GameWorld) {
  await this.driver.endTheDeadline();
});

Then(
  'the last {int} dilemmas count as did not vote for {string}',
  async function (this: GameWorld, count: number, member: string) {
    const total = await this.driver.dilemmasOfTheSentGame();
    assert.deepEqual(
      await this.driver.didNotVoteSeenBy(this.deviceOf(member)),
      positions(total - count + 1, total),
    );
  },
);

Then('no member can answer or change anything', async function (this: GameWorld) {
  const { sender } = await this.sentGame();
  const devices = new Set([this.deviceOf(sender), ...this.memberDevices.values()]);
  for (const device of devices) {
    if (!(await this.driver.nicknameClaimedBy(device))) continue;
    assert.equal(await this.driver.canAnswerTheSentGame(device), false, `${device} still can`);
  }
});

Given('the sent game has closed', async function (this: GameWorld) {
  // In a scenario of the dataset, the answers of everyone have closed it already.
  if (this.closeWhatWasPlayed) await this.closeWhatWasPlayed();
  else await this.closeSentGame();
});

When('{string} opens the link of the sent game', async function (this: GameWorld, member: string) {
  const device = this.deviceOf(member);
  await this.driver.openTheSentGameLink(device);
  // The game for tomorrow of a room keeps the nickname of each one for their device.
  if (this.hasSentGame) await this.claimed(member);
  this.member = member;
});

Then(
  '{string} sees the reveal of each dilemma without reactions and without waiting for anyone',
  async function (this: GameWorld, member: string) {
    this.sentResult = await this.driver.sentResultSeenBy(this.deviceOf(member));
    const total = await this.driver.dilemmasOfTheSentGame();
    assert.deepEqual(
      this.sentResult.reveals,
      positions(1, total).map((position) => ({
        position,
        reactions: false,
        waitsForOthers: false,
      })),
    );
  },
);

Then('then the game results without {string}', function (this: GameWorld, title: string) {
  assert.ok(this.sentResult?.results, 'the results did not follow the reveals');
  assert.ok(!this.sentResult.titles.includes(title), `the results show ${title}`);
});

Then('then the end of the game with when the result is deleted', function (this: GameWorld) {
  assert.equal(this.sentResult?.saysWhenItIsDeleted, true);
});

Given('{string} never claimed their nickname', async function (this: GameWorld, member: string) {
  const members = await this.driver.membersOfTheSentGame();
  assert.equal(members.find(({ nickname }) => nickname === member)?.claimed, false);
});

Then('the player is told that the game has closed', async function (this: GameWorld) {
  assert.ok(await this.driver.toldTheSentGameClosed(this.player));
});

Then('claiming a nickname leads to the result', async function (this: GameWorld) {
  const free = (await this.driver.membersSeenBy(this.player)).find(({ claimable }) => claimable);
  assert.ok(free, 'no nickname is free to claim');
  this.memberDevices.set(free.nickname, this.player);
  await this.driver.claimNickname(this.player, free.nickname);
  assert.ok(await this.driver.sentResultShownTo(this.player));
});

Then('the player sees the result', async function (this: GameWorld) {
  assert.ok(await this.driver.sentResultShownTo(this.player));
});

Then(
  'every dilemma counts as did not vote for {string}',
  async function (this: GameWorld, member: string) {
    const total = await this.driver.dilemmasOfTheSentGame();
    assert.deepEqual(
      await this.driver.didNotVoteSeenBy(this.deviceOf(member)),
      positions(1, total),
    );
  },
);

Given('the sent game closed {int} hours ago', async function (this: GameWorld, hours: number) {
  await this.closeSentGame();
  const { sender } = await this.sentGame();
  await this.driver.likeInTheSentResult(this.deviceOf(sender), 1);
  this.likesGiven = 1;
  await this.driver.letHoursPassSinceTheSentGameClosed(hours);
});

Then(
  'nothing of the sent game is kept but what is kept when a room closes',
  async function (this: GameWorld) {
    // A room that closes keeps the likes given in it, which count for the rating of the dilemmas.
    assert.deepEqual(await this.driver.whatIsKeptOfTheSentGame(), {
      game: false,
      likes: this.likesGiven,
    });
  },
);

Then('its link says that the game is no longer there', async function (this: GameWorld) {
  await this.driver.openTheSentGameLink(this.player);
  assert.equal(await this.driver.sentGameRefusalSeenBy(this.player), 'gone');
});

// Leaving a sent game

When('the player says they are not {string}', async function (this: GameWorld, member: string) {
  assert.equal(await this.driver.nicknameClaimedBy(this.player), member);
  await this.driver.letGoOfTheNickname(this.player);
  this.memberDevices.delete(member);
});

Then('the player is asked who they are', async function (this: GameWorld) {
  assert.equal(await this.driver.askedWhoTheyAre(this.player), true);
});

Then('{string} can be claimed again', async function (this: GameWorld, member: string) {
  const members = await this.driver.membersOfTheSentGame();
  assert.equal(members.find(({ nickname }) => nickname === member)?.claimed, false);
});

Then(
  '{string} can no longer say they are not {string}',
  async function (this: GameWorld, member: string, nickname: string) {
    const device = this.deviceOf(member);
    assert.equal(await this.driver.nicknameClaimedBy(device), nickname);
    assert.equal(await this.driver.canLetGoOfTheNickname(device), false);
  },
);

When(
  /^"([^"]*)" (?:says|said) they will not play$/,
  async function (this: GameWorld, member: string) {
    await this.driver.sitOut(this.deviceOf(member));
    this.member = member;
  },
);

When('{string} plays again', async function (this: GameWorld, member: string) {
  await this.driver.playAgain(this.deviceOf(member));
});

Then(
  '{string} sees that {string} has voted',
  async function (this: GameWorld, member: string, other: string) {
    this.member = member;
    assert.deepEqual(await this.driver.votedSeenBy(this.deviceOf(member)), [other]);
  },
);

Then('sees that {string} does not play', async function (this: GameWorld, other: string) {
  assert.ok(this.member, 'no step said who looks');
  assert.deepEqual(await this.driver.notPlayingSeenBy(this.deviceOf(this.member)), [other]);
});

When(
  'the player says that they are {string} and will not play',
  async function (this: GameWorld, member: string) {
    this.memberDevices.set(member, this.player);
    await this.driver.sitOutAs(this.player, member);
  },
);

Then('the player is told that they do not play the game', async function (this: GameWorld) {
  assert.equal(await this.driver.toldTheyDoNotPlay(this.player), true);
});

Then('the group no longer waits for {string}', async function (this: GameWorld, member: string) {
  assert.equal(await groupWaitsFor(this, member), false);
});

Then('the group waits for {string}', async function (this: GameWorld, member: string) {
  assert.equal(await groupWaitsFor(this, member), true);
});

/** Whether the sender is told that the group still waits for that member. */
async function groupWaitsFor(world: GameWorld, member: string): Promise<boolean> {
  const { sender } = await world.sentGame();
  return (await world.driver.waitedForInTheSentGame(world.deviceOf(sender))).includes(member);
}

// The sender manages the game

When(
  /^"([^"]*)" (?:stops|stopped) waiting for "([^"]*)"$/,
  async function (this: GameWorld, sender: string, member: string) {
    await this.driver.stopWaitingFor(this.deviceOf(sender), member);
  },
);

Then(
  '{string} is told that the group no longer waits for them',
  async function (this: GameWorld, member: string) {
    assert.equal(await this.driver.toldTheGroupNoLongerWaits(this.deviceOf(member)), true);
  },
);

When(
  '{string} waits again for {string}',
  async function (this: GameWorld, sender: string, member: string) {
    await this.driver.waitAgainFor(this.deviceOf(sender), member);
  },
);

When('{string} deletes the game', async function (this: GameWorld, sender: string) {
  await this.driver.deleteTheSentGame(this.deviceOf(sender));
});

Then(
  '{string} can close the game but not delete it',
  async function (this: GameWorld, sender: string) {
    const device = this.deviceOf(sender);
    assert.equal(await this.driver.canCloseTheSentGame(device), true);
    assert.equal(await this.driver.canDeleteTheSentGame(device), false);
  },
);

When('{string} closes the game now', async function (this: GameWorld, sender: string) {
  await this.driver.closeNow(this.deviceOf(sender));
});

Then(
  '{string} can neither stop waiting for anyone nor close nor delete the game',
  async function (this: GameWorld, member: string) {
    assert.equal(await this.driver.canManage(this.deviceOf(member)), false);
  },
);

// Going back to the home

When('the player goes back to the home from the sent game', async function (this: GameWorld) {
  await this.driver.goBackToTheHomeFromTheSentGame(this.player);
});

When('the player goes back', async function (this: GameWorld) {
  await this.driver.goBack(this.player);
});

Then('the player sees the home', async function (this: GameWorld) {
  assert.equal(await this.driver.homeSeenBy(this.player), true);
});

// The sent games on the home

When('the player goes to the home', async function (this: GameWorld) {
  await this.driver.goToTheHome(this.player);
});

Then(
  'the home shows the game of {string} with {int} of the {int} dilemmas left to answer',
  async function (this: GameWorld, sender: string, left: number, total: number) {
    const [shown] = await this.driver.sentGamesOnTheHome(this.player);
    assert.deepEqual(
      shown && {
        sender: shown.sender,
        state: shown.state,
        left: shown.dilemmasLeft,
        total: shown.dilemmaCount,
      },
      { sender, state: 'your-turn', left, total },
    );
  },
);

Then(
  'the home shows the game of {string} waiting for {string}, {string} and {string}',
  async function (this: GameWorld, sender: string, first: string, second: string, third: string) {
    const [shown] = await this.driver.sentGamesOnTheHome(this.player);
    assert.deepEqual(
      shown && { sender: shown.sender, state: shown.state, waitingFor: shown.waitingFor },
      { sender, state: 'waiting', waitingFor: [first, second, third] },
    );
  },
);

Then(
  'the home shows that the result of the game of {string} is ready',
  async function (this: GameWorld, sender: string) {
    const [shown] = await this.driver.sentGamesOnTheHome(this.player);
    assert.deepEqual(shown && { sender: shown.sender, state: shown.state }, {
      sender,
      state: 'result',
    });
  },
);

Given('the player saw the result of the sent game to its end', async function (this: GameWorld) {
  await this.driver.seeTheSentResultToItsEnd(this.player);
});

Then(
  'the player is invited to play live when the group is together',
  async function (this: GameWorld) {
    assert.ok(
      await this.driver.invitedToPlayLiveBy(this.player),
      'the end of the result does not invite the player to play live',
    );
  },
);

When('the player chooses to see the titles and the ranking', async function (this: GameWorld) {
  await this.driver.reviewTheResults(this.player);
});

Then('the player sees the ranking', async function (this: GameWorld) {
  assert.ok(await this.driver.rankingShownTo(this.player), 'the player sees no ranking');
});

When('the player goes to the first title of the game', async function (this: GameWorld) {
  await this.driver.goToTheFirstTitle(this.player);
});

Then('the player sees the first title of the game', async function (this: GameWorld) {
  assert.equal(await this.driver.resultsScreenShownTo(this.player), 0);
});

When('the player chooses to review the dilemmas', async function (this: GameWorld) {
  await this.driver.reviewTheSentDilemmas(this.player);
});

Given(
  'the player is seeing the reveal of the {word} dilemma',
  async function (this: GameWorld, ordinal: string) {
    await this.driver.seeTheSentResultToItsEnd(this.player);
    await this.driver.reviewTheSentDilemmas(this.player);
    await this.driver.goToTheSentReveal(this.player, ordinalOf(ordinal));
    assert.equal(await this.driver.sentRevealShownTo(this.player), ordinalOf(ordinal));
  },
);

When('the player goes to the {word} dilemma', async function (this: GameWorld, ordinal: string) {
  await this.driver.goToTheSentReveal(this.player, ordinalOf(ordinal));
});

When('the player goes on to the next dilemma', async function (this: GameWorld) {
  await this.driver.goOnToTheNextSentReveal(this.player);
});

When(
  'the player says from the home that they will not play the game of {string}',
  async function (this: GameWorld, sender: string) {
    await this.driver.sitOutFromTheHome(this.player, sender);
  },
);

When(
  'the player removes the game of {string} from the home',
  async function (this: GameWorld, sender: string) {
    await this.driver.removeFromTheHome(this.player, sender);
  },
);

Then('the home shows no sent game', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.sentGamesOnTheHome(this.player), []);
});
