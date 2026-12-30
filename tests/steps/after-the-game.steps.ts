import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { SOMEONE, type GameWorld } from '../support/world.ts';
import { everyAnonymousTitle } from './reveal.steps.ts';

const MINUTE = 60;

// The room

Given(
  'a room with players {string}, {string} and {string}',
  async function (this: GameWorld, first: string, second: string, third: string) {
    await this.hostIs(first);
    for (const guest of [second, third]) await this.isInTheRoom(guest);
    this.requestGame();
  },
);

/** Who hosts the room: who created it, before the game; once it has ended, who the players see. */
Given('{string} is the host', async function (this: GameWorld, player: string) {
  if (!this.ended) {
    await this.hostIs(player);
    return;
  }
  for (const viewer of this.present()) {
    assert.equal(await this.driver.hostSeenBy(viewer), player, `${viewer} sees another host`);
  }
});

/** The game is played to its end at the first When or Then, once the Givens have set it up. */
Given('the game has ended', function (this: GameWorld) {
  this.dilemmaCount ??= 3;
  this.requestEnd();
});

// Closing the room

When('every player has left the room', async function (this: GameWorld) {
  for (const player of this.present()) {
    await this.driver.leave(player);
    this.away.add(player);
  }
});

Given(
  'no player has been connected to the room for {int} minutes',
  async function (this: GameWorld, minutes: number) {
    await this.endIfRequested();
    for (const player of this.present()) {
      await this.driver.disconnect(player);
      this.away.add(player);
    }
    await this.driver.letTimePass(minutes * MINUTE);
  },
);

Given('every player is still connected', async function (this: GameWorld) {
  await this.endIfRequested();
  assert.deepEqual(this.present(), [...this.inRoom]);
});

Given(
  'nobody has done anything in the room for {int} minutes',
  async function (this: GameWorld, minutes: number) {
    await this.endIfRequested();
    await this.driver.letTimePass(minutes * MINUTE);
  },
);

Then('the room closes', async function (this: GameWorld) {
  for (const player of this.inRoom) {
    assert.equal(await this.driver.tryToReconnect(player), false, `${player} got back in`);
  }
});

Then('its invitation link no longer lets anyone in', async function (this: GameWorld) {
  await this.driver.openInvitation(SOMEONE.anotherPlayer, 'invitation link');
  assert.equal(await this.driver.joinRefusalSeenBy(SOMEONE.anotherPlayer), 'room-does-not-exist');
});

Then('the room is still open', async function (this: GameWorld) {
  await this.driver.openInvitation(SOMEONE.anotherPlayer, 'invitation link');
  assert.equal(
    (await this.driver.roomPreviewSeenBy(SOMEONE.anotherPlayer))?.host,
    await this.host(),
  );
  for (const player of this.inRoom) {
    assert.equal(await this.driver.tryToReconnect(player), true, `${player} could not get back in`);
  }
});

// The end of the game sums up the game results

/** The end of the game as `viewer` sees it, which must be there. */
async function endSeenBy(world: GameWorld, viewer: string) {
  const end = await world.driver.endOfTheGameSeenBy(viewer);
  assert.ok(end, `${viewer} does not see the end of the game`);
  return end;
}

Then(
  'each player sees at the end of the game the ranking with the badges of the titles',
  async function (this: GameWorld) {
    const titles = await this.driver.titlesOfTheGame();
    assert.ok(titles.length > 0, 'the game has no titles');
    for (const viewer of this.present()) {
      const { ranking } = await endSeenBy(this, viewer);
      assert.equal(ranking.length, this.present().length, `${viewer} misses someone`);
      for (const { title, winners } of titles) {
        for (const winner of winners.flat()) {
          const row = ranking.find(({ player }) => player === winner);
          assert.ok(row?.titles.includes(title), `${viewer} sees no ${title} next to ${winner}`);
        }
      }
    }
  },
);

Then(
  'each player sees at the end of the game every title of the game with who won it',
  async function (this: GameWorld) {
    const titles = await this.driver.titlesOfTheGame();
    for (const viewer of this.present()) {
      const seen = (await endSeenBy(this, viewer)).titles;
      assert.deepEqual(
        seen.map(({ title, winners }) => ({ title, winners: winners.flat().sort() })),
        titles.map(({ title, winners }) => ({ title, winners: winners.flat().sort() })),
      );
    }
  },
);

Then(
  'each player sees at the end of the game the ranking of who reads the group best',
  async function (this: GameWorld) {
    for (const viewer of this.present()) {
      const { ranking } = await endSeenBy(this, viewer);
      assert.deepEqual(ranking.map(({ player }) => player).sort(), [...this.present()].sort());
      assert.ok(
        ranking.some(({ mentalist }) => mentalist),
        `${viewer} sees no El Mentalista`,
      );
    }
  },
);

// The invitations to donate

/** An age that is 18 or older whatever the day of the year. */
const ADULT_AGE = 30;

Given('{string} is 18 or older', async function (this: GameWorld, player: string) {
  await this.driver.declaredAgeOnTheDevice(player, ADULT_AGE);
});

Given('{string} is {int}', async function (this: GameWorld, player: string, age: number) {
  await this.driver.declaredAgeOnTheDevice(player, age);
});

Given(
  'chance picks this game to invite {string} to donate',
  async function (this: GameWorld, player: string) {
    await this.driver.chanceInvitesToDonate(player, true);
  },
);

Given(
  'chance does not pick this game to invite {string} to donate',
  async function (this: GameWorld, player: string) {
    await this.driver.chanceInvitesToDonate(player, false);
  },
);

/** What the end of the game invites the player to stays for the steps after, which may leave it. */
When('{string} sees the end of the game', async function (this: GameWorld, player: string) {
  await endSeenBy(this, player);
  this.player = player;
  this.supportLine = await this.driver.supportLineSeenBy(player);
  this.researchReminder = await this.driver.researchReminderSeenBy(player);
});

Then(
  'the end of the game shows one line to support TheLever with a donation',
  function (this: GameWorld) {
    assert.equal(this.supportLine?.takesToTheDonationPage, true, 'no line to the donation page');
  },
);

Then('it does not cover the main actions', function (this: GameWorld) {
  assert.equal(this.supportLine?.coversTheMainActions, false);
});

Then('the end of the game shows no invitation to donate', function (this: GameWorld) {
  assert.equal(this.supportLine, undefined);
});

When('{string} opens the home screen', async function (this: GameWorld, player: string) {
  await this.driver.reachHome(player);
  this.player = player;
});

When('opens the home screen', async function (this: GameWorld) {
  await this.driver.reachHome(this.player);
});

Then(
  'the home screen shows a card to support TheLever with a donation',
  async function (this: GameWorld) {
    const card = await this.driver.supportCardSeenBy(this.player);
    assert.equal(card?.takesToTheDonationPage, true, 'no card to the donation page');
  },
);

When('{string} closes the card', async function (this: GameWorld, player: string) {
  await this.driver.closeSupportCard(player);
});

Then('it is not shown again on this device', async function (this: GameWorld) {
  await this.driver.reachHome(this.player);
  assert.equal(await this.driver.supportCardSeenBy(this.player), undefined);
});

Then('she sees no invitation to donate', async function (this: GameWorld) {
  assert.equal(this.supportLine, undefined, 'the end of the game invites her to donate');
  assert.equal(await this.driver.supportCardSeenBy(this.player), undefined);
});

// The titles of an anonymous room at the end of the game

Given(
  '{string} is {string} and {string} is {string}',
  function (this: GameWorld, hawkEye: string, first: string, fast: string, second: string) {
    assert.deepEqual([first, second], ['Ojo de halcón', 'El Rayo']);
    everyAnonymousTitle(this, hawkEye, fast);
  },
);

Then(
  'each player sees at the end of the game who got each title of an anonymous room',
  async function (this: GameWorld) {
    const titles = await this.driver.titlesOfTheGame();
    assert.deepEqual(
      titles.map(({ title }) => title),
      ['Ojo de halcón', 'El Rayo', 'El Mentalista'],
    );
    for (const viewer of this.present()) {
      const seen = (await endSeenBy(this, viewer)).titles;
      assert.deepEqual(
        seen.map(({ title, winners }) => ({ title, winners: winners.flat().sort() })),
        titles.map(({ title, winners }) => ({ title, winners: winners.flat().sort() })),
      );
    }
  },
);

Then(
  'the ranking shows the badge of {string} next to {string} and the badge of {string} next to {string}',
  async function (this: GameWorld, first: string, hawkEye: string, second: string, fast: string) {
    for (const viewer of this.present()) {
      const { ranking } = await endSeenBy(this, viewer);
      const badgesOf = (player: string) =>
        ranking.find((ranked) => ranked.player === player)?.titles ?? [];
      assert.ok(badgesOf(hawkEye).includes(first), `${viewer} sees no ${first} next to ${hawkEye}`);
      assert.ok(badgesOf(fast).includes(second), `${viewer} sees no ${second} next to ${fast}`);
    }
  },
);

// Back to the start, and the offer to install TheLever

When(
  '{string} goes back to the start from the end of the game',
  async function (this: GameWorld, player: string) {
    await this.driver.goHomeFromTheEnd(player);
    this.away.add(player);
  },
);

Then('{string} sees the home screen', async function (this: GameWorld, player: string) {
  assert.ok(await this.driver.homeShownTo(player), `${player} does not see the home screen`);
});

Then('{string} is no longer in the room', async function (this: GameWorld, player: string) {
  const [viewer] = this.present();
  assert.ok(viewer, 'nobody is left to see it');
  const players = await this.driver.playersAtTheEndSeenBy(viewer);
  assert.equal(players.find(({ nickname }) => nickname === player)?.left, true);
});

// Sharing TheLever with another group

When(
  '{string} shares TheLever from the end of the game',
  async function (this: GameWorld, player: string) {
    this.sharedMessage = await this.driver.shareTheLeverFromTheEnd(player);
  },
);

Then(
  '{string} has a message about TheLever with a link to send to another group',
  function (this: GameWorld, player: string) {
    assert.match(this.sharedMessage?.text ?? '', /TheLever/, `${player} has no message`);
    assert.match(this.sharedMessage?.link ?? '', /^https?:\/\//);
  },
);

Then('{string} is still in the room', async function (this: GameWorld, player: string) {
  for (const viewer of this.present()) {
    const players = await this.driver.playersAtTheEndSeenBy(viewer);
    assert.equal(players.find(({ nickname }) => nickname === player)?.left, false);
  }
});

When('someone who has never used TheLever opens that link', async function (this: GameWorld) {
  assert.ok(this.sharedMessage, 'nobody has shared TheLever');
  this.player = SOMEONE.anotherPlayer;
  await this.driver.openOnANewDevice(this.player, this.sharedMessage.link);
});

Then(
  'their first visit is recorded as coming from the end of a game',
  async function (this: GameWorld) {
    assert.equal((await this.driver.originOfTheFirstVisit(this.player))?.ref, 'room-end');
  },
);

Then(
  'the end of the game does not offer {string} to share TheLever',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.offeredToShareTheLever(player), false);
  },
);

Given(
  '{string} can install TheLever on his device',
  async function (this: GameWorld, player: string) {
    await this.driver.browserOffersToInstall(player);
  },
);

Then(
  'the end of the game offers {string} to install TheLever',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.offeredToInstall(player), true);
  },
);

Given(
  '{string} objects to product analytics in the settings',
  async function (this: GameWorld, player: string) {
    await this.driver.objectToProductAnalytics(player);
  },
);

When(
  '{string} is offered to install TheLever at the end of the game and installs it',
  async function (this: GameWorld, player: string) {
    this.player = player;
    await this.driver.installFromTheEndOfTheGame(player);
  },
);

Then(
  'the product analytics counts that {string} was offered to install TheLever at the end of a game',
  async function (this: GameWorld, player: string) {
    assert.ok((await this.driver.installOffersCountedOf(player)).includes('offered'));
  },
);

Then('that he installed it from there', async function (this: GameWorld) {
  assert.ok((await this.driver.installOffersCountedOf(this.player)).includes('accepted'));
});

Then(
  'the product analytics counts nothing about installing TheLever for {string}',
  async function (this: GameWorld, player: string) {
    assert.deepEqual(await this.driver.installOffersCountedOf(player), []);
  },
);

When(
  '{string} chooses to share TheLever at the end of the game',
  async function (this: GameWorld, player: string) {
    await this.driver.chooseToShareTheLeverAtTheEnd(player);
  },
);

Then(
  'the product analytics counts that {string} chose to share TheLever at the end of a game',
  async function (this: GameWorld, player: string) {
    const counted = await this.driver.factsCountedOf(player, ['thelever-shared']);
    assert.equal(counted.length, 1);
    assert.equal(counted[0]?.moment, 'game-end');
  },
);

Then(
  'the product analytics counts nothing about sharing TheLever for {string}',
  async function (this: GameWorld, player: string) {
    assert.deepEqual(await this.driver.factsCountedOf(player, ['thelever-shared']), []);
  },
);
