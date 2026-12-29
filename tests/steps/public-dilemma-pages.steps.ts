import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { LanguageDto } from '@thelever-app/protocol';
import type { DilemmaLanguage, PublicPageView } from '../support/driver.ts';
import { languageNamed } from '../support/scenario-words.ts';
import type { GameWorld } from '../support/world.ts';

async function pageOf(
  world: GameWorld,
  name: string,
  language: DilemmaLanguage = 'es',
): Promise<PublicPageView> {
  const page = await world.driver.publicPageOf(name, language);
  assert.ok(page, `"${name}" has no public page in ${language}`);
  return page;
}

Given(
  'the dilemma {string} is in the general catalog',
  async function (this: GameWorld, name: string) {
    this.dilemmaName = name;
    await this.driver.catalogDilemmaNamed(name);
  },
);

Given(
  'the dilemma {string} is in the general catalog without reviewed arguments',
  async function (this: GameWorld, name: string) {
    this.dilemmaName = name;
    await this.driver.catalogDilemmaNamed(name);
  },
);

Given('{string} has reviewed arguments', async function (this: GameWorld, name: string) {
  await this.driver.reviewArgumentsOf(name);
});

Given('the arguments of {string} are reviewed', async function (this: GameWorld, name: string) {
  await this.driver.reviewArgumentsOf(name);
});

Given('the dilemma {string} is a private dilemma', async function (this: GameWorld, name: string) {
  await this.driver.dilemmaOutsideTheCatalogNamed(name, 'private');
});

Given(
  'the dilemma {string} is a dilemma in exploration',
  async function (this: GameWorld, name: string) {
    await this.driver.dilemmaOutsideTheCatalogNamed(name, 'in-exploration');
  },
);

Given(
  'the dilemma {string} is a dilemma for adults',
  async function (this: GameWorld, name: string) {
    // With its arguments reviewed, so its age is all that keeps it off the web.
    await this.driver.catalogDilemmaNamed(name, { minimumAge: 18 });
    await this.driver.reviewArgumentsOf(name);
  },
);

Given(
  'the dilemma {string} is a compromising dilemma',
  async function (this: GameWorld, name: string) {
    // With its arguments reviewed, so being compromising is all that keeps it off the web.
    await this.driver.catalogDilemmaNamed(name, { compromising: true });
    await this.driver.reviewArgumentsOf(name);
  },
);

// Nothing counts the answers of a dilemma before the world result does: the public page has
// nothing to show of them either way.
Given('{string} has more than 20 answers', function (this: GameWorld, name: string) {
  this.dilemmaName = name;
});

Given('{string} is removed from the catalog', async function (this: GameWorld, name: string) {
  this.dilemmaName = name;
  await this.driver.removeFromTheCatalog(name);
});

When('the public pages are generated', async function (this: GameWorld) {
  await this.driver.generatePublicPages();
});

When('a visitor opens the public page of {string}', async function (this: GameWorld, name: string) {
  await this.driver.generatePublicPages();
  this.publicPage = await pageOf(this, name);
});

When('a visitor opens its public page', async function (this: GameWorld) {
  await this.driver.generatePublicPages();
  this.publicPage = await pageOf(this, this.dilemmaName);
});

When(
  'a visitor chooses {word} in the language menu of the public page of {string}',
  async function (this: GameWorld, language: string, name: string) {
    await this.driver.generatePublicPages();
    this.publicPage = await this.driver.switchLanguageOfThePublicPage(
      name,
      languageNamed(language),
    );
  },
);

When(
  'a visitor chooses to play {string} with the group',
  async function (this: GameWorld, name: string) {
    await this.driver.generatePublicPages();
    await this.driver.playWithTheGroupFromThePublicPage(name);
    this.dilemmaToPlayWithTheGroup = name;
  },
);

Given('the visitor has never chosen a language in the app', async function (this: GameWorld) {
  await this.driver.visitorWithoutAChosenLanguage();
});

When(
  'a visitor chooses to play {string} with the group from its public page in {word}',
  async function (this: GameWorld, name: string, language: string) {
    await this.driver.generatePublicPages();
    await this.driver.playWithTheGroupFromThePublicPage(name, languageNamed(language));
    this.dilemmaToPlayWithTheGroup = name;
  },
);

Then('the app opens in {word}', async function (this: GameWorld, language: string) {
  assert.equal(await this.driver.languageOfTheApp(), languageNamed(language));
});

Then(
  '{string} has a public page in each language of the app',
  async function (this: GameWorld, name: string) {
    for (const language of LanguageDto.options) await pageOf(this, name, language);
  },
);

Then('each version links to the others', async function (this: GameWorld) {
  for (const language of LanguageDto.options) {
    const page = await pageOf(this, this.dilemmaName, language);
    const others = LanguageDto.options.filter((other) => other !== language);
    assert.deepEqual([...page.otherLanguages].sort(), [...others].sort());
  }
});

Then('{string} has no public page', async function (this: GameWorld, name: string) {
  for (const language of LanguageDto.options) {
    assert.equal(await this.driver.publicPageOf(name, language), undefined);
  }
});

Then(
  'the visitor sees the dilemma, its options and the arguments for and against each option',
  function (this: GameWorld) {
    const page = this.publicPage!;
    assert.ok(page.text, 'the page shows no dilemma');
    assert.ok(page.options.length >= 2, 'the page shows no options');
    assert.equal(page.arguments.length, page.options.length);
    for (const argument of page.arguments) {
      assert.ok(argument.for && argument.against, 'an option lacks an argument for or against');
    }
  },
);

Then('the visitor does not see who created it', function (this: GameWorld) {
  assert.equal(this.publicPage!.author, undefined);
});

Then('the visitor does not see how the world voted', function (this: GameWorld) {
  assert.equal(this.publicPage!.worldResult, undefined);
});

Then(
  'the visitor sees the public page of {string} in {word}',
  async function (this: GameWorld, name: string, language: string) {
    const code = languageNamed(language);
    assert.equal(this.publicPage!.language, code);
    assert.equal(this.publicPage!.text, (await pageOf(this, name, code)).text);
  },
);

Then(
  'before creating it, the visitor sees that the game starts with {string}',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.startingDilemmaShownToTheVisitor(), name);
  },
);

Then(
  'a room is created whose round 1 is the specific dilemma {string}',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.firstRoundDilemmaOfTheVisitorRoom(), name);
  },
);

Then('the address of its page answers that it no longer exists', async function (this: GameWorld) {
  assert.equal(await this.driver.statusOfThePublicPageOf(this.dilemmaName), 410);
});

Then(
  'the public page of {string} shows its arguments and can be indexed',
  async function (this: GameWorld, name: string) {
    const page = await pageOf(this, name);
    assert.equal(page.arguments.length, page.options.length);
    assert.equal(page.indexable, true);
  },
);

Then('the sitemap does not include it', async function (this: GameWorld) {
  assert.equal(await this.driver.sitemapIncludes(this.dilemmaName), false);
});

Then('the sitemap includes it', async function (this: GameWorld) {
  assert.equal(await this.driver.sitemapIncludes(this.dilemmaName), true);
});

Then('a banner ad appears below the arguments', async function (this: GameWorld) {
  assert.ok(await this.driver.bannerAdBelowTheArguments(), 'no ad appears below the arguments');
});

When(
  'a visitor chooses to vote on the public page of {string}',
  async function (this: GameWorld, name: string) {
    await this.driver.generatePublicPages();
    await this.driver.voteFromThePublicPage(name);
  },
);

Then(
  'the app opens on {string} ready to vote alone',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.dilemmaReadyToVoteAlone(), name);
  },
);

When('a visitor votes {string} alone in the app', async function (this: GameWorld, name: string) {
  await this.driver.voteAlone(name);
});

Given('the visitor objects to product analytics in the settings', async function (this: GameWorld) {
  await this.driver.visitorObjectsToProductAnalytics();
});

Then(
  'the product analytics counts that the visitor voted a dilemma alone',
  async function (this: GameWorld) {
    assert.equal((await this.driver.votesAloneCountedOfTheVisitor()).length, 1);
  },
);

Then('it says neither what the visitor voted nor which dilemma', async function (this: GameWorld) {
  const counted = await this.driver.votesAloneCountedOfTheVisitor();
  assert.ok(counted.length > 0, 'No vote alone was counted');
  for (const fact of counted) assert.deepEqual(Object.keys(fact), ['kind']);
});

Then('the product analytics counts no vote alone of the visitor', async function (this: GameWorld) {
  assert.deepEqual(await this.driver.votesAloneCountedOfTheVisitor(), []);
});

Then(
  'the vote counts for the world result of {string}',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.worldAnswersOf(name), 1);
  },
);

Then('nobody can see what the visitor voted', async function (this: GameWorld) {
  assert.equal(await this.driver.voteOfTheVisitorIsKept(), false);
});

Given(
  '{string} has {int} answers',
  async function (this: GameWorld, name: string, answers: number) {
    await this.driver.dilemmaWithWorldAnswers(name, answers);
  },
);

Then('the visitor sees that there are still too few answers', async function (this: GameWorld) {
  assert.equal((await this.driver.worldResultSeen()).tooFewAnswers, true);
});

Then('sees no figures of the world result', async function (this: GameWorld) {
  assert.deepEqual((await this.driver.worldResultSeen()).figures, []);
});

Then('the visitor sees that the dilemma is not available', async function (this: GameWorld) {
  assert.equal(await this.driver.dilemmaToVoteIsUnavailable(), true);
  assert.equal(await this.driver.dilemmaReadyToVoteAlone(), undefined);
});

Given('the visitor has never opened the app', async function (this: GameWorld) {
  await this.driver.visitorOnANewDevice();
});

Then('the visitor goes through the first access', async function (this: GameWorld) {
  assert.equal(await this.driver.firstAccessScreenOfTheVisitor(), 'age');
  await this.driver.visitorFinishesTheFirstAccess();
});

Then('then sees {string} ready to vote alone', async function (this: GameWorld, name: string) {
  assert.equal(await this.driver.dilemmaReadyToVoteAlone(), name);
});

When('a visitor opens any public page', async function (this: GameWorld) {
  await this.driver.generatePublicPages();
  // One of each kind the web has, as the requirement checks it: the home, a category and a dilemma.
  this.donationLinks = [
    await this.driver.donationLinksOn('home'),
    await this.driver.donationLinksOn('category'),
    await this.driver.donationLinksOn({ dilemma: this.dilemmaName }),
  ];
});

When('a visitor opens the home page', async function (this: GameWorld) {
  await this.driver.generatePublicPages();
  this.donationLinks = [await this.driver.donationLinksOn('home')];
});

Then('the footer has a link to support TheLever with a donation', function (this: GameWorld) {
  assert.ok(this.donationLinks.length > 0, 'No page of the public web was opened');
  assert.ok(this.donationLinks.every(({ inTheFooter }) => inTheFooter));
});

Then(
  'a block before the footer invites them to support TheLever with a donation',
  function (this: GameWorld) {
    assert.equal(this.donationLinks.at(-1)?.beforeTheFooter, true);
  },
);

Then(
  'a line after the arguments invites them to support TheLever with a donation',
  async function (this: GameWorld) {
    const links = await this.driver.donationLinksOn({ dilemma: this.dilemmaName });
    assert.equal(links.afterTheArguments, true);
  },
);

// The link a QR of a flyer carries, which may open a dilemma for adults

When(
  /^(a visitor|the player) opens the link to play "([^"]*)" with the group$/,
  async function (this: GameWorld, who: string, name: string) {
    await this.driver.openTheLinkToPlayWithTheGroup(
      name,
      who === 'the player' ? this.player : undefined,
    );
    this.dilemmaToPlayWithTheGroup = name;
  },
);

Then(
  'the player is told the dilemma is only for people 18 or over',
  async function (this: GameWorld) {
    assert.ok(await this.driver.toldTheDilemmaIsOnlyForAdults(), 'nobody told the player');
  },
);

Then('does not see the text of {string}', async function (this: GameWorld, name: string) {
  assert.notEqual(await this.driver.startingDilemmaShownToTheVisitor(), name);
});

Then(
  'the visitor saw that {string} does not fit a Classic room',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.startingDilemmaShownToTheVisitor(), name);
    assert.ok(await this.driver.startingDilemmaLeftOut(), `${name} was not shown left out`);
  },
);

Then('the room has 8 random rounds from every category', async function (this: GameWorld) {
  const rounds = await this.driver.roundsOfTheVisitorRoom();
  assert.equal(rounds.length, 8);
  for (const round of rounds) {
    assert.deepEqual(
      { origin: round.origin, categories: 'categories' in round ? round.categories : undefined },
      { origin: 'random', categories: null },
    );
  }
});

// Where a visitor came from, up to the app

When(
  'a visitor opens the public web from a link with the source {string} and the campaign {string}',
  async function (this: GameWorld, source: string, campaign: string) {
    await this.driver.openThePublicWebFrom(source, campaign);
    this.visitOrigin = { source, campaign, content: null };
  },
);

When('chooses to play from the home page', async function (this: GameWorld) {
  await this.driver.playFromThePublicHome();
});

Then(
  'the first visit is recorded with that source and that campaign',
  async function (this: GameWorld) {
    const origin = await this.driver.originOfTheFirstVisit();
    assert.equal(origin?.source, this.visitOrigin?.source);
    assert.equal(origin?.campaign, this.visitOrigin?.campaign);
  },
);

// The link of a dilemma, as a player shares it

Then(
  'the page has a preview with its name, its question and the image of TheLever',
  function (this: GameWorld) {
    assert.ok(this.publicPage, 'No public page was opened');
    const { preview, text } = this.publicPage;
    assert.equal(preview.title, `${this.dilemmaName} | TheLever`);
    assert.equal(preview.description, text);
    assert.match(preview.image, /^https?:\/\/[^/]+\/sent-game-preview\.png$/);
  },
);

When(
  /^a visitor opens the link of the dilemma "([^"]*)"( as a player shared it)?$/,
  async function (this: GameWorld, name: string, shared: string | undefined) {
    await this.driver.generatePublicPages();
    await this.driver.openTheLinkOfTheDilemma(name, shared !== undefined);
  },
);

Then(
  'the visitor is taken to the public page of {string}',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.publicPageTheVisitorIsOn(), name);
  },
);

Then(
  'the first visit is recorded as coming from a shared dilemma',
  async function (this: GameWorld) {
    assert.equal((await this.driver.originOfTheFirstVisit())?.ref, 'dilemma');
  },
);

When('the visitor shares the result', async function (this: GameWorld) {
  await this.driver.shareTheWorldResult();
});

Then(
  'the card of the visitor shows {string} and how the world voted',
  async function (this: GameWorld, name: string) {
    const card = await this.driver.worldCardOfTheVisitor();
    assert.equal(card?.name, name);
    assert.equal(card.percentages.length, 2);
    assert.equal(
      card.percentages.reduce((total, percentage) => total + percentage, 0),
      100,
    );
  },
);

Then(
  'the card goes with the link of the dilemma {string}',
  async function (this: GameWorld, name: string) {
    const linked = await this.driver.dilemmaOfTheLink(await this.driver.linkOfTheCardOf());
    assert.equal(linked?.name, name);
  },
);

Then('the visitor is not offered to share the result', async function (this: GameWorld) {
  assert.equal(await this.driver.offeredToShareTheWorldResult(), false);
});

Then('the visitor is offered to share the dilemma', async function (this: GameWorld) {
  assert.equal(await this.driver.offeredToShareTheDilemma(), true);
});

Then(
  'the visitor sees the detail of {string} in the catalog',
  async function (this: GameWorld, name: string) {
    assert.equal(await this.driver.catalogDetailTheVisitorIsOn(), name);
  },
);
