import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { GameWorld } from '../support/world.ts';
import {
  createsADilemma,
  firstDilemmaIsPrivateOf,
  hasOneInTheCatalog,
  myDilemmaOf,
  playsAGame,
  publishes,
  publishesADilemma,
  seenAs,
  toldByThePerson,
  waitsToBePublished,
} from './my-dilemmas.steps.ts';

// The curation team approves and discards dilemmas in the curated catalog; the app has no
// accounts for it yet, so the step only names who acts.
Given('a member of the curation team', function () {});

When('the team creates a dilemma', async function (this: GameWorld) {
  this.dilemmaId = await this.driver.curationTeamCreatesADilemma();
});

Then(
  'the dilemma enters the general catalog without going through the exploration',
  async function (this: GameWorld) {
    assert.ok(
      await this.driver.dilemmaHasStatus(this.dilemmaId, 'in-catalog'),
      'the dilemma is not in the general catalog',
    );
    assert.equal(await this.driver.dilemmaHasStatus(this.dilemmaId, 'in-exploration'), false);
  },
);

// Hiding, restoring and withdrawing what was reported

/** Test data: how many different players hide a dilemma (glossary, «Umbral de reportes»). */
const REPORT_THRESHOLD = 3;

async function hiddenByReports(world: GameWorld): Promise<void> {
  world.dilemmaId = (await world.driver.aCatalogDilemma()).dilemmaId;
  await world.driver.reportedByDifferentPlayers(world.dilemmaId, REPORT_THRESHOLD);
}

Given(
  'a dilemma that has received as many reports as the hiding threshold',
  async function (this: GameWorld) {
    await hiddenByReports(this);
  },
);

Given('a dilemma hidden by reports', async function (this: GameWorld) {
  await hiddenByReports(this);
});

Then('the dilemma is hidden from new games', async function (this: GameWorld) {
  assert.equal(await this.driver.isPlayableInNewGames(this.dilemmaId), false);
});

Then('an issue is created in the moderation repository', async function (this: GameWorld) {
  const { dilemmaId } = this;
  await this.driver.syncModeration();
  const issue = (await this.driver.moderationIssues()).find(({ body }) => body.includes(dilemmaId));
  assert.ok(issue, `No issue of ${dilemmaId} in the moderation repository`);
  // A doubtful dilemma a player saved or published goes to review, not hidden: nobody reported it.
  const inReview =
    (this.saved?.saved && this.saved.status === 'in-review') ||
    this.published?.published === 'in-review';
  if (!inReview) {
    assert.ok(issue.labels.includes('hidden-by-reports'), 'The issue does not say it is hidden');
  }
});

When('the team restores it', async function (this: GameWorld) {
  await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, 'restore');
});

When('the team withdraws it', async function (this: GameWorld) {
  await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, 'withdraw');
});

Then(
  'the dilemma returns to the status it had before being hidden',
  async function (this: GameWorld) {
    assert.ok(await this.driver.isPlayableInNewGames(this.dilemmaId));
  },
);

Then('the dilemma is not used in new games', async function (this: GameWorld) {
  assert.equal(await this.driver.isPlayableInNewGames(this.dilemmaId), false);
});

// A reported nickname

Given(
  '{string} is in an open room with a nickname that was reported',
  async function (this: GameWorld, player: string) {
    await this.hostIs('Ana');
    await this.isInTheRoom('Luis');
    await this.isInTheRoom(player);
    await this.driver.reportNickname('Luis', player);
    this.player = player;
  },
);

When('the team withdraws the nickname', async function (this: GameWorld) {
  await this.driver.teamDecides({ nickname: this.player }, 'withdraw');
});

Then(
  '{string} is shown with a generic nickname in that room',
  async function (this: GameWorld, player: string) {
    assert.match(await this.driver.nicknameOfIn('Ana', player), /^Jugador \d+$/);
  },
);

Then(
  'the withdrawn nickname is no longer proposed to {string} when she joins a room',
  async function (this: GameWorld, player: string) {
    this.moderationNotices = await this.driver.moderationNoticesOn(player);
    await this.driver.openInvitation(player, 'code');
    assert.equal(await this.driver.nicknameFieldSeenBy(player), '');
  },
);

Then(
  '{string} sees the reason, the facts, the rule applied, that a person decided it and how to appeal the next time she opens the app',
  async function (this: GameWorld, player: string) {
    const [notice] = this.moderationNotices;
    assert.ok(notice, `${player} sees no decision on her nickname`);
    assert.equal(notice.about, 'nickname');
    assert.equal(notice.outcome, 'withdrawn');
    assert.ok(notice.facts, 'The notice gives no facts');
    assert.ok(notice.rule && notice.byAPerson && notice.howToAppeal);
  },
);

// The dilemmas the players publish

/** Test data: who publishes the dilemmas the team decides on. */
const AUTHOR = 'Luis';

Given(
  /^a public dilemma in review(?: with an issue in the moderation repository)?$/,
  async function (this: GameWorld) {
    await waitsToBePublished(this, AUTHOR);
  },
);

When(
  'the team adds the label {string} to the issue',
  async function (this: GameWorld, label: string) {
    assert.equal(label, 'approve');
    await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, label);
  },
);

When(
  'the team rejects it for breaking a rule of the terms of use and writes the facts in the issue',
  async function (this: GameWorld) {
    await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, 'reject');
  },
);

Then('the dilemma is not published', async function (this: GameWorld) {
  assert.equal(await this.driver.dilemmaHasStatus(this.dilemmaId, 'in-exploration'), false);
  assert.equal(await this.driver.isPlayableInNewGames(this.dilemmaId), false);
});

Given(
  'a public dilemma with the gap {string} that passed the automatic filter',
  async function (this: GameWorld, gap: string) {
    assert.equal(gap, 'someone in the group');
    await createsADilemma(this, AUTHOR, { withTheGap: true });
    await publishes(this);
  },
);

Then(
  'the dilemma stays in review until the team approves or rejects it',
  async function (this: GameWorld) {
    await seenAs(this, 'in review');
    await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, 'approve');
    await seenAs(this, 'in exploration');
  },
);

Given('a public dilemma of a player hidden by reports', async function (this: GameWorld) {
  await hasOneInTheCatalog(this, AUTHOR);
  await this.driver.reportedByDifferentPlayers(this.dilemmaId, REPORT_THRESHOLD);
});

// Blocking a creator

/** Test data: the dilemma each blocked creator has in exploration, which the block keeps. */
const keptIn = new WeakMap<GameWorld, string>();

/** The team rejects a second dilemma of the creator, and blocks them with it. */
async function blocksTheCreator(world: GameWorld): Promise<void> {
  await waitsToBePublished(world, AUTHOR);
  await world.driver.teamDecides({ dilemmaId: world.dilemmaId }, 'reject', {
    blocksTheCreator: true,
  });
}

Given('a creator with public dilemmas', async function (this: GameWorld) {
  keptIn.set(this, await publishesADilemma(this, AUTHOR));
});

When('the team blocks the creator', async function (this: GameWorld) {
  await blocksTheCreator(this);
});

Then('the creator cannot create dilemmas', async function (this: GameWorld) {
  assert.equal(await this.driver.tryToCreateADilemma(AUTHOR), 'blocked');
});

Then('the public dilemmas of the creator are kept', async function (this: GameWorld) {
  const dilemmaId = keptIn.get(this);
  assert.ok(dilemmaId, 'The creator had no public dilemma');
  assert.ok(await this.driver.dilemmaHasStatus(dilemmaId, 'in-exploration'));
});

Then('the creator can still play', async function (this: GameWorld) {
  await playsAGame(this, AUTHOR);
});

Then(
  'the creator sees the reason, the facts, the rule applied, that a person decided it and how to appeal',
  async function (this: GameWorld) {
    toldByThePerson(await this.driver.blockSeenBy(AUTHOR));
  },
);

Given('a blocked creator', async function (this: GameWorld) {
  await blocksTheCreator(this);
  assert.equal(await this.driver.tryToCreateADilemma(AUTHOR), 'blocked');
});

When('the team unblocks the creator', async function (this: GameWorld) {
  await this.driver.teamUnblocksTheCreatorOf(this.dilemmaId);
});

Then('the creator can create dilemmas again', async function (this: GameWorld) {
  assert.equal(await this.driver.tryToCreateADilemma(AUTHOR), 'form');
  await createsADilemma(this, AUTHOR);
});

// Whoever reported

Given(
  'a dilemma reported by a player and by a web notice with an email',
  async function (this: GameWorld) {
    await this.hostIs('Ana');
    await this.isInTheRoom('Luis');
    await this.isInTheRoom('Marta');
    await this.game();
    this.dilemmaId = (await this.driver.report('Luis', 'offensive')).dilemmaId;
    this.player = 'Luis';
    await this.driver.sendIllegalContentNotice({
      dilemmaId: this.dilemmaId,
      email: 'person@example.test',
    });
  },
);

When('the team decides on it', async function (this: GameWorld) {
  await this.driver.teamDecides({ dilemmaId: this.dilemmaId }, 'withdraw');
});

Then(
  'the player gets the decision the next time they open the app',
  async function (this: GameWorld) {
    const [notice] = await this.driver.moderationNoticesOn(this.player);
    assert.ok(notice, `${this.player} gets no decision`);
    assert.equal(notice.outcome, 'withdrawn');
  },
);

Then(
  'the person who sent the web notice gets the decision by email',
  async function (this: GameWorld) {
    const emails = await this.driver.emailsTo('person@example.test');
    assert.ok(emails.some(({ subject }) => subject.startsWith('Decisión')));
  },
);

// A private dilemma

/** Test data: who creates the private dilemma, and who reports it in the room. */
const CREATOR = 'Ana';
const REPORTER = 'Luis';

Given('a private dilemma reported in a room', async function (this: GameWorld) {
  await this.hostIs(CREATOR);
  await this.isInTheRoom(REPORTER);
  await this.isInTheRoom('Marta');
  this.requestGame();
  this.dilemmaId = await firstDilemmaIsPrivateOf(this, CREATOR);
  await this.driver.report(REPORTER, 'offensive');
});

Then('its creator can no longer add it to any room', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  assert.ok(!(await this.driver.ownDilemmasToChoose(creator)).includes(dilemmaId), 'It is offered');
  const mine = await this.driver.myDilemmasSeenBy(creator);
  assert.ok(
    mine.every((dilemma) => dilemma.dilemmaId !== dilemmaId || dilemma.status === 'withdrawn'),
    'It is still playable among the dilemmas of its creator',
  );
});

Then(
  'its creator sees the reason, the facts, the rule applied, that a person decided it and how to appeal',
  async function (this: GameWorld) {
    const { dilemmaId, creator } = myDilemmaOf(this);
    const { rejection, status } = await this.driver.myDilemmaSeenBy(creator, dilemmaId);
    assert.ok(rejection, `${creator} is told no reason of the dilemma, ${status}`);
    assert.ok(rejection.rule && rejection.facts, `${creator} is told no rule or facts`);
    assert.equal(rejection.decidedBy, 'person');
    assert.equal(rejection.howToAppeal, true);
  },
);
