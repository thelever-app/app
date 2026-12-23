import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { RoundSetting } from '../support/driver.ts';
import type { GameWorld } from '../support/world.ts';

/** Once the game has ended, the player goes on tomorrow, on the device they play with. */
async function goOnTomorrow(world: GameWorld, player: string): Promise<void> {
  await world.endIfRequested();
  world.dilemmas = await world.driver.dilemmasOfTheGame();
  await world.driver.goOnTomorrow(player);
  world.playsTomorrow(player);
}

/** The nicknames of the members of the game for tomorrow, whoever comes first. */
async function memberNicknames(world: GameWorld): Promise<string[]> {
  const members = await world.driver.membersOfTheSentGame();
  return members.map(({ nickname }) => nickname).sort();
}

// Sending it

When('{string} goes on tomorrow', async function (this: GameWorld, player: string) {
  await goOnTomorrow(this, player);
});

When(
  '{string} goes on tomorrow and shares the link',
  async function (this: GameWorld, player: string) {
    await goOnTomorrow(this, player);
    assert.ok(await this.driver.invitationSharedBy(player), 'no share sheet opened on sending');
  },
);

Given('{string} has gone on tomorrow', async function (this: GameWorld, player: string) {
  await goOnTomorrow(this, player);
});

When(
  '{string} and {string} go on tomorrow at the same time',
  async function (this: GameWorld, first: string, second: string) {
    await this.endIfRequested();
    await this.driver.goOnTomorrowTogether([first, second]);
    this.playsTomorrow(first);
    this.viewers = [first, second];
  },
);

Then(
  'a sent game of {string} is created with {string}, {string} and {string} as members',
  async function (this: GameWorld, sender: string, one: string, other: string, another: string) {
    assert.equal(await this.driver.senderOfTheSentGame(), sender);
    assert.deepEqual(await memberNicknames(this), [one, other, another].sort());
  },
);

Then(
  'a sent game of {string} is created with {string} and {string} as members',
  async function (this: GameWorld, sender: string, one: string, other: string) {
    assert.equal(await this.driver.senderOfTheSentGame(), sender);
    assert.deepEqual(await memberNicknames(this), [one, other].sort());
  },
);

Then(
  'a sent game of {string} is created with {string}, {string}, {string} and {string} as members',
  async function (
    this: GameWorld,
    sender: string,
    first: string,
    second: string,
    third: string,
    fourth: string,
  ) {
    assert.equal(await this.driver.senderOfTheSentGame(), sender);
    assert.deepEqual(await memberNicknames(this), [first, second, third, fourth].sort());
  },
);

Then(
  'each member has the nickname and the avatar they had in the room',
  async function (this: GameWorld) {
    const players = await this.driver.playersAtTheEndSeenBy(this.player);
    const byNickname = (one: { nickname: string }, other: { nickname: string }) =>
      one.nickname.localeCompare(other.nickname);
    assert.deepEqual(
      (await this.driver.membersOfTheSentGame())
        .map(({ nickname, avatar }) => ({ nickname, avatar }))
        .sort(byNickname),
      players.map(({ nickname, avatar }) => ({ nickname, avatar })).sort(byNickname),
    );
  },
);

Then('its deadline is {int} hours', async function (this: GameWorld, hours: number) {
  assert.equal((await this.driver.lastSentGame()).deadlineHours, hours);
});

Then(
  '{string} and {string} see that {string} has sent the game for tomorrow',
  async function (this: GameWorld, first: string, second: string, sender: string) {
    for (const viewer of [first, second]) {
      assert.deepEqual(
        await this.driver.gameForTomorrowSeenBy(viewer),
        { sender, sentByThem: false },
        `${viewer} does not see that ${sender} sent it`,
      );
    }
  },
);

Then('{string} can share its link', async function (this: GameWorld, player: string) {
  assert.ok(await this.driver.shareTheGameForTomorrow(player), `${player} cannot share the link`);
});

/** Each player has every game sent to them on their home, so a second one would be there. */
Then('only one sent game is created', async function (this: GameWorld) {
  for (const player of this.inRoom) {
    assert.equal((await this.driver.sentGamesOnTheHome(player)).length, 1);
  }
});

Then('both can share its link', async function (this: GameWorld) {
  assert.equal(this.viewers.length, 2);
  for (const player of this.viewers) {
    assert.ok(await this.driver.shareTheGameForTomorrow(player), `${player} cannot share the link`);
  }
});

// Who is a member

Given('{string} has left the room', async function (this: GameWorld, player: string) {
  await this.endIfRequested();
  await this.driver.leave(player);
  this.away.add(player);
});

Given(
  '{string} and {string} have played the rematch',
  async function (this: GameWorld, first: string, second: string) {
    assert.deepEqual(this.present().sort(), [first, second].sort());
    await this.playTheRematch();
  },
);

Given(
  '{string} has expelled {string} from the lobby of the rematch',
  async function (this: GameWorld, host: string, player: string) {
    await this.endIfRequested();
    await this.driver.startRematch(host);
    await this.driver.expel(host, player);
    this.inRoom.delete(player);
  },
);

Given(
  'another {string} has joined the room after the game ended',
  async function (this: GameWorld, nickname: string) {
    await this.endIfRequested();
    await this.driver.joinRoom(`Another ${nickname}`, nickname);
  },
);

// What it plays

/** The rounds of Spicy, every other one of dilemmas for adults, with one a player chooses. */
const SPICY_WITH_A_SPECIFIC_ROUND: readonly RoundSetting[] = Array.from(
  { length: 8 },
  (_, index) =>
    index === 0
      ? { origin: 'specific' }
      : {
          origin: 'random',
          categories: null,
          content: { age: index % 2 === 1 ? 'adults-only' : 'any', compromising: 'any' },
        },
);

Given('the room is Spicy with a specific round', async function (this: GameWorld) {
  this.beforeTheGame();
  const host = await this.host();
  const dilemmaId = await this.unusedDilemma();
  await this.driver.changeSettings(host, { adultsOnly: true });
  await this.driver.setRounds(
    host,
    SPICY_WITH_A_SPECIFIC_ROUND.map((round) =>
      round.origin === 'specific' ? { ...round, dilemmaId } : round,
    ),
  );
  this.roundsOfTheAmbience = true;
});

Then(
  'the sent game is Spicy with {int} random dilemmas',
  async function (this: GameWorld, count: number) {
    const { ambience, origins, dilemmas } = await this.driver.lastSentGame();
    assert.equal(ambience, 'spicy');
    assert.deepEqual(origins, Array<string>(count).fill('random'));
    assert.equal(new Set(dilemmas).size, count);
  },
);

When('the players play the rematch', async function (this: GameWorld) {
  await this.playTheRematch();
});

Then(
  'the end of the game shows that {string} has sent the game for tomorrow',
  async function (this: GameWorld, sender: string) {
    for (const viewer of this.present()) {
      assert.deepEqual(await this.driver.gameForTomorrowSeenBy(viewer), {
        sender,
        sentByThem: viewer === sender,
      });
    }
  },
);

Then(
  'the rematch has played none of the dilemmas of the sent game',
  async function (this: GameWorld) {
    const { dilemmas } = await this.driver.lastSentGame();
    const played = await this.driver.dilemmasOfTheGame();
    assert.ok(played.length > 0, 'the rematch plays no dilemma');
    assert.deepEqual(
      played.filter((dilemmaId) => dilemmas.includes(dilemmaId)),
      [],
    );
  },
);

// Entering it

Then(
  '{string} sees the first dilemma without choosing a nickname',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.askedWhoTheyAre(player), false, `${player} is asked who`);
    assert.equal((await this.driver.sentDilemmaSeenBy(player))?.position, 1);
    assert.equal(await this.driver.nicknameClaimedBy(player), player);
  },
);

Then(
  'the home shows {string} that it is her turn in the sent game of {string}',
  async function (this: GameWorld, player: string, sender: string) {
    const games = await this.driver.sentGamesOnTheHome(player);
    assert.deepEqual(
      games.map((game) => ({ sender: game.sender, state: game.state })),
      [{ sender, state: 'your-turn' }],
    );
  },
);

When(
  '{string} opens the link of the sent game on another device',
  async function (this: GameWorld, player: string) {
    this.player = `${player} on another device`;
    await this.driver.openTheSentGameLink(this.player);
  },
);

Then(
  'she chooses who she is among {string} and {string}',
  async function (this: GameWorld, one: string, other: string) {
    const members = await this.driver.membersSeenBy(this.player);
    assert.deepEqual(
      members
        .filter(({ claimable }) => claimable)
        .map(({ nickname }) => nickname)
        .sort(),
      [one, other].sort(),
    );
  },
);

When('{string} deletes her data', async function (this: GameWorld, player: string) {
  assert.equal(await this.driver.nicknameKeptFor(player), player, 'nothing was kept for her');
  await this.driver.requestDataDeletion(player);
  await this.driver.runTheDeletionJob();
});

Then(
  'the sent game keeps no nickname for the device of {string}',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.nicknameKeptFor(player), undefined);
  },
);

// The product analytics

Then(
  'the product analytics counts a sent game that comes from a room',
  async function (this: GameWorld) {
    assert.deepEqual((await this.driver.sentGamesCountedOf(this.player)).fromRoom, [true]);
  },
);

Then('that {string} shared its link', async function (this: GameWorld, player: string) {
  assert.equal((await this.driver.sentGamesCountedOf(player)).invitationsShared, 1);
});
