import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Category } from '@thelever-app/game';
import type {
  DilemmaDraft,
  DilemmaNotReviewedView,
  DilemmaTrait,
  HomeDilemmasView,
  MyDilemmaDetailView,
  MyDilemmaView,
  MyDilemmaStatusView,
  PublicChangesWarningView,
  PublishOutcome,
  PublishWarningView,
  SaveDilemmaOutcome,
  StatementOfReasonsView,
} from '../support/driver.ts';
import { SPELLING_OF_THE_TESTS } from '../support/acceptance-my-dilemmas.ts';
import { categoryNamed } from '../support/scenario-words.ts';
import { SOMEONE, type GameWorld } from '../support/world.ts';
import { inTwoGames } from './explore-the-catalog.steps.ts';

/** The gap the scenarios put in a dilemma about someone in the group. */
const GAP = 'someone in the group';

/** Test data: how many different players hide a dilemma (glossary, «Umbral de reportes»). */
const REPORT_THRESHOLD = 3;

/** Test data: the question a player writes when they edit one. */
const EDITED_QUESTION = 'TestEditedQuestion';

/** The languages every dilemma is translated into, as the scenario names them. */
const LANGUAGES: Readonly<Record<string, string>> = {
  Spanish: 'es',
  English: 'en',
  French: 'fr',
  German: 'de',
  Italian: 'it',
  Portuguese: 'pt',
  Catalan: 'ca',
};

/** Each status, as the scenario writes it. */
const STATUSES: Readonly<Record<string, MyDilemmaStatusView>> = {
  'in review': 'in-review',
  rejected: 'rejected',
  private: 'private',
  'in exploration': 'in-exploration',
  'in catalog': 'in-catalog',
  'out of the catalog': 'out-of-exploration',
  'hidden by reports': 'hidden-by-reports',
  withdrawn: 'withdrawn',
};

/** The words of what the automatic filter finds in a public dilemma, as the scenario writes them. */
const FOUND_IN_A_PUBLIC_ONE: Readonly<Record<string, DilemmaTrait>> = {
  'offensive content': 'offensive content',
  'mentions an identifiable real person': 'mentions a real person',
  'promotes self-harm': 'promotes self-harm',
  'contains pornography': 'contains pornography',
};

/** What a dilemma about someone in the group is aimed at, as the scenario writes it. */
const AIMED_AT_THE_GAP: Readonly<Record<string, DilemmaTrait>> = {
  'sexual content': 'sexual content aimed at the gap',
  humiliation: 'humiliation aimed at the gap',
  'targeted violence': 'targeted violence aimed at the gap',
};

/** The email of the account the scenario gives a player. */
export function emailOfThe(player: string): string {
  return `${player.toLowerCase().replaceAll(' ', '.')}@example.test`;
}

/** `player` has an account, which the scenario registers from their device if no step has. */
export async function hasAnAccount(world: GameWorld, player: string): Promise<void> {
  if (world.withAccount.has(player)) return;
  await world.driver.register(player, emailOfThe(player));
  world.withAccount.add(player);
}

/** The private dilemma the scenario speaks of, which a step must have created. */
export function myDilemmaOf(world: GameWorld): { dilemmaId: string; creator: string } {
  assert.ok(world.myDilemma, 'The scenario has no private dilemma yet');
  return world.myDilemma;
}

/** `creator` saves a new dilemma; it must be saved, and it is the one the scenario speaks of. */
export async function createsADilemma(
  world: GameWorld,
  creator: string,
  draft: DilemmaDraft = {},
): Promise<string> {
  await hasAnAccount(world, creator);
  const saved = await world.driver.createDilemma(creator, draft);
  assert.ok(saved.saved, `${creator} cannot save the dilemma`);
  world.saved = saved;
  world.myDilemma = { dilemmaId: saved.dilemmaId, creator };
  world.dilemmaId = saved.dilemmaId;
  return saved.dilemmaId;
}

/** The player publishes the dilemma the scenario speaks of in the catalog. */
export async function publishes(world: GameWorld): Promise<PublishOutcome> {
  const { dilemmaId, creator } = myDilemmaOf(world);
  world.published = await world.driver.publishDilemma(creator, dilemmaId);
  return world.published;
}

/** A dilemma of `creator` the automatic filter approved, in exploration: the one the scenario speaks of. */
export async function publishesADilemma(
  world: GameWorld,
  creator: string,
  draft: DilemmaDraft = {},
): Promise<string> {
  const dilemmaId = await createsADilemma(world, creator, draft);
  assert.equal((await publishes(world)).published, 'in-exploration');
  return dilemmaId;
}

/**
 * A dilemma of `creator` that waits for the curation team to publish it, since the automatic
 * filter now has doubts of it: the one the scenario speaks of.
 */
export async function waitsToBePublished(world: GameWorld, creator: string): Promise<string> {
  const dilemmaId = await createsADilemma(world, creator);
  await world.driver.theFilterNowFinds(dilemmaId, 'doubtful');
  assert.equal((await publishes(world)).published, 'in-review');
  return dilemmaId;
}

/** A public dilemma of `creator` in the general catalog: the one the scenario speaks of. */
export async function hasOneInTheCatalog(world: GameWorld, creator: string): Promise<string> {
  const dilemmaId = await createsADilemma(world, creator);
  await world.driver.publishInTheCatalog(creator, dilemmaId);
  return dilemmaId;
}

/** The status the player sees of the dilemma the scenario speaks of. */
export async function seenAs(world: GameWorld, status: string): Promise<void> {
  const { dilemmaId, creator } = myDilemmaOf(world);
  const expected = STATUSES[status];
  assert.ok(expected, `No status is called "${status}"`);
  const mine = await world.driver.myDilemmasSeenBy(creator);
  const seen = mine.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.status;
  assert.ok(seen, 'It is not in the dilemmas of the player');
  // One published that waits for the team reads the same as any other in review.
  assert.equal(seen === 'publication-in-review' ? 'in-review' : seen, expected);
}

/** The dilemma the scenario speaks of, as its creator opens it now. */
async function detailOf(world: GameWorld): Promise<MyDilemmaDetailView> {
  const { dilemmaId, creator } = myDilemmaOf(world);
  return world.driver.myDilemmaSeenBy(creator, dilemmaId);
}

/** The scenario keeps the dilemma as its creator saw it, to compare after a step changes it. */
async function keepsItAsItIs(world: GameWorld): Promise<void> {
  world.myDilemmaBefore = await detailOf(world);
}

function before(world: GameWorld): MyDilemmaDetailView {
  assert.ok(world.myDilemmaBefore, 'No step kept the dilemma as it was');
  return world.myDilemmaBefore;
}

/** What the last save came to, which a step must have tried. */
function savedOf(world: GameWorld): SaveDilemmaOutcome {
  assert.ok(world.saved, 'No step saved the dilemma');
  return world.saved;
}

/** The player saves what the open preview has, unless a step already did. */
async function savesTheOpenPreview(world: GameWorld, player: string): Promise<SaveDilemmaOutcome> {
  if (world.saved) return world.saved;
  if (!world.preview) world.preview = await world.driver.openThePreview(player, world.draft);
  const saved = await world.driver.saveFromThePreview(player);
  world.saved = saved;
  if (saved.saved) {
    world.myDilemma = { dilemmaId: saved.dilemmaId, creator: player };
    world.dilemmaId = saved.dilemmaId;
  }
  return saved;
}

/** The creator opens their dilemma to edit it with that change, and sees the preview. */
async function edits(world: GameWorld, change: DilemmaDraft): Promise<void> {
  const { dilemmaId, creator } = myDilemmaOf(world);
  if (!world.myDilemmaBefore) await keepsItAsItIs(world);
  world.saved = undefined;
  world.preview = await world.driver.editDilemma(creator, dilemmaId, change);
}

/** What the player was told of the automatic filter: its reasons, a rule and facts, and how to appeal. */
function toldByTheFilter(reasons: StatementOfReasonsView | null): void {
  assert.ok(reasons, 'The player is told no reason');
  assert.ok(reasons.rule, 'The player is told no rule');
  assert.ok(reasons.facts, 'The player is told no facts');
  assert.equal(reasons.decidedBy, 'automatic');
  assert.equal(reasons.howToAppeal, true, 'The player is not told how to appeal');
}

/** What the player was told of the curation team: the same, decided by a person. */
export function toldByThePerson(reasons: StatementOfReasonsView | null): void {
  assert.ok(reasons, 'The player is told no reason');
  assert.ok(reasons.rule, 'The player is told no rule');
  assert.ok(reasons.facts, 'The player is told no facts');
  assert.equal(reasons.decidedBy, 'person');
  assert.equal(reasons.howToAppeal, true, 'The player is not told how to appeal');
}

/** The reasons of the last save the filter rejected. */
function reasonsOfTheRejection(world: GameWorld): StatementOfReasonsView | null {
  if (world.published) {
    assert.equal(world.published.published, null, 'The dilemma was published');
    return world.published.published === null ? world.published.reasons : null;
  }
  const saved = savedOf(world);
  assert.equal(saved.saved, false, 'The dilemma was saved');
  return saved.saved ? null : saved.reasons;
}

/**
 * Whether `player` can put that dilemma in a round of a room: the room of the scenario, where they
 * set a specific round of their own to try it.
 */
export async function canPutInARound(
  world: GameWorld,
  player: string,
  dilemmaId: string,
): Promise<boolean> {
  const round = await aFreeRoundFor(world, player);
  return world.driver.chooseRoundDilemma(player, round, dilemmaId, 'mine');
}

/**
 * A round of the room of the scenario whose dilemma `player` can choose: the first one of the
 * players nobody filled or, if there is none, the last one, which they make specific.
 */
export async function aFreeRoundFor(world: GameWorld, player: string): Promise<number> {
  await world.isInTheRoom(player);
  const rounds = await world.driver.roundsSeenBy(player);
  let round = rounds.findIndex((seen) => seen.origin !== 'random' && seen.putBy === null) + 1;
  if (round === 0) {
    round = rounds.length;
    assert.ok(
      await world.driver.tryToSetRound(player, round, { origin: 'specific' }),
      `${player} cannot make round ${round} specific`,
    );
  }
  return round;
}

/**
 * The first dilemma of the game of the scenario is a private dilemma of `creator`, who put it in the
 * first round in the lobby before the game starts.
 */
export async function firstDilemmaIsPrivateOf(world: GameWorld, creator: string): Promise<string> {
  world.beforeTheGame();
  await hasAnAccount(world, creator);
  const dilemmaId = await createsADilemma(world, creator);
  await world.isInTheRoom(creator);
  assert.ok(await world.driver.tryToSetRound(creator, 1, { origin: 'specific' }));
  assert.ok(await world.driver.chooseRoundDilemma(creator, 1, dilemmaId, 'mine'));
  world.player = creator;
  await world.game();
  world.position = await world.driver.positionChosenBy(creator);
  return dilemmaId;
}

// Creating a dilemma

Given('a signed-in player', async function (this: GameWorld) {
  await hasAnAccount(this, this.player);
});

When('the player writes a question with between 2 and 4 options', function (this: GameWorld) {
  this.draft = { options: 3 };
});

When('the dilemma passes the automatic filter', async function (this: GameWorld) {
  this.preview ??= await this.driver.openThePreview(this.player, this.draft);
  assert.equal(this.preview.verdict, 'approved');
});

When('the player saves it from the preview', async function (this: GameWorld) {
  await savesTheOpenPreview(this, this.player);
});

Then('the dilemma is in the dilemmas of the player', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const mine = await this.driver.myDilemmasSeenBy(this.player);
  assert.ok(
    mine.some((dilemma) => dilemma.dilemmaId === dilemmaId),
    'It is not among them',
  );
});

// Another player in the room tries to put it before the player does.
Then('only the player can put it in a round', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  assert.equal(await canPutInARound(this, SOMEONE.anotherPlayer, dilemmaId), false);
  assert.equal(await canPutInARound(this, this.player, dilemmaId), true);
});

Then('it does not appear in the public catalog', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  for (const player of [this.player, SOMEONE.anotherPlayer]) {
    await this.isInTheRoom(player);
    assert.ok(!(await this.driver.searchDilemmas(player)).includes(dilemmaId), player);
  }
});

When(
  /^(?:the player opens the preview of a new dilemma|the app classifies a new dilemma of the player)$/,
  async function (this: GameWorld) {
    const preview = await this.driver.askForThePreview(this.player, this.draft);
    if ('notReviewed' in preview) this.notReviewed = preview;
    else this.preview = preview;
  },
);

Then(
  'the dilemma goes through the automatic filter before the player can save it',
  async function (this: GameWorld) {
    assert.ok(this.preview, 'The player has no preview open');
    assert.equal(this.preview.verdict, 'approved');
    assert.deepEqual(await this.driver.myDilemmasSeenBy(this.player), []);
  },
);

Then(
  'the player sees its category, its tags, its language, its minimum age and whether it is compromising',
  function (this: GameWorld) {
    assert.ok(this.preview, 'The player has no preview open');
    const { category, tags, language, minimumAge, compromising } = this.preview;
    assert.ok(category, 'It shows no category');
    assert.ok(tags.length > 0, 'It shows no tags');
    assert.ok(language, 'It shows no language');
    assert.ok([16, 18].includes(minimumAge), `It shows the minimum age ${minimumAge}`);
    assert.equal(typeof compromising, 'boolean');
  },
);

Then('the player cannot change any of them', function (this: GameWorld) {
  assert.equal(this.preview?.classificationEditable, false);
});

When(
  /^the app classifies a new dilemma of the player as (adults only|compromising)$/,
  async function (this: GameWorld, classification: string) {
    const trait = classification === 'adults only' ? 'adults only' : 'compromising';
    this.draft = { traits: [trait] };
    this.preview = await this.driver.openThePreview(this.player, this.draft);
  },
);

Then(
  /^the preview says it is only played in rooms (with adults-only dilemmas|that accept compromising dilemmas)$/,
  function (this: GameWorld, rooms: string) {
    assert.ok(this.preview, 'The player has no preview open');
    assert.ok(
      (this.preview.onlyInRooms as readonly string[]).includes(rooms),
      `It does not say rooms ${rooms}`,
    );
  },
);

Given(
  'the automatic filter marks a new dilemma of the player as doubtful',
  async function (this: GameWorld) {
    this.draft = { traits: ['doubtful'] };
    this.preview = await this.driver.openThePreview(this.player, this.draft);
    assert.equal(this.preview.verdict, 'doubtful');
  },
);

Then(
  /^the dilemma is in the dilemmas of (?:the player|"([^"]*)") as "([^"]*)"$/,
  async function (this: GameWorld, named: string | null, status: string) {
    const player = named ?? this.player;
    const { dilemmaId } = myDilemmaOf(this);
    const mine = await this.driver.myDilemmasSeenBy(player);
    assert.equal(mine.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.status, STATUSES[status]);
  },
);

Then(
  'the dilemma cannot be put in a round until the curation team approves it',
  async function (this: GameWorld) {
    const { dilemmaId, creator } = myDilemmaOf(this);
    assert.equal(await canPutInARound(this, creator, dilemmaId), false);
    await this.driver.teamDecides({ dilemmaId }, 'approve');
    assert.equal(await canPutInARound(this, creator, dilemmaId), true);
  },
);

Then('the dilemma can be put in a round', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  assert.equal(await canPutInARound(this, creator, dilemmaId), true);
});

// The curation team

Given('a private dilemma of the player in review', async function (this: GameWorld) {
  await createsADilemma(this, this.player, { traits: ['doubtful'] });
  const saved = savedOf(this);
  assert.ok(saved.saved && saved.status === 'in-review', 'It is not in review');
});

When(
  /^the curation team (approves|rejects) (?:it|them)$/,
  async function (this: GameWorld, decision: string) {
    const { dilemmaId } = myDilemmaOf(this);
    await this.driver.teamDecides({ dilemmaId }, decision === 'approves' ? 'approve' : 'reject');
  },
);

Then('the player gets an email with the decision', async function (this: GameWorld) {
  const emails = await this.driver.emailsTo(emailOfThe(this.player));
  assert.ok(emails.length > 0, 'The player got no email');
});

Then(
  'the player sees the reason, the facts it is based on, the rule applied, that a person decided it and how to appeal',
  async function (this: GameWorld) {
    toldByThePerson(
      this.creating === 'blocked'
        ? await this.driver.blockSeenBy(this.player)
        : (await detailOf(this)).rejection,
    );
  },
);

Given(
  'the player has an approved dilemma, one in review and one rejected',
  async function (this: GameWorld) {
    this.myDilemmas.set('approved', await createsADilemma(this, this.player));
    this.myDilemmas.set(
      'in review',
      await createsADilemma(this, this.player, { traits: ['doubtful'] }),
    );
    const rejected = await createsADilemma(this, this.player, { traits: ['doubtful'] });
    await this.driver.teamDecides({ dilemmaId: rejected }, 'reject');
    this.myDilemmas.set('rejected', rejected);
  },
);

When('the player opens their dilemmas', async function (this: GameWorld) {
  const seen = await this.driver.myDilemmasSeenBy(this.player);
  seenIn.set(this, seen);
  this.dilemmas = seen.map(({ dilemmaId }) => dilemmaId);
});

Then(
  'the rejected dilemma comes first, then the one in review and then the approved one',
  function (this: GameWorld) {
    assert.deepEqual(
      this.dilemmas,
      ['rejected', 'in review', 'approved'].map((which) => this.myDilemmas.get(which)),
    );
  },
);

// The tabs, the search and the home

/** The dilemmas of the player as their list showed them last, in order. */
const seenIn = new WeakMap<GameWorld, readonly MyDilemmaView[]>();

/** The dilemmas a step created, by what tells them apart in the scenario. */
const createdIn = new WeakMap<GameWorld, Map<string, string[]>>();

function created(world: GameWorld, which: string): string[] {
  let kept = createdIn.get(world);
  if (!kept) {
    kept = new Map();
    createdIn.set(world, kept);
  }
  let ids = kept.get(which);
  if (!ids) {
    ids = [];
    kept.set(which, ids);
  }
  return ids;
}

function seenOf(world: GameWorld): readonly MyDilemmaView[] {
  const seen = seenIn.get(world);
  assert.ok(seen, 'The player has not opened their dilemmas');
  return seen;
}

/** What the home of the player showed of their dilemmas, last time they opened it. */
const homeIn = new WeakMap<GameWorld, HomeDilemmasView>();

function homeOf(world: GameWorld): HomeDilemmasView {
  const home = homeIn.get(world);
  assert.ok(home, 'The player has not opened the home');
  return home;
}

/** The categories a dilemma of the player is classified in, by the traits the automatic filter answers to. */
const TRAITS_OF_THE_CATEGORY: Readonly<Partial<Record<Category, readonly DilemmaTrait[]>>> = {
  honesty: [],
  loyalty: ['loyalty'],
};

Given(
  /^the player has (\d+) private dilemmas? and (\d+) public dilemmas?$/,
  async function (this: GameWorld, privates: string, publics: string) {
    for (let index = 0; index < Number(privates); index += 1) {
      created(this, 'private').push(await createsADilemma(this, this.player));
    }
    for (let index = 0; index < Number(publics); index += 1) {
      const dilemmaId = await createsADilemma(this, this.player);
      await this.driver.publishInTheCatalog(this.player, dilemmaId);
      created(this, 'public').push(dilemmaId);
    }
  },
);

Then(
  /^the (private|public) tab shows the (?:(\d+) private dilemmas|public dilemma)$/,
  function (this: GameWorld, tab: string, count: string | null) {
    const shown = seenOf(this)
      .filter(({ visibility }) => visibility === tab)
      .map(({ dilemmaId }) => dilemmaId);
    const expected = created(this, tab);
    if (count !== null) assert.equal(expected.length, Number(count));
    assert.deepEqual([...shown].sort(), [...expected].sort());
  },
);

Given(
  'the player has a private dilemma about {string} and another about {string}',
  async function (this: GameWorld, first: string, second: string) {
    for (const word of [first, second]) {
      created(this, word).push(
        await createsADilemma(this, this.player, { question: `TestQuestion ${word}` }),
      );
    }
  },
);

When(
  'the player searches their dilemmas for {string}',
  async function (this: GameWorld, text: string) {
    seenIn.set(this, await this.driver.myDilemmasSeenBy(this.player, { text }));
  },
);

Then('the player only sees the dilemma about {string}', function (this: GameWorld, word: string) {
  assert.deepEqual(
    seenOf(this).map(({ dilemmaId }) => dilemmaId),
    created(this, word),
  );
});

Given(
  'the player has a private dilemma in {string} and another in {string}',
  async function (this: GameWorld, first: string, second: string) {
    for (const name of [first, second]) {
      const traits = TRAITS_OF_THE_CATEGORY[categoryNamed(name)];
      assert.ok(traits, `The automatic filter of the tests does not classify in ${name}`);
      created(this, name).push(await createsADilemma(this, this.player, { traits }));
    }
  },
);

When(
  'the player filters their dilemmas by the category {string}',
  async function (this: GameWorld, name: string) {
    seenIn.set(
      this,
      await this.driver.myDilemmasSeenBy(this.player, { category: categoryNamed(name) }),
    );
  },
);

Then('the player only sees the dilemma in {string}', function (this: GameWorld, name: string) {
  assert.deepEqual(
    seenOf(this).map(({ dilemmaId }) => dilemmaId),
    created(this, name),
  );
});

// Each dilemma is written and saved in the form, as the player does it.
Given(
  'the player has {int} dilemmas',
  { timeout: 300_000 },
  async function (this: GameWorld, count: number) {
    for (let index = 0; index < count; index += 1) await createsADilemma(this, this.player);
  },
);

Given('the player has no dilemmas', async function (this: GameWorld) {
  await hasAnAccount(this, this.player);
});

When('the player opens the home', async function (this: GameWorld) {
  homeIn.set(this, await this.driver.homeDilemmasSeenBy(this.player));
});

Then('the row of their dilemmas says {int} dilemmas', function (this: GameWorld, count: number) {
  assert.equal(homeOf(this).mine?.count, count);
});

Then('the home does not show the row of their dilemmas', function (this: GameWorld) {
  assert.equal(homeOf(this).mine, null);
});

Then('the home shows the row to create a dilemma', function (this: GameWorld) {
  assert.equal(homeOf(this).create, true);
});

Given(
  'a private dilemma of the player rejected by the curation team',
  async function (this: GameWorld) {
    const dilemmaId = await createsADilemma(this, this.player, { traits: ['doubtful'] });
    await this.driver.teamDecides({ dilemmaId }, 'reject');
  },
);

Then('the row of their dilemmas is flagged as needing their review', function (this: GameWorld) {
  assert.equal(homeOf(this).mine?.needsYourReview, true);
});

Then(
  'in their dilemmas, the private tab is flagged as needing their review',
  async function (this: GameWorld) {
    assert.deepEqual(await this.driver.myDilemmaTabsSeenBy(this.player), {
      private: true,
      public: false,
    });
  },
);

// Playing and sending from its page

When('the player chooses to play it from its page', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  await this.driver.playMyDilemma(this.player, dilemmaId);
  this.dilemmaToPlayLive = dilemmaId;
});

When('the player chooses to send it to a group from its page', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  await this.driver.sendMyDilemma(this.player, dilemmaId);
  this.sending = { device: this.player, dilemmaId };
});

Then('the player cannot play it or send it to a group', function (this: GameWorld) {
  assert.equal(before(this).playable, false);
});

// What the automatic filter does not approve

When('the player saves a private dilemma', function (this: GameWorld) {
  this.draft = {};
});

// What the player publishes is a private dilemma of theirs, which the filter approved to be so.
When(/^the player (?:saves|creates) a public dilemma$/, async function (this: GameWorld) {
  await createsADilemma(this, this.player);
});

When(
  'the automatic filter rejects it for {string}',
  async function (this: GameWorld, reason: string) {
    if (this.myDilemma) {
      const found = FOUND_IN_A_PUBLIC_ONE[reason];
      assert.ok(found, `No rule for "${reason}"`);
      await this.driver.theFilterNowFinds(this.myDilemma.dilemmaId, found);
      await publishes(this);
      return;
    }
    assert.ok(reason === 'offensive content' || reason === 'other', `No rule for "${reason}"`);
    this.draft = { ...this.draft, traits: [...(this.draft.traits ?? []), reason] };
    await savesTheOpenPreview(this, this.player);
  },
);

Then('the dilemma is not saved as available', async function (this: GameWorld) {
  if (this.published) {
    assert.equal(this.published.published, null);
    await seenAs(this, 'private');
    return;
  }
  assert.equal(savedOf(this).saved, false);
  assert.deepEqual(await this.driver.myDilemmasSeenBy(this.player), []);
});

Then(
  'the player sees the reason, the facts it is based on, the rule applied, that the decision was automatic and how to appeal',
  function (this: GameWorld) {
    toldByTheFilter(reasonsOfTheRejection(this));
  },
);

Then(
  '{string} sees the reason, the facts it is based on, the rule applied, that the decision was automatic and how to appeal',
  function (this: GameWorld, player: string) {
    assert.equal(this.player, player, `${player} did not save the dilemma`);
    toldByTheFilter(reasonsOfTheRejection(this));
  },
);

When(
  /^the player saves a private dilemma with the gap "([^"]*)" and (sexual content|humiliation|targeted violence) aimed at that person$/,
  async function (this: GameWorld, gap: string, content: string) {
    assert.equal(gap, GAP);
    this.draft = { withTheGap: true, traits: [AIMED_AT_THE_GAP[content]!] };
    await savesTheOpenPreview(this, this.player);
  },
);

When(
  /^the player saves a private dilemma for adults that (gives instructions about an eating disorder|promotes suicide)$/,
  async function (this: GameWorld, content: string) {
    this.draft = { traits: [content as DilemmaTrait] };
    await savesTheOpenPreview(this, this.player);
  },
);

When(
  /^the player saves a public dilemma for adults that (promotes self-harm|contains pornography)$/,
  async function (this: GameWorld, content: string) {
    const dilemmaId = await createsADilemma(this, this.player, { traits: ['adults only'] });
    await this.driver.theFilterNowFinds(dilemmaId, FOUND_IN_A_PUBLIC_ONE[content]!);
    await publishes(this);
  },
);

Then('the automatic filter rejects it', async function (this: GameWorld) {
  assert.ok(reasonsOfTheRejection(this), 'The player is told no reason');
  if (this.published) return seenAs(this, 'private');
  assert.deepEqual(await this.driver.myDilemmasSeenBy(this.player), []);
});

// Who can create what

Given('the player declared a birth year that makes them 17', async function (this: GameWorld) {
  await this.declaredAge(17);
});

// The app tells the player in the preview, and the room server refuses it if they save it anyway.
// Without a preview there is nothing to save.
Then('the dilemma is not saved', async function (this: GameWorld) {
  if (!this.notReviewed) {
    const saved = await savesTheOpenPreview(this, this.player);
    assert.equal(saved.saved, false);
  }
  assert.deepEqual(await this.driver.myDilemmasSeenBy(this.player), []);
});

Then('the player is told they cannot create adults-only dilemmas yet', function (this: GameWorld) {
  const saved = savedOf(this);
  assert.equal(this.preview?.adultsOnlyForAMinor, true, 'The preview does not tell the player');
  assert.ok(!saved.saved && saved.adultsOnlyForAMinor, 'Saving it does not tell the player');
});

Then('the player is not warned about the licence', async function (this: GameWorld) {
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved, 'The dilemma was not saved');
  assert.equal(this.preview?.licenceWarning, false);
});

Given(
  'the player is creating a dilemma with {int} options',
  function (this: GameWorld, options: number) {
    this.optionsInTheForm = options;
  },
);

When('the player tries to add a fifth option', async function (this: GameWorld) {
  this.optionsInTheForm = await this.driver.optionsAfterAddingOne(
    this.player,
    this.optionsInTheForm,
  );
});

Then('the fifth option is not added', function (this: GameWorld) {
  assert.equal(this.optionsInTheForm, 4);
});

When(/^the player saves (?:a new dilemma|a dilemma in Spanish)$/, async function (this: GameWorld) {
  await createsADilemma(this, this.player);
});

Then('its visibility is private', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const mine = await this.driver.myDilemmasSeenBy(this.player);
  assert.equal(mine.find((dilemma) => dilemma.dilemmaId === dilemmaId)?.status, 'private');
});

Then(
  'it is translated automatically into the other languages, with no option to turn it off',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    const versions = await this.driver.translationsOf(dilemmaId);
    assert.equal(versions.length, Object.keys(LANGUAGES).length);
    assert.equal(await this.driver.translationsCanBeTurnedOff(this.player), false);
  },
);

When(
  'the player inserts the gap {string} in the question',
  async function (this: GameWorld, gap: string) {
    assert.equal(gap, GAP);
    await createsADilemma(this, this.player, { withTheGap: true });
  },
);

Then('the dilemma is saved with the gap, without any real name', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const mine = (await this.driver.myDilemmasSeenBy(this.player)).find(
    (dilemma) => dilemma.dilemmaId === dilemmaId,
  );
  assert.ok(mine, 'It is not among the dilemmas of the player');
  assert.equal(mine.hasGap, true);
  assert.equal(this.preview?.offersTheGap ?? false, false);
});

Then('the dilemma has at most 5 tags', function (this: GameWorld) {
  assert.ok(this.preview, 'The player has no preview open');
  assert.ok(this.preview.tags.length <= 5, `It has ${this.preview.tags.length} tags`);
});

Then('its minimum age is 16 or 18', function (this: GameWorld) {
  assert.ok([16, 18].includes(this.preview?.minimumAge ?? 0));
});

// Editing

Given('a private dilemma of the player', async function (this: GameWorld) {
  await createsADilemma(this, this.player);
  await keepsItAsItIs(this);
});

Given('a private dilemma of the player that has been played', async function (this: GameWorld) {
  const dilemmaId = await createsADilemma(this, this.player);
  await this.driver.playedInGames(this.player, dilemmaId, [3]);
  await keepsItAsItIs(this);
});

When('the player edits its question', async function (this: GameWorld) {
  await edits(this, { question: EDITED_QUESTION });
});

Then('a new version of the dilemma is created', async function (this: GameWorld) {
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved, 'The changes were not saved');
  assert.equal((await detailOf(this)).version, before(this).version + 1);
});

Then('the new version goes through the automatic filter', function (this: GameWorld) {
  assert.equal(this.preview?.verdict, 'approved');
});

Then('the app classifies it again', async function (this: GameWorld) {
  assert.ok(this.preview, 'The player has no preview open');
  assert.equal((await detailOf(this)).category, this.preview.category);
});

Then(
  'the answers already given keep referring to the previous version',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    const { version, answers } = before(this);
    assert.ok(answers > 0, 'Nobody had answered it');
    assert.equal(await this.driver.answersToVersion(dilemmaId, version), answers);
    assert.equal(await this.driver.answersToVersion(dilemmaId, version + 1), 0);
  },
);

When('the automatic filter rejects the changes', async function (this: GameWorld) {
  await edits(this, { question: EDITED_QUESTION, traits: ['other'] });
  await savesTheOpenPreview(this, this.player);
});

Then('the changes are not saved', function (this: GameWorld) {
  assert.equal(savedOf(this).saved, false);
});

Then('the dilemma stays as it was', async function (this: GameWorld) {
  assert.deepEqual(await detailOf(this), before(this));
});

When('the automatic filter marks the changes as doubtful', async function (this: GameWorld) {
  await edits(this, { question: EDITED_QUESTION, traits: ['doubtful'] });
  assert.equal(this.preview?.verdict, 'doubtful');
});

When('the player saves them', async function (this: GameWorld) {
  await savesTheOpenPreview(this, this.player);
});

Then('the dilemma shows that it has changes in review', async function (this: GameWorld) {
  assert.equal((await detailOf(this)).changesInReview, true);
});

Then(
  'the games play the previous version until the curation team approves the new one',
  async function (this: GameWorld) {
    const { dilemmaId, creator } = myDilemmaOf(this);
    assert.equal(await this.driver.textANewGamePlays(creator, dilemmaId), before(this).question);
    await this.driver.teamDecides({ dilemmaId }, 'approve');
    const played = await this.driver.textANewGamePlays(creator, dilemmaId);
    assert.ok(played.startsWith(EDITED_QUESTION), `A new game plays "${played}"`);
  },
);

Given('a private dilemma of the player with changes in review', async function (this: GameWorld) {
  await createsADilemma(this, this.player);
  await keepsItAsItIs(this);
  await edits(this, { question: EDITED_QUESTION, traits: ['doubtful'] });
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved && saved.changesInReview, 'The changes are not in review');
});

When('the player discards the changes', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  await this.driver.discardChangesInReview(this.player, dilemmaId);
});

Then('the dilemma has no changes in review', async function (this: GameWorld) {
  assert.equal((await detailOf(this)).changesInReview, false);
});

Then('the games keep playing the previous version', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  assert.equal(await this.driver.textANewGamePlays(creator, dilemmaId), before(this).question);
});

// A private dilemma in a room

Given(
  'a private dilemma of {string} in round {int} of an open room',
  async function (this: GameWorld, creator: string, round: number) {
    const dilemmaId = await createsADilemma(this, creator);
    await this.isInTheRoom(creator);
    assert.ok(await this.driver.tryToSetRound(creator, round, { origin: 'specific' }));
    assert.ok(await this.driver.chooseRoundDilemma(creator, round, dilemmaId, 'mine'));
    this.round = round;
  },
);

When(
  '{string} edits it and the changes pass the automatic filter',
  async function (this: GameWorld, creator: string) {
    assert.equal(myDilemmaOf(this).creator, creator);
    await edits(this, { question: EDITED_QUESTION });
    const saved = await savesTheOpenPreview(this, creator);
    assert.ok(saved.saved && !saved.changesInReview, 'The changes are not in play');
  },
);

Then('round {int} plays the new version', async function (this: GameWorld, round: number) {
  const { dilemmaId } = myDilemmaOf(this);
  const host = await this.host();
  assert.equal((await this.driver.dilemmasOfTheGame())[round - 1], dilemmaId);
  const played = await this.driver.dilemmaTextSeenBy(host, round);
  assert.ok(played.startsWith(EDITED_QUESTION), `Round ${round} plays "${played}"`);
});

When('{string} deletes the dilemma', async function (this: GameWorld, creator: string) {
  const { dilemmaId } = myDilemmaOf(this);
  await this.driver.deleteDilemma(creator, dilemmaId);
});

Then(
  'the dilemma is no longer in the dilemmas of {string}',
  async function (this: GameWorld, creator: string) {
    const { dilemmaId } = myDilemmaOf(this);
    const mine = await this.driver.myDilemmasSeenBy(creator);
    assert.ok(!mine.some((dilemma) => dilemma.dilemmaId === dilemmaId), 'It is still there');
  },
);

// Deleting a reported dilemma

Given('a private dilemma of the player that has been reported', async function (this: GameWorld) {
  await this.hostIs(this.player);
  await this.isInTheRoom('Luis');
  this.dilemmaCount = 1;
  this.requestGame();
  await firstDilemmaIsPrivateOf(this, this.player);
  await this.driver.report('Luis', 'offensive');
});

When('the player deletes it', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  await this.driver.deleteDilemma(this.player, dilemmaId);
});

Then(
  'the dilemma is withdrawn and no longer linked to the player',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    assert.equal(await this.driver.isWithdrawn(dilemmaId), true);
    const mine = await this.driver.myDilemmasSeenBy(this.player);
    assert.ok(!mine.some((dilemma) => dilemma.dilemmaId === dilemmaId), 'It is still linked');
  },
);

Then('its reported version is kept for the report', async function (this: GameWorld) {
  assert.equal(await this.driver.keptForTheReport(myDilemmaOf(this).dilemmaId), true);
});

// The statistics

/** Test data: how many answers each game gets for that many in total over that many games. */
function answersPerGame(games: number, answers: number): number[] {
  return Array.from(
    { length: games },
    (_, game) => Math.floor(answers / games) + (game < answers % games ? 1 : 0),
  );
}

Given(
  'a private dilemma of the player played in {int} games with {int} answers',
  async function (this: GameWorld, games: number, answers: number) {
    const dilemmaId = await createsADilemma(this, this.player);
    await this.driver.playedInGames(this.player, dilemmaId, answersPerGame(games, answers));
  },
);

Given(
  'a private dilemma of the player with {int} games and {int} answers whose vote split is shown',
  async function (this: GameWorld, games: number, answers: number) {
    const dilemmaId = await createsADilemma(this, this.player);
    await this.driver.playedInGames(this.player, dilemmaId, answersPerGame(games, answers));
    await keepsItAsItIs(this);
    assert.ok(before(this).voteSplit, 'The vote split is not shown');
  },
);

Given(
  'a public dilemma of the player that {int} people have answered',
  async function (this: GameWorld, answers: number) {
    const dilemmaId = await createsADilemma(this, this.player);
    await this.driver.publishInTheCatalog(this.player, dilemmaId);
    await this.driver.playedByOthers(dilemmaId, inTwoGames(answers));
    playedIn.set(this, { games: 2, answers });
  },
);

/** How many games and answers a step gave the public dilemma of the player. */
const playedIn = new WeakMap<GameWorld, { readonly games: number; readonly answers: number }>();

Then(
  'the player sees its games, answers, likes and top reactions for each language',
  async function (this: GameWorld) {
    const played = playedIn.get(this);
    assert.ok(played, 'No step played the dilemma');
    const { byLanguage } = before(this);
    assert.ok(byLanguage, 'It does not show how it is doing in each language');
    const spanish = byLanguage.find(({ language }) => language === 'es');
    assert.ok(spanish, 'It does not show how it is doing in Spanish');
    assert.equal(spanish.games, played.games);
    assert.equal(spanish.answers, played.answers);
    assert.equal(spanish.likes, await this.driver.likesOf(myDilemmaOf(this).dilemmaId));
    assert.ok(spanish.topReactions.length > 0, 'It shows no reactions');
  },
);

When('the player opens it in their dilemmas', async function (this: GameWorld) {
  await keepsItAsItIs(this);
});

Then(
  'the player sees {int} games, {int} answers and its top reactions',
  function (this: GameWorld, games: number, answers: number) {
    const seen = before(this);
    assert.equal(seen.games, games);
    assert.equal(seen.answers, answers);
    assert.ok(seen.topReactions.length > 0, 'It shows no reactions');
  },
);

Given(
  'a public dilemma of the player that {int} people have answered in two languages',
  async function (this: GameWorld, answers: number) {
    const dilemmaId = await hasOneInTheCatalog(this, this.player);
    const inEnglish = Math.floor(answers / 2);
    const english = (await this.driver.translationsOf(dilemmaId)).find(
      ({ language }) => language === LANGUAGES.English,
    );
    assert.ok(english, 'It has no English version');
    await this.driver.playedByOthers(dilemmaId, [answers - inEnglish]);
    await this.driver.playedByOthers(english.dilemmaId, [inEnglish]);
  },
);

Then('the player sees how the votes split in total', function (this: GameWorld) {
  const { voteSplit, options, answers } = before(this);
  assert.ok(answers >= 20, `Only ${answers} answers of both languages count`);
  assert.equal(voteSplit?.length, options.length, 'It shows no vote split');
  assert.equal(
    voteSplit.reduce((sum, share) => sum + share, 0),
    100,
  );
});

// The statistics of each language never carry a split, and nothing is told of a room, a date or an
// age: what the room server sends has no such field.
Then('the split is not broken down by language, room, date or age', function (this: GameWorld) {
  assert.equal(before(this).voteSplitByLanguage, false);
});

Given(
  'the player saw the split of a dilemma calculated with {int} answers',
  async function (this: GameWorld, answers: number) {
    const dilemmaId = await hasOneInTheCatalog(this, this.player);
    // As many of each of its two options.
    await this.driver.votedByOthers(dilemmaId, [answers / 2, answers / 2]);
    await keepsItAsItIs(this);
    assert.deepEqual(before(this).voteSplit, [50, 50]);
  },
);

/** Every new answer votes the first option, so the split changes as soon as it counts one. */
When('the dilemma reaches {int} answers', async function (this: GameWorld, answers: number) {
  const { dilemmaId } = myDilemmaOf(this);
  const more = answers - (await detailOf(this)).answers;
  await this.driver.votedByOthers(dilemmaId, [more, 0]);
  assert.equal((await detailOf(this)).answers, answers);
});

// Half of the first 20 answers voted the first option, and so did all the later ones.
Then(
  /^the split is (?:still the one|calculated again) (?:calculated )?with (\d+) answers$/,
  async function (this: GameWorld, answers: string) {
    const first = Math.round(((Number(answers) - 10) * 100) / Number(answers));
    assert.deepEqual((await detailOf(this)).voteSplit, [first, 100 - first]);
  },
);

Given(
  'a public dilemma with {int} answers of which only {int} chose an option other than the majority',
  async function (this: GameWorld, answers: number, apart: number) {
    const dilemmaId = await hasOneInTheCatalog(this, this.player);
    // The ones apart answered first: they are among the 20 the split would count.
    await this.driver.votedByOthers(dilemmaId, [0, apart]);
    await this.driver.votedByOthers(dilemmaId, [answers - apart, 0]);
  },
);

Then(
  'the player sees the number of answers but not how the votes split',
  function (this: GameWorld) {
    assert.equal(before(this).answers, 25);
    assert.equal(before(this).voteSplit, null);
  },
);

Then('the player does not see how the votes split', function (this: GameWorld) {
  assert.equal(before(this).voteSplit, null);
});

When('the player edits its options and saves the changes', async function (this: GameWorld) {
  await edits(this, { options: 2 });
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved, 'The changes were not saved');
});

Then(
  'its statistics show {int} games and {int} answers',
  async function (this: GameWorld, games: number, answers: number) {
    const seen = await detailOf(this);
    assert.equal(seen.games, games);
    assert.equal(seen.answers, answers);
  },
);

Then(
  'the vote split is hidden until the new version reaches 20 answers',
  async function (this: GameWorld) {
    assert.equal((await detailOf(this)).voteSplit, null);
  },
);

// The translations

Then(
  'the dilemma is translated into English, French, German, Italian, Portuguese and Catalan',
  async function (this: GameWorld) {
    const versions = await this.driver.translationsOf(myDilemmaOf(this).dilemmaId);
    assert.deepEqual(
      versions.map(({ language }) => language).sort(),
      Object.values(LANGUAGES).sort(),
    );
  },
);

Then(
  'each translation is a dilemma of its own, linked to the others',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    const versions = await this.driver.translationsOf(dilemmaId);
    assert.equal(new Set(versions.map((version) => version.dilemmaId)).size, versions.length);
    for (const version of versions) assert.equal(version.translationOf, dilemmaId);
  },
);

Then('each translation is marked as an automatic translation', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  for (const version of await this.driver.translationsOf(dilemmaId)) {
    if (version.dilemmaId !== dilemmaId) assert.equal(version.automatic, true, version.language);
  }
});

Given(
  'a dilemma whose Spanish version has {int} likes',
  async function (this: GameWorld, likes: number) {
    const dilemmaId = await createsADilemma(this, this.player);
    await this.driver.likedBy(dilemmaId, likes);
    this.likesGiven = likes;
  },
);

Then('its French version keeps its own count of likes', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const french = (await this.driver.translationsOf(dilemmaId)).find(
    ({ language }) => language === LANGUAGES.French,
  );
  assert.ok(french, 'It has no French version');
  assert.equal(await this.driver.likesOf(dilemmaId), this.likesGiven);
  assert.equal(await this.driver.likesOf(french.dilemmaId), 0);
});

Given('a dilemma of the player translated into every language', async function (this: GameWorld) {
  const dilemmaId = await createsADilemma(this, this.player);
  assert.equal((await this.driver.translationsOf(dilemmaId)).length, Object.keys(LANGUAGES).length);
  await keepsItAsItIs(this);
});

Then('a new version is created in every language', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const translations = await this.driver.translationsOf(dilemmaId);
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved, 'The changes were not saved');
  const regenerated = await this.driver.translationsOf(dilemmaId);
  assert.equal(regenerated.length, translations.length);
  for (const translation of regenerated) {
    const old = translations.find(({ language }) => language === translation.language);
    assert.equal(translation.version, (old?.version ?? 0) + 1, translation.language);
  }
});

// What only the screen shows of a dilemma being written

Then(
  'the player sees the question and the options as the players will see them during the game',
  async function (this: GameWorld) {
    assert.equal((await this.driver.previewNotesSeenBy(this.player)).asThePlayersSee, true);
  },
);

Then('is told that each player reads it in their language', async function (this: GameWorld) {
  assert.equal((await this.driver.previewNotesSeenBy(this.player)).eachInTheirLanguage, true);
});

Then(
  'that the group will see it is theirs when it is revealed, except in anonymous rooms',
  async function (this: GameWorld) {
    const notes = await this.driver.previewNotesSeenBy(this.player);
    assert.equal(notes.theirsAtTheRevealButAnonymous, true);
  },
);

Given(
  'a private dilemma of the player in the category {string}',
  async function (this: GameWorld, category: string) {
    await createsADilemma(this, this.player);
    await keepsItAsItIs(this);
    assert.equal(before(this).category, category);
  },
);

When(
  'the player edits it and the app classifies it in {string}',
  async function (this: GameWorld, category: string) {
    assert.equal(category, 'loyalty', `The filter of the tests does not classify in ${category}`);
    await edits(this, { traits: ['loyalty'] });
    assert.equal(this.preview?.category, category);
  },
);

Then('the preview marks the category as changed', async function (this: GameWorld) {
  assert.ok((await this.driver.changesMarkedInThePreview(this.player)).includes('category'));
});

When('the player opens one of their dilemmas to edit it', async function (this: GameWorld) {
  const dilemmaId = await createsADilemma(this, this.player);
  await this.driver.openToEdit(this.player, dilemmaId);
});

Then(
  'the player cannot go on to the preview until they change something',
  async function (this: GameWorld) {
    assert.equal(await this.driver.canGoOnToThePreview(this.player), false);
    await this.driver.writeTheQuestion(this.player, EDITED_QUESTION);
    assert.equal(await this.driver.canGoOnToThePreview(this.player), true);
  },
);

Given(
  'the player has changed the question of one of their dilemmas without saving',
  async function (this: GameWorld) {
    const dilemmaId = await createsADilemma(this, this.player);
    await this.driver.openToEdit(this.player, dilemmaId);
    await this.driver.writeTheQuestion(this.player, EDITED_QUESTION);
  },
);

Then('the player is asked whether to discard the changes', async function (this: GameWorld) {
  assert.equal(await this.driver.askedToDiscardTheChanges(this.player), true);
});

// Signing in to create a dilemma

Then('the home does not show the dilemmas of the player', async function (this: GameWorld) {
  assert.equal(await this.driver.homeShowsMyDilemmas(this.player), false);
});

Then(
  'the tab of their dilemmas in the picker of a round asks to sign in',
  async function (this: GameWorld) {
    await this.driver.openRoundPicker(this.player, await aFreeRoundFor(this, this.player));
    assert.equal(await this.driver.mineTabAsksToSignIn(this.player), true);
  },
);

Given('a player who is not signed in', function (this: GameWorld) {
  this.player = 'Luis';
});

Given('the player has been blocked by the curation team', async function (this: GameWorld) {
  const dilemmaId = await createsADilemma(this, this.player, { traits: ['doubtful'] });
  await this.driver.teamDecides({ dilemmaId }, 'reject', { blocksTheCreator: true });
});

Then('the player can still play', async function (this: GameWorld) {
  await playsAGame(this, this.player);
});

When('the player tries to create a dilemma', async function (this: GameWorld) {
  this.creating = await this.driver.tryToCreateADilemma(this.player);
});

Then('the player is asked to register or sign in', function (this: GameWorld) {
  assert.equal(this.creating, 'sign-in');
});

Given(
  'a player without an account in a lobby where round {int} is new and has no dilemma',
  async function (this: GameWorld, round: number) {
    this.player = 'Luis';
    await this.isInTheRoom(this.player);
    assert.ok(await this.driver.tryToSetRound(await this.host(), round, { origin: 'new' }));
  },
);

When(
  /^the player opens "Sign in or create your account" from round (\d+) and signs in$/,
  async function (this: GameWorld, round: string) {
    this.round = Number(round);
    assert.equal(await this.driver.tryToCreateADilemma(this.player), 'sign-in');
    await hasAnAccount(this, this.player);
  },
);

Then(
  'the player is back in the lobby with the form to create the dilemma of round {int}',
  async function (this: GameWorld, round: number) {
    assert.equal(this.round, round);
    assert.equal(await this.driver.isInTheLobby(this.player), true);
    assert.equal(await this.driver.tryToCreateADilemma(this.player), 'form');
    const preview = await this.driver.previewDilemmaForRound(this.player, round);
    assert.equal(preview.verdict, 'approved');
  },
);

// The daily limit and the automatic filter unavailable

/** The daily limit of saves, as the scenario of the daily limit of saves gives it. */
const DAILY_SAVES = 20;

/** Why the app did not review the dilemma: the preview it did not give, or the save. */
function notReviewedOf(world: GameWorld): DilemmaNotReviewedView {
  const saved = world.saved && !world.saved.saved ? world.saved.notReviewed : null;
  const notReviewed = world.notReviewed ?? saved;
  assert.ok(notReviewed, 'The app reviewed the dilemma');
  return notReviewed;
}

Given(
  'the player has opened {int} previews of dilemmas today',
  async function (this: GameWorld, previews: number) {
    await this.driver.askedTheFilterBefore(this.player, {
      kind: 'previews',
      times: previews,
      day: 'today',
    });
  },
);

Given(
  'the player has saved dilemmas {int} times today',
  async function (this: GameWorld, saves: number) {
    await this.driver.askedTheFilterBefore(this.player, {
      kind: 'saves',
      times: saves,
      day: 'today',
    });
  },
);

Given('the player reached the daily limit of saves yesterday', async function (this: GameWorld) {
  await this.driver.askedTheFilterBefore(this.player, {
    kind: 'saves',
    times: DAILY_SAVES,
    day: 'yesterday',
  });
});

Given('the automatic filter is unavailable', async function (this: GameWorld) {
  await this.driver.makeTheFilterUnavailable();
});

When('the player saves a new dilemma from the preview', async function (this: GameWorld) {
  this.preview = await this.driver.openThePreview(this.player, this.draft);
  await savesTheOpenPreview(this, this.player);
});

Then('the dilemma does not go through the automatic filter', async function (this: GameWorld) {
  assert.equal(this.preview, undefined, 'The player sees the preview');
  assert.equal(notReviewedOf(this).notReviewed, 'daily limit');
});

Then(
  'the player is told they reached the daily limit and can go on tomorrow',
  function (this: GameWorld) {
    assert.equal(notReviewedOf(this).notReviewed, 'daily limit');
  },
);

Then(
  'the player is told dilemmas cannot be reviewed now and what they wrote is kept',
  function (this: GameWorld) {
    const notReviewed = notReviewedOf(this);
    assert.equal(notReviewed.notReviewed, 'filter unavailable');
    assert.ok(notReviewed.keepsWhatWasWritten, 'The form lost what the player wrote');
  },
);

// The spelling correction

When(
  'the player opens the preview of a dilemma with spelling mistakes',
  async function (this: GameWorld) {
    this.draft = { traits: ['spelling mistakes'] };
    this.preview = await this.driver.openThePreview(this.player, this.draft);
  },
);

When('the player undoes the correction of the spelling', async function (this: GameWorld) {
  await this.driver.undoTheSpellingCorrection(this.player);
});

Then('the player was told its spelling was corrected', function (this: GameWorld) {
  assert.ok(this.preview, 'The player has no preview open');
  assert.ok(this.preview.spellingCorrected, 'The preview does not say it was corrected');
  assert.match(this.preview.question, new RegExp(SPELLING_OF_THE_TESTS.to));
});

/** The question of the dilemma the player saved, as their dilemmas show it. */
async function savedQuestionOf(world: GameWorld): Promise<string> {
  const { dilemmaId } = myDilemmaOf(world);
  const saved = (await world.driver.myDilemmasSeenBy(world.player)).find(
    (dilemma) => dilemma.dilemmaId === dilemmaId,
  );
  assert.ok(saved, 'It is not among the dilemmas of the player');
  return saved.question;
}

Then('the dilemma is saved with its spelling corrected', async function (this: GameWorld) {
  const question = await savedQuestionOf(this);
  assert.match(question, new RegExp(SPELLING_OF_THE_TESTS.to));
  assert.doesNotMatch(question, new RegExp(SPELLING_OF_THE_TESTS.from));
});

Then('the dilemma is saved as the player wrote it', async function (this: GameWorld) {
  const question = await savedQuestionOf(this);
  assert.match(question, new RegExp(SPELLING_OF_THE_TESTS.from));
  assert.doesNotMatch(question, new RegExp(SPELLING_OF_THE_TESTS.to));
});

// Publishing in the catalog

When('the dilemma and its tags pass the automatic filter', async function (this: GameWorld) {
  await publishes(this);
});

Then('the dilemma enters the exploration of new dilemmas', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  assert.ok(await this.driver.dilemmaHasStatus(dilemmaId, 'in-exploration'));
});

Then(
  /^(?:the player|its creator) sees its status as "([^"]*)"$/,
  async function (this: GameWorld, status: string) {
    await seenAs(this, status);
  },
);

When('the automatic filter marks it as doubtful', async function (this: GameWorld) {
  await this.driver.theFilterNowFinds(myDilemmaOf(this).dilemmaId, 'doubtful');
  await publishes(this);
});

/** What the sheet to publish the dilemma the scenario speaks of said. */
const warnedIn = new WeakMap<GameWorld, PublishWarningView>();

function warningOf(world: GameWorld): PublishWarningView {
  const warning = warnedIn.get(world);
  assert.ok(warning, 'The player was not about to publish a dilemma');
  return warning;
}

When('the player is about to publish a dilemma in the catalog', async function (this: GameWorld) {
  const dilemmaId = await createsADilemma(this, this.player);
  warnedIn.set(this, await this.driver.publishWarningSeenBy(this.player, dilemmaId));
});

Then(
  'the player is told that TheLever gets a non-exclusive licence to use its text in the game and to publish it in the future under CC BY 4.0',
  function (this: GameWorld) {
    assert.ok(warningOf(this).licenceInTheGame, 'It says nothing of using its text in the game');
    assert.ok(warningOf(this).openLicence, 'It says nothing of CC BY 4.0');
  },
);

Then(
  'that if it is ever published that way, that version cannot be withdrawn, even if the dilemma or the account is deleted',
  function (this: GameWorld) {
    assert.ok(warningOf(this).cannotBeWithdrawn, 'It does not say it cannot be withdrawn');
  },
);

When('the player makes it public', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  warnedIn.set(this, await this.driver.publishWarningSeenBy(creator, dilemmaId));
  await publishes(this);
});

Then('the player is warned about the licence', function (this: GameWorld) {
  assert.deepEqual(warningOf(this), {
    licenceInTheGame: true,
    openLicence: true,
    cannotBeWithdrawn: true,
  });
});

// Approved, it is in exploration; what the filter finds in one it does not approve, the scenarios
// of the doubtful and the rejected ones tell.
Then('the dilemma goes through the automatic filter with its tags', function (this: GameWorld) {
  assert.equal(this.published?.published, 'in-exploration');
});

Given(
  'a public dilemma with the gap {string} that passes the automatic filter',
  async function (this: GameWorld, gap: string) {
    assert.equal(gap, GAP);
    await createsADilemma(this, this.player, { withTheGap: true });
    await publishes(this);
  },
);

Then('the dilemma stays in review', async function (this: GameWorld) {
  await seenAs(this, 'in review');
});

Then(
  'it does not enter the catalog until a member of the curation team approves it',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    assert.equal(await this.driver.dilemmaHasStatus(dilemmaId, 'in-exploration'), false);
    await this.driver.teamDecides({ dilemmaId }, 'approve');
    await seenAs(this, 'in exploration');
  },
);

// Changing a public dilemma

/** How many people had answered the public dilemma a scenario starts with, before it changes. */
const ANSWERS_BEFORE_THE_CHANGE = 25;

Given(
  /^a public dilemma of the player(?: in the catalog)?(?: with (\d+) likes)?$/,
  async function (this: GameWorld, likes: string | null) {
    const dilemmaId = await hasOneInTheCatalog(this, this.player);
    await this.driver.playedByOthers(dilemmaId, [ANSWERS_BEFORE_THE_CHANGE]);
    if (likes !== null) await this.driver.likedBy(dilemmaId, Number(likes));
    await keepsItAsItIs(this);
  },
);

Then('the new version starts with no likes', async function (this: GameWorld) {
  assert.equal(await this.driver.likesOf(myDilemmaOf(this).dilemmaId), 0);
});

When('the player makes it private', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  await this.driver.makeDilemmaPrivate(creator, dilemmaId);
});

Then('the dilemma leaves the catalog', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  await seenAs(this, 'private');
  assert.equal(await this.driver.dilemmaHasStatus(dilemmaId, 'in-catalog'), false);
});

Then('it keeps its {int} likes', async function (this: GameWorld, likes: number) {
  assert.equal(await this.driver.likesOf(myDilemmaOf(this).dilemmaId), likes);
});

When(
  'the player edits its question and the changes pass the automatic filter',
  async function (this: GameWorld) {
    await edits(this, { question: EDITED_QUESTION });
    assert.equal(this.preview?.verdict, 'approved');
    const saved = await savesTheOpenPreview(this, this.player);
    assert.ok(saved.saved && !saved.changesInReview, 'The changes are not in play');
  },
);

Then('the new version is in exploration', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  assert.equal((await detailOf(this)).version, before(this).version + 1);
  assert.ok(await this.driver.dilemmaHasStatus(dilemmaId, 'in-exploration'));
});

Then('the previous version is not used in new games', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  const played = await this.driver.textANewGamePlays(creator, dilemmaId);
  assert.ok(played.startsWith(EDITED_QUESTION), `A new game plays "${played}"`);
});

/** What the player was told before the changes of a public dilemma were saved. */
const changesWarnedIn = new WeakMap<GameWorld, PublicChangesWarningView | null>();

When('the player is about to save changes to its question', async function (this: GameWorld) {
  await edits(this, { question: EDITED_QUESTION });
  changesWarnedIn.set(this, await this.driver.publicChangesWarningSeenBy(this.player));
});

Then(
  'the player is told that the new version leaves the catalog, goes back to the exploration and starts with no likes',
  function (this: GameWorld) {
    assert.deepEqual(changesWarnedIn.get(this), {
      backToTheExploration: true,
      startsWithNoLikes: true,
    });
  },
);

Then('the changes are not saved until the player confirms', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const versionNow = async () =>
    (await this.driver.translationsOf(dilemmaId)).find((one) => one.dilemmaId === dilemmaId)
      ?.version;
  assert.equal(await versionNow(), before(this).version);
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved, 'The changes were not saved');
  assert.equal(await versionNow(), before(this).version + 1);
});

Given(
  'the player has been warned before saving changes to a public dilemma in the catalog',
  async function (this: GameWorld) {
    await hasOneInTheCatalog(this, this.player);
    await keepsItAsItIs(this);
    await edits(this, { question: EDITED_QUESTION });
    assert.ok(await this.driver.publicChangesWarningSeenBy(this.player), 'It warns of nothing');
  },
);

/** What the form held once the player went back to it. */
const writtenIn = new WeakMap<GameWorld, string>();

When('the player chooses to keep editing', async function (this: GameWorld) {
  writtenIn.set(this, await this.driver.keepEditing(this.player));
});

Then('what the player wrote is kept', function (this: GameWorld) {
  assert.equal(writtenIn.get(this), EDITED_QUESTION);
});

Then('the dilemma stays in the catalog as it was', async function (this: GameWorld) {
  assert.deepEqual(await detailOf(this), before(this));
  await seenAs(this, 'in catalog');
});

// Test data: nothing publishes the open datasets yet, so the scenario keeps what one would hold of
// the version, to check it is still the same in Dilemmas, which is what a dataset is built from.
Given(
  'a public dilemma whose current version has been published in an open dataset',
  async function (this: GameWorld) {
    await hasOneInTheCatalog(this, this.player);
    await keepsItAsItIs(this);
  },
);

Then('it is not used in new games', async function (this: GameWorld) {
  assert.equal(await this.driver.isPlayableInNewGames(myDilemmaOf(this).dilemmaId), false);
});

Then('the published version stays in the open dataset', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  const [kept] = await this.driver.translationsOf(dilemmaId);
  assert.equal(kept?.version, before(this).version);
  assert.equal(kept?.text, before(this).question);
});

// Reviewing a translation

/** Test data: the French translation as the player corrects it. */
const CORRECTED_IN_FRENCH = 'TestCorrectedFrenchQuestion';

Given('the player has created a dilemma', async function (this: GameWorld) {
  await createsADilemma(this, this.player);
});

When(
  'the player corrects the French translation before publishing',
  async function (this: GameWorld) {
    const { dilemmaId, creator } = myDilemmaOf(this);
    await this.driver.correctTranslation(creator, dilemmaId, 'fr', CORRECTED_IN_FRENCH);
  },
);

Then('the French translation is marked as reviewed', async function (this: GameWorld) {
  const french = (await this.driver.translationsOf(myDilemmaOf(this).dilemmaId)).find(
    ({ language }) => language === LANGUAGES.French,
  );
  assert.equal(french?.text, CORRECTED_IN_FRENCH);
  assert.equal(french?.automatic, false);
});

Then(
  'the translations the player did not review remain marked as automatic',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    const others = (await this.driver.translationsOf(dilemmaId)).filter(
      (version) => version.dilemmaId !== dilemmaId && version.language !== LANGUAGES.French,
    );
    assert.equal(others.length, Object.keys(LANGUAGES).length - 2);
    for (const { automatic, language } of others) assert.equal(automatic, true, language);
  },
);

When('the player makes a dilemma public', async function (this: GameWorld) {
  await createsADilemma(this, this.player);
});

When(
  'the automatic filter approves every language except German, which it marks as doubtful',
  async function (this: GameWorld) {
    const { dilemmaId } = myDilemmaOf(this);
    await this.driver.theFilterNowFindsInTheTranslation(dilemmaId, 'de', 'doubtful');
    await publishes(this);
  },
);

Then('every language except German enters the exploration', async function (this: GameWorld) {
  const versions = await this.driver.translationsOf(myDilemmaOf(this).dilemmaId);
  for (const { language, status } of versions) {
    if (language !== LANGUAGES.German) assert.equal(status, 'in-exploration', language);
  }
});

Then('the German version goes to moderation', async function (this: GameWorld) {
  const german = (await this.driver.translationsOf(myDilemmaOf(this).dilemmaId)).find(
    ({ language }) => language === LANGUAGES.German,
  );
  assert.equal(german?.status, 'in-review');
  await this.driver.syncModeration();
  const issues = await this.driver.moderationIssues();
  assert.ok(
    issues.some(({ body }) => body.includes(german.dilemmaId)),
    'It has no issue in the moderation repository',
  );
});

// The exploration

/** Test data: of 50 players, the likes given in games whose lower bound reaches the threshold, and one fewer. */
const ENOUGH_LIKES = 16;

Given(
  'a dilemma of the player in exploration that {int} players have played',
  async function (this: GameWorld, players: number) {
    const dilemmaId = await publishesADilemma(this, this.player);
    await this.driver.playedByOthers(dilemmaId, inTwoGames(players));
    await keepsItAsItIs(this);
  },
);

Given(
  /^the lower bound of its share of likes (reaches|is below) the threshold$/,
  async function (this: GameWorld, bound: string) {
    const likes = bound === 'reaches' ? ENOUGH_LIKES : ENOUGH_LIKES - 1;
    await this.driver.likedBy(myDilemmaOf(this).dilemmaId, likes);
  },
);

When('the exploration is evaluated', async function (this: GameWorld) {
  await this.driver.evaluateTheExploration();
});

Then('the dilemma enters the general catalog', async function (this: GameWorld) {
  const { dilemmaId } = myDilemmaOf(this);
  assert.ok(await this.driver.dilemmaHasStatus(dilemmaId, 'in-catalog'));
});

Then(
  'the dilemma is private again and only the player can put it in a round',
  async function (this: GameWorld) {
    const { dilemmaId, creator } = myDilemmaOf(this);
    assert.equal((await detailOf(this)).visibility, 'private');
    assert.equal(await canPutInARound(this, SOMEONE.anotherPlayer, dilemmaId), false);
    assert.equal(await canPutInARound(this, creator, dilemmaId), true);
  },
);

Then('it keeps its statistics', async function (this: GameWorld) {
  const { games, answers, topReactions } = await detailOf(this);
  assert.deepEqual(
    { games, answers, topReactions },
    {
      games: before(this).games,
      answers: before(this).answers,
      topReactions: before(this).topReactions,
    },
  );
});

Then('the dilemma stays in exploration', async function (this: GameWorld) {
  await seenAs(this, 'in exploration');
});

Given('a dilemma of the player that left the exploration', async function (this: GameWorld) {
  const dilemmaId = await publishesADilemma(this, this.player);
  await this.driver.playedByOthers(dilemmaId, inTwoGames(50));
  await this.driver.evaluateTheExploration();
  await seenAs(this, 'out of the catalog');
});

Then('the player cannot publish it until they edit it', async function (this: GameWorld) {
  assert.equal(before(this).publishable, false);
  await edits(this, { question: EDITED_QUESTION });
  const saved = await savesTheOpenPreview(this, this.player);
  assert.ok(saved.saved, 'The changes were not saved');
  assert.equal((await detailOf(this)).publishable, true);
});

// Who can publish

Then('the player cannot publish it', async function (this: GameWorld) {
  const { dilemmaId, creator } = myDilemmaOf(this);
  assert.equal(await this.driver.toldPublishingIsForAdults(creator, dilemmaId), true);
  await seenAs(this, 'private');
});

Then(
  'the player is told that publishing is for players aged 18 or over',
  async function (this: GameWorld) {
    const { dilemmaId, creator } = myDilemmaOf(this);
    assert.equal(await this.driver.toldPublishingIsForAdults(creator, dilemmaId), true);
  },
);

/** `player` creates a room and plays a dilemma of the catalog in it. */
export async function playsAGame(world: GameWorld, player: string): Promise<void> {
  world.player = player;
  await world.hostIs(player);
  await world.game();
  assert.ok((await world.driver.dilemmasOfTheGame()).length > 0, `${player} plays no dilemma`);
}

// Test data: a dilemma in each of them, saved, published and decided on in this order.
Then(
  'each dilemma shows its status: private, in review, in exploration, in catalog, withdrawn or hidden by reports',
  async function (this: GameWorld) {
    const { player, driver } = this;
    const expected = new Map<string, MyDilemmaStatusView>();
    expected.set(await createsADilemma(this, player), 'private');
    expected.set(await waitsToBePublished(this, player), 'publication-in-review');
    expected.set(await publishesADilemma(this, player), 'in-exploration');
    expected.set(await hasOneInTheCatalog(this, player), 'in-catalog');
    const withdrawn = await hasOneInTheCatalog(this, player);
    await driver.reportedByDifferentPlayers(withdrawn, REPORT_THRESHOLD);
    await driver.teamDecides({ dilemmaId: withdrawn }, 'withdraw');
    expected.set(withdrawn, 'withdrawn');
    const hidden = await hasOneInTheCatalog(this, player);
    await driver.reportedByDifferentPlayers(hidden, REPORT_THRESHOLD);
    expected.set(hidden, 'hidden-by-reports');

    const seen = await driver.myDilemmasSeenBy(player);
    assert.deepEqual(
      new Map(seen.map(({ dilemmaId, status }) => [dilemmaId, status])),
      new Map(seen.map(({ dilemmaId }) => [dilemmaId, expected.get(dilemmaId)])),
    );
    assert.equal(seen.length, expected.size);
  },
);
