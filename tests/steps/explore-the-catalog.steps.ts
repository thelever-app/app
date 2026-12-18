import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Category } from '@thelever-app/game';
import type { CatalogDilemmaView, CatalogRowView } from '../support/driver.ts';
import { categoryNamed } from '../support/scenario-words.ts';
import { TEST_DILEMMAS } from '../support/test-catalog.ts';
import type { GameWorld } from '../support/world.ts';
import { createsADilemma } from './my-dilemmas.steps.ts';

/** What the scenario keeps of the catalog the player explored. */
interface Explored {
  /** The rows the catalog showed last, in order. */
  rows?: readonly CatalogRowView[];
  /** What the player searched last. */
  category?: Category;
  text?: string;
  /** The name the dilemma of the scenario has in the curated catalog, if it is one of its own. */
  name?: string;
  /** How many games and answers the scenario gave the dilemma. */
  played?: { readonly games: number; readonly answers: number };
  /** The detail of the dilemma, as the player opened it. */
  detail?: CatalogDilemmaView;
  /** Whether the app took the vote alone of the player. */
  voted?: boolean;
  /** How many dilemmas the best valued showed, and after which ones a banner was. */
  ads?: { readonly rows: number; readonly adsAfter: readonly number[] };
}

const exploredIn = new WeakMap<GameWorld, Explored>();

function explored(world: GameWorld): Explored {
  let kept = exploredIn.get(world);
  if (!kept) {
    kept = {};
    exploredIn.set(world, kept);
  }
  return kept;
}

/** Test data: the name of the dilemma a scenario adds to the curated catalog when no step brought one. */
const DILEMMA_OF_THE_CATALOG = 'TestDilemmaOfTheCatalog';

/** Test data: the player of a scenario that says how old they declared they are. */
const PLAYER_OF_THAT_AGE = 'Marta';

/** Test data: how many players play the best valued dilemma, and all of them like it. */
const BEST_VALUED_PLAYERS = 100;

/** Test data: how many players play the public dilemma of the player, and all of them like it. */
const OWN_PUBLIC_PLAYERS = 50;

/** A number of answers, split into two games. */
export function inTwoGames(answers: number): number[] {
  return [Math.ceil(answers / 2), Math.floor(answers / 2)];
}

/** The curation team approves a new dilemma of the general catalog, the one the scenario speaks of from then on. */
async function aCatalogDilemma(
  world: GameWorld,
  name: string,
  facts?: { readonly minimumAge?: 16 | 18; readonly compromising?: boolean },
): Promise<string> {
  world.dilemmaId = await world.driver.catalogDilemmaNamed(name, facts);
  explored(world).name = name;
  return world.dilemmaId;
}

/** The dilemma of the scenario or, if no step brought one, a new one of the general catalog. */
async function theDilemma(world: GameWorld): Promise<string> {
  return world.dilemmaId || aCatalogDilemma(world, DILEMMA_OF_THE_CATALOG);
}

function rowsOf(world: GameWorld): readonly CatalogRowView[] {
  const { rows } = explored(world);
  assert.ok(rows, 'The player has not opened the catalog');
  assert.ok(rows.length > 0, 'The catalog shows no dilemma');
  return rows;
}

function detailOf(world: GameWorld): CatalogDilemmaView {
  const { detail } = explored(world);
  assert.ok(detail, 'The player has not opened a dilemma in the catalog');
  return detail;
}

/** The row of the dilemma of the scenario, among those the catalog showed. */
function rowOfTheDilemma(world: GameWorld): CatalogRowView {
  const row = rowsOf(world).find(({ dilemmaId }) => dilemmaId === world.dilemmaId);
  assert.ok(row, `The catalog does not show ${world.dilemmaId}`);
  return row;
}

// Browsing and searching

When('the player opens the catalog', async function (this: GameWorld) {
  explored(this).rows = await this.driver.catalogSeenBy(this.player);
});

Then(
  'the player sees the dilemmas of the general catalog ordered by their valuation',
  async function (this: GameWorld) {
    for (const { dilemmaId } of rowsOf(this)) {
      const tested = TEST_DILEMMAS.find((dilemma) => dilemma.dilemmaId === dilemmaId);
      assert.notEqual(tested?.status, 'in-exploration', `${dilemmaId} is in exploration`);
    }
    // Every player who played it liked it: it is valued above any other, whatever its number.
    const best = await aCatalogDilemma(this, 'TestBestValued');
    await this.driver.playedByOthers(best, inTwoGames(BEST_VALUED_PLAYERS));
    await this.driver.likedBy(best, BEST_VALUED_PLAYERS);
    const [first] = await this.driver.catalogSeenBy(this.player);
    assert.equal(first?.dilemmaId, best, 'The best valued dilemma does not come first');
  },
);

When(
  'the player searches the catalog for the category {string}',
  async function (this: GameWorld, name: string) {
    const category = categoryNamed(name);
    explored(this).category = category;
    explored(this).rows = await this.driver.catalogSeenBy(this.player, { category });
  },
);

Then('the player sees the public dilemmas of that category', function (this: GameWorld) {
  const { category } = explored(this);
  for (const row of rowsOf(this)) assert.equal(row.category, category, row.dilemmaId);
});

When(
  'the player searches the catalog for the tag {string}',
  async function (this: GameWorld, tag: string) {
    explored(this).text = tag;
    explored(this).rows = await this.driver.catalogSeenBy(this.player, { text: tag });
  },
);

Then('the player sees the public dilemmas with that tag', function (this: GameWorld) {
  const { text } = explored(this);
  for (const row of rowsOf(this)) assert.ok(row.tags.includes(text!), row.dilemmaId);
});

// The test data has no Spanish words in its texts: the curation team adds one with that word.
When(
  'the player searches the catalog for {string}',
  async function (this: GameWorld, text: string) {
    await aCatalogDilemma(this, `TestQuestion ${text}`);
    explored(this).text = text;
    explored(this).rows = await this.driver.catalogSeenBy(this.player, { text });
  },
);

Then('the player sees the public dilemmas whose text contains it', function (this: GameWorld) {
  const text = explored(this).text!.toLowerCase();
  for (const row of rowsOf(this)) {
    assert.ok(row.text.toLowerCase().includes(text), `${row.dilemmaId} does not contain ${text}`);
  }
  rowOfTheDilemma(this);
});

// The background brought a player who already declared their age: this one is someone else.
Given('a player who declared an age of {int}', async function (this: GameWorld, age: number) {
  this.player = PLAYER_OF_THAT_AGE;
  await this.declaredAge(age);
});

Then('the player only sees dilemmas suitable from 16', function (this: GameWorld) {
  for (const row of rowsOf(this)) assert.equal(row.minimumAge, 16, row.dilemmaId);
});

// Likes

When('the player likes a dilemma from the catalog', async function (this: GameWorld) {
  this.dilemmaId = await this.driver.likeFromCatalog(this.player);
});

Given('the player liked a dilemma from the catalog', async function (this: GameWorld) {
  this.dilemmaId = await this.driver.likeFromCatalog(this.player);
});

Then(
  'the like counts for the valuation of the dilemma with a lower weight',
  async function (this: GameWorld) {
    // The rating weighs a like given from the catalog less than one given after playing.
    assert.equal(await this.driver.likeGivenTo(this.player, this.dilemmaId), 'catalog');
    assert.equal(await this.driver.likesOf(this.dilemmaId), 1);
  },
);

When('the player likes it again in the reveal after playing it', async function (this: GameWorld) {
  await this.driver.likeInTheRevealAfterPlaying(this.player, this.dilemmaId);
});

Then('the dilemma has a single like from the player', async function (this: GameWorld) {
  assert.equal(await this.driver.likesOf(this.dilemmaId), 1);
});

Then('that like counts with the weight of a like after playing', async function (this: GameWorld) {
  assert.equal(await this.driver.likeGivenTo(this.player, this.dilemmaId), 'game');
});

// The detail

Given(
  'a dilemma of the general catalog that {int} people have answered',
  async function (this: GameWorld, answers: number) {
    const dilemmaId = await aCatalogDilemma(this, 'TestHowItIsDoing');
    const games = inTwoGames(answers);
    await this.driver.playedByOthers(dilemmaId, games);
    await this.driver.likedBy(dilemmaId, 2);
    explored(this).played = { games: games.length, answers };
  },
);

When(/^the player opens (?:it|its detail) in the catalog$/, async function (this: GameWorld) {
  explored(this).detail = await this.driver.catalogDilemmaSeenBy(
    this.player,
    await theDilemma(this),
  );
});

When('the player opens a dilemma in the catalog', async function (this: GameWorld) {
  explored(this).detail = await this.driver.catalogDilemmaSeenBy(
    this.player,
    await theDilemma(this),
  );
});

Then(
  'the player sees its games, answers, likes and top reactions',
  async function (this: GameWorld) {
    const { played } = explored(this);
    assert.ok(played, 'No step played the dilemma');
    const detail = detailOf(this);
    assert.equal(detail.games, played.games);
    assert.equal(detail.answers, played.answers);
    assert.equal(detail.likes, await this.driver.likesOf(this.dilemmaId));
    assert.ok(detail.topReactions.length > 0, 'It shows no reactions');
  },
);

Then('the player does not see how people voted it', function (this: GameWorld) {
  assert.equal(detailOf(this).showsTheVotes, false);
});

Then('the player does not see the nickname of its creator', function (this: GameWorld) {
  assert.equal(detailOf(this).showsTheCreator, false);
});

Given('a dilemma with the gap in the general catalog', function (this: GameWorld) {
  const withTheGap = TEST_DILEMMAS.find(
    (dilemma) => dilemma.hasGap && dilemma.status === 'in-catalog' && dilemma.language === 'es',
  );
  assert.ok(withTheGap, 'The test data has no dilemma with the gap in the catalog');
  this.dilemmaId = withTheGap.dilemmaId;
});

Then('the player cannot vote it alone', function (this: GameWorld) {
  assert.equal(detailOf(this).canVoteAlone, false);
});

Then('the player can open the web form to report illegal content', function (this: GameWorld) {
  assert.equal(detailOf(this).illegalContentForm, '/denunciar');
});

// Playing, sending and voting alone

Given('a dilemma for adults in the general catalog', async function (this: GameWorld) {
  await aCatalogDilemma(this, 'TestForAdults', { minimumAge: 18 });
});

Given('a compromising dilemma in the general catalog', async function (this: GameWorld) {
  await aCatalogDilemma(this, 'TestCompromising', { compromising: true });
});

When(
  /^the player chooses to play (?:a dilemma|it) from its detail$/,
  async function (this: GameWorld) {
    const dilemmaId = await theDilemma(this);
    await this.driver.playFromTheCatalog(this.player, dilemmaId);
    this.dilemmaToPlayLive = dilemmaId;
  },
);

Then(
  'the player creates a room with that dilemma already chosen',
  async function (this: GameWorld) {
    const room = await this.driver.createTheRoomWithTheFirstDilemma(this.player);
    assert.equal(room.firstDilemma, this.dilemmaId);
  },
);

function roomOf(world: GameWorld) {
  assert.ok(world.roomOfTheFirstDilemma, 'The player created no room from a dilemma');
  return world.roomOfTheFirstDilemma;
}

Then('the room is anonymous with compromising dilemmas on', function (this: GameWorld) {
  const room = roomOf(this);
  assert.equal(room.variant, 'anonymous');
  assert.equal(room.compromisingDilemmas, true);
});

Then(
  /^(?:its round 1 is that dilemma|the room has that dilemma in round 1)$/,
  function (this: GameWorld) {
    assert.equal(roomOf(this).firstDilemma, this.dilemmaId);
  },
);

When(
  /^the player chooses to send (?:a dilemma|it) to a group from its detail$/,
  async function (this: GameWorld) {
    const dilemmaId = await theDilemma(this);
    await this.driver.sendFromTheCatalog(this.player, dilemmaId);
    this.sending = { device: this.player, dilemmaId };
  },
);

function sendingOf(world: GameWorld) {
  assert.ok(world.sending, 'The player chose no dilemma to send');
  return world.sending;
}

Then(
  /^the game (?:to send )?has that dilemma as its first round$/,
  async function (this: GameWorld) {
    const { device, dilemmaId } = sendingOf(this);
    assert.deepEqual(await this.driver.firstRoundToSendWith(device), {
      origin: 'specific',
      dilemmaId,
    });
  },
);

Then(
  'the game to send is anonymous with compromising dilemmas on',
  async function (this: GameWorld) {
    const ambience = await this.driver.ambienceToSendWith(sendingOf(this).device);
    assert.ok(
      ambience === 'classic-no-filter' || ambience === 'spicy-no-filter',
      `The game to send is ${ambience}`,
    );
  },
);

When(
  /^the player chooses to vote (?:a dilemma|it) alone from its detail$/,
  async function (this: GameWorld) {
    explored(this).voted = await this.driver.voteAloneFromTheCatalog(
      this.player,
      await theDilemma(this),
    );
  },
);

Then('the player votes it alone in the app', function (this: GameWorld) {
  assert.equal(explored(this).voted, true, 'The app did not take the vote');
});

Then('the vote counts for the world result of that dilemma', async function (this: GameWorld) {
  const { name } = explored(this);
  assert.ok(name, 'The dilemma of the scenario is not one of the curated catalog');
  assert.equal(await this.driver.worldAnswersOf(name), 1);
});

// Their own dilemmas

Given('a public dilemma of the player in the general catalog', async function (this: GameWorld) {
  const dilemmaId = await createsADilemma(this, this.player);
  await this.driver.publishInTheCatalog(this.player, dilemmaId);
  // Valued above the rest, so the first page of the catalog shows it.
  await this.driver.playedByOthers(dilemmaId, inTwoGames(OWN_PUBLIC_PLAYERS));
  await this.driver.likedBy(dilemmaId, OWN_PUBLIC_PLAYERS);
});

Then('that dilemma is marked as their own', function (this: GameWorld) {
  assert.equal(rowOfTheDilemma(this).own, true);
});

Then('the player cannot like it', function (this: GameWorld) {
  assert.equal(rowOfTheDilemma(this).likeable, false);
});

Then('opening it shows the player how it is doing', async function (this: GameWorld) {
  assert.equal(await this.driver.howItIsDoingFromTheCatalog(this.player, this.dilemmaId), true);
});

// The banner

When(
  'the player browses the best valued dilemmas of the catalog',
  async function (this: GameWorld) {
    explored(this).ads = await this.driver.catalogAdsSeenBy(this.player);
  },
);

Then('a banner ad appears after every 8 dilemmas', function (this: GameWorld) {
  const { ads } = explored(this);
  assert.ok(ads, 'The player has not browsed the catalog');
  const expected = Array.from({ length: Math.floor((ads.rows - 1) / 8) }, (_, i) => 8 * (i + 1));
  assert.ok(expected.length > 0, `The catalog shows ${ads.rows} dilemmas, too few for a banner`);
  assert.deepEqual(ads.adsAfter.slice(0, expected.length), expected);
});
