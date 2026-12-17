import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Ambience, OffReason, RoundContent, RoundView } from '../support/driver.ts';
import { AMBIENCE_NAMES, ambienceNamed } from '../support/scenario-words.ts';
import { catalogEntryOf } from '../support/test-catalog.ts';
import type { GameWorld } from '../support/world.ts';

/** The ambience a lobby shows by the name the scenarios give it, custom too. */
const SHOWN: Readonly<Record<string, string>> = { ...AMBIENCE_NAMES, Custom: 'custom' };

/** Why something is off, by the reason the scenarios give. */
const REASONS: Readonly<Record<string, OffReason>> = {
  'Only for people 18 or over': 'only-adults',
  'Someone in the room is under 18': 'minor-in-room',
  'only in anonymous rooms': 'only-anonymous',
};

/** The contents by the name the scenarios give them. */
const CONTENTS: Readonly<Record<string, RoundContent>> = {
  any: { age: 'any', compromising: 'any' },
  'adults only': { age: 'adults-only', compromising: 'any' },
  'adults-only': { age: 'adults-only', compromising: 'any' },
  compromising: { age: 'any', compromising: 'yes' },
  'adults only and compromising': { age: 'adults-only', compromising: 'yes' },
  'adults-only and compromising': { age: 'adults-only', compromising: 'yes' },
  'from 16 and not compromising': { age: 'from-16', compromising: 'no' },
  'not compromising': { age: 'any', compromising: 'no' },
};

/**
 * Test data, as the outline «Each ambience sets up the room» writes it: the contents of the 8
 * random rounds of each ambience.
 */
const CONTENTS_OF: Readonly<Record<Ambience, readonly RoundContent[]>> = {
  classic: ['any', 'any', 'any', 'any', 'any', 'any', 'any', 'any'].map(contentCalled),
  'classic-no-filter': [
    'any',
    'compromising',
    'any',
    'compromising',
    'any',
    'compromising',
    'any',
    'compromising',
  ].map(contentCalled),
  spicy: [
    'any',
    'adults-only',
    'any',
    'adults-only',
    'any',
    'adults-only',
    'any',
    'adults-only',
  ].map(contentCalled),
  'spicy-no-filter': [
    'any',
    'compromising',
    'adults-only',
    'adults-only and compromising',
    'any',
    'compromising',
    'adults-only',
    'adults-only and compromising',
  ].map(contentCalled),
};

function reasonCalled(reason: string): OffReason {
  const known = REASONS[reason];
  if (!known) throw new Error(`The steps do not know the reason "${reason}"`);
  return known;
}

function contentCalled(content: string): RoundContent {
  const known = CONTENTS[content];
  if (!known) throw new Error(`The steps do not know the content "${content}"`);
  return known;
}

/** The player goes through the first access on a new device, declaring that age. */
async function declaredAge(world: GameWorld, player: string, age: number): Promise<void> {
  await world.driver.newDevice(player, { country: 'ES' });
  await world.driver.openApp(player);
  await world.driver.declareAge(player, age);
  await world.driver.acceptTerms(player);
  await world.driver.giveGameConsent(player);
  await world.driver.answerCookieConsent(player);
}

/** That round of the room as the host sees it. */
async function roundOf(world: GameWorld, round: number): Promise<RoundView> {
  const seen = (await world.driver.roundsSeenBy(await world.host()))[round - 1];
  assert.ok(seen, `the room has no round ${round}`);
  return seen;
}

/** The host sets that random round to a content, keeping its categories. */
async function setContent(world: GameWorld, round: number, content: RoundContent) {
  const seen = await roundOf(world, round);
  const categories = seen.origin === 'random' ? seen.categories : null;
  return world.driver.tryToSetRound(await world.host(), round, {
    origin: 'random',
    categories,
    content,
  });
}

/** The dilemma the game plays in that round, every round of the room being played. */
async function dilemmaOfRound(world: GameWorld, round: number) {
  const host = await world.host();
  if (!(await world.driver.currentGameSeenBy(host))) await world.driver.startGame(host);
  const dilemmaIds = await world.driver.dilemmasOfTheGame();
  const rounds = await world.driver.roundsSeenBy(host);
  assert.equal(dilemmaIds.length, rounds.length, 'the game leaves out a round of the room');
  const dilemmaId = dilemmaIds[round - 1];
  assert.ok(dilemmaId, `the game has no round ${round}`);
  return catalogEntryOf(dilemmaId);
}

/** Who is in the lobby now, the host first. */
function inTheLobby(world: GameWorld): string[] {
  return [...world.inRoom];
}

// Creating a room with an ambience.

Then(
  'the player sees the ambiences {string} and {string}, each with a description and an example dilemma',
  async function (this: GameWorld, first: string, second: string) {
    const offered = await this.driver.ambiencesToCreateWith(this.player);
    const tones = offered.filter(({ ambience }) => !ambience.endsWith('-no-filter'));
    assert.deepEqual(
      tones.map(({ ambience }) => ambience),
      [first, second].map(ambienceNamed),
    );
    assert.ok(
      tones.every(({ described }) => described),
      'an ambience is not described',
    );
  },
);

Then('the switch {string} is off', async function (this: GameWorld, name: string) {
  assert.equal(name, 'No filter');
  assert.equal(await this.driver.noFilterOnBeforehand(this.player), false);
});

When(
  'the player chooses {string} with the switch {string} on',
  async function (this: GameWorld, tone: string, name: string) {
    assert.equal(name, 'No filter');
    this.beginRoomCreation(this.player, { ambience: ambienceNamed(`${tone} no filter`) });
  },
);

Then(
  'the player can choose {string} and {string}',
  async function (this: GameWorld, first: string, second: string) {
    const offered = await this.driver.ambiencesToCreateWith(this.player);
    for (const name of [first, second]) {
      const option = offered.find(({ ambience }) => ambience === ambienceNamed(name));
      assert.equal(option?.offBecause, null, `${name} is off`);
    }
  },
);

Then('no ambience is selected', async function (this: GameWorld) {
  assert.equal(await this.driver.ambienceChosenBeforehand(this.player), false);
});

Then('the player cannot create the room without choosing one', async function (this: GameWorld) {
  assert.equal(await this.driver.canCreateRoomWithoutAmbience(this.player), false);
});

When(
  /^(?:a player|the host) creates a room with the ambience "([^"]*)"$/,
  async function (this: GameWorld, name: string) {
    this.beginRoomCreation(this.player ?? 'Ana', { ambience: ambienceNamed(name) });
    this.player = await this.host();
  },
);

When(
  'the player creates a room with the ambience {string}',
  async function (this: GameWorld, name: string) {
    const ambience = ambienceNamed(name);
    if (this.dilemmaToPlayWithTheGroup) {
      await this.driver.createTheRoomOfTheDilemma(ambience);
      return;
    }
    this.beginRoomCreation(this.player, { ambience });
    await this.host();
  },
);

Then(
  /^the room is (nominal|anonymous) and (from 16|adults only), with compromising dilemmas (on|off)$/,
  async function (this: GameWorld, variant: string, age: string, compromising: string) {
    const settings = await this.driver.settingsSeenBy(await this.host());
    assert.equal(settings.variant, variant);
    assert.equal(settings.adultsOnly, age === 'adults only');
    assert.equal(settings.compromisingDilemmas, compromising === 'on');
  },
);

Then(
  /^it has 8 random rounds from every category with the contents (.+)$/,
  async function (this: GameWorld, contents: string) {
    const rounds = await this.driver.roundsSeenBy(await this.host());
    assert.deepEqual(
      rounds,
      contents.split(', ').map((content) => ({
        origin: 'random',
        categories: null,
        content: contentCalled(content),
      })),
    );
  },
);

Given(
  'a player who declared a birth year that makes them {int}',
  async function (this: GameWorld, age: number) {
    this.player = 'Ana';
    await declaredAge(this, this.player, age);
  },
);

Then(
  '{string} and {string} are turned off with the reason {string}',
  async function (this: GameWorld, first: string, second: string, reason: string) {
    const offered = await this.driver.ambiencesToCreateWith(this.player);
    for (const name of [first, second]) {
      const option = offered.find(({ ambience }) => ambience === ambienceNamed(name));
      assert.equal(option?.offBecause, reasonCalled(reason), `${name} is not off`);
    }
    const classic = offered.find(({ ambience }) => ambience === 'classic');
    assert.equal(classic?.offBecause, null, 'Classic is off too');
  },
);

// The ambience in the lobby and in the settings.

Given(
  /^a (?:host who (?:has just )?created a room|room) with the ambience "([^"]*)"$/,
  async function (this: GameWorld, name: string) {
    this.beginRoomCreation('Ana', { ambience: ambienceNamed(name) });
    await this.host();
  },
);

Given(
  /^(?:a room|a host in the lobby of a room) created with the ambience "([^"]*)"$/,
  async function (this: GameWorld, name: string) {
    this.beginRoomCreation('Ana', { ambience: ambienceNamed(name) });
    await this.host();
  },
);

Given(
  'the host has chosen the ambience {string} in the settings',
  async function (this: GameWorld, name: string) {
    await this.driver.chooseAmbience(await this.host(), ambienceNamed(name));
  },
);

When('the host turns on the anonymous reveal', async function (this: GameWorld) {
  await this.driver.markAnonymousOnTheOpenSettings(await this.host());
});

/** The configuration each ambience fills the settings in with, as the outline sets them up. */
const CONFIGURATION_OF: Readonly<
  Record<Ambience, { variant: string; adultsOnly: boolean; compromisingDilemmas: boolean }>
> = {
  classic: { variant: 'nominal', adultsOnly: false, compromisingDilemmas: false },
  'classic-no-filter': { variant: 'anonymous', adultsOnly: false, compromisingDilemmas: true },
  spicy: { variant: 'nominal', adultsOnly: true, compromisingDilemmas: false },
  'spicy-no-filter': { variant: 'anonymous', adultsOnly: true, compromisingDilemmas: true },
};

Then(
  'the settings stay open with the configuration of {string}',
  async function (this: GameWorld, name: string) {
    const ambience = ambienceNamed(name);
    const seen = await this.driver.openSettingsSeenBy(await this.host());
    assert.ok(seen, 'the settings closed');
    assert.deepEqual(seen, { ambience, ...CONFIGURATION_OF[ambience] });
  },
);

Then(
  'the settings show the room as {string} before saving',
  async function (this: GameWorld, name: string) {
    const seen = await this.driver.openSettingsSeenBy(await this.host());
    assert.equal(seen?.ambience, name === 'Custom' ? 'custom' : ambienceNamed(name));
  },
);

When('the host changes the time per dilemma', async function (this: GameWorld) {
  await this.driver.changeSettings(await this.host(), { timePerDilemmaSeconds: 90 });
});

Then(
  'everyone in the lobby sees that the room is {string}',
  async function (this: GameWorld, name: string) {
    const expected = SHOWN[name];
    assert.ok(expected, `The steps do not know the ambience "${name}"`);
    if (this.dilemmaToPlayWithTheGroup) {
      assert.equal(await this.driver.ambienceOfTheVisitorRoom(), expected);
      return;
    }
    for (const viewer of inTheLobby(this)) {
      assert.equal(await this.driver.ambienceSeenBy(viewer), expected, `as ${viewer} sees it`);
    }
  },
);

When(
  'the host sets round {int} to any content in the lobby',
  async function (this: GameWorld, round: number) {
    assert.ok(
      await setContent(this, round, contentCalled('any')),
      `round ${round} does not take any content`,
    );
  },
);

Given('the host set round {int} to any content', async function (this: GameWorld, round: number) {
  assert.ok(
    await setContent(this, round, contentCalled('any')),
    `round ${round} does not take any content`,
  );
});

Given('the host changed nothing', async function (this: GameWorld) {
  await this.host();
});

Then('round {int} is random with any content', async function (this: GameWorld, round: number) {
  const seen = await roundOf(this, round);
  assert.equal(seen.origin, 'random');
  assert.deepEqual(seen.origin === 'random' && seen.content, contentCalled('any'));
});

Then(
  /^round (\d+) is left with (any|adults-only|compromising) content$/,
  async function (this: GameWorld, round: string, content: string) {
    const seen = await roundOf(this, Number(round));
    assert.equal(seen.origin, 'random');
    assert.deepEqual(seen.origin === 'random' && seen.content, contentCalled(content));
  },
);

Then(
  'the room keeps every other setting of {string}',
  async function (this: GameWorld, name: string) {
    const ambience = ambienceNamed(name);
    const host = await this.host();
    const { variant, adultsOnly, compromisingDilemmas } = await this.driver.settingsSeenBy(host);
    assert.deepEqual({ variant, adultsOnly, compromisingDilemmas }, CONFIGURATION_OF[ambience]);
    const rounds = await this.driver.roundsSeenBy(host);
    const contents = CONTENTS_OF[ambience];
    rounds.forEach((round, index) => {
      if (index === 1) return;
      assert.deepEqual(round, { origin: 'random', categories: null, content: contents[index] });
    });
  },
);

Given(
  '{string} declared a birth year that makes him {int} and is in the lobby',
  async function (this: GameWorld, player: string, age: number) {
    await this.host();
    await declaredAge(this, player, age);
    await this.driver.joinRoom(player, player);
    this.inRoom.add(player);
  },
);

Then(
  'the host sees adults-only dilemmas, {string} and {string} turned off with the reason {string}',
  async function (this: GameWorld, first: string, second: string, reason: string) {
    const host = await this.host();
    const off = reasonCalled(reason);
    assert.equal((await this.driver.adultsOnlySwitchSeenBy(host)).offBecause, off);
    const offered = await this.driver.ambiencesInTheSettings(host);
    for (const name of [first, second]) {
      const option = offered.find(({ ambience }) => ambience === ambienceNamed(name));
      assert.equal(option?.offBecause, off, `${name} is not off`);
    }
  },
);

Then('the host can turn on adults-only dilemmas', async function (this: GameWorld) {
  const host = await this.host();
  assert.equal((await this.driver.adultsOnlySwitchSeenBy(host)).offBecause, null);
  await this.driver.changeSettings(host, { adultsOnly: true });
  assert.equal((await this.driver.settingsSeenBy(host)).adultsOnly, true);
});

Given(
  'a player who comes from the public page of {string}',
  async function (this: GameWorld, name: string) {
    this.dilemmaToPlayWithTheGroup = name;
    await this.driver.catalogDilemmaNamed(name);
    await this.driver.reviewArgumentsOf(name);
    await this.driver.generatePublicPages();
    await this.driver.playWithTheGroupFromThePublicPage(name);
  },
);

Then(
  'round {int} is {string} and rounds {int} to {int} follow {string}',
  async function (
    this: GameWorld,
    first: number,
    dilemma: string,
    from: number,
    to: number,
    name: string,
  ) {
    assert.equal(first, 1);
    assert.equal(await this.driver.firstRoundDilemmaOfTheVisitorRoom(), dilemma);
    const rounds = await this.driver.roundsOfTheVisitorRoom();
    const contents = CONTENTS_OF[ambienceNamed(name)];
    for (let round = from; round <= to; round += 1) {
      assert.deepEqual(rounds[round - 1], {
        origin: 'random',
        categories: null,
        content: contents[round - 1],
      });
    }
  },
);

Given(
  'an anonymous adults-only room with compromising dilemmas turned on',
  async function (this: GameWorld) {
    this.beginRoomCreation('Ana', { ambience: 'spicy-no-filter' });
    await this.host();
  },
);

When(
  'the host searches for the dilemma of round {int}',
  async function (this: GameWorld, round: number) {
    this.marked = await this.driver.searchWithMarks(await this.host(), round);
  },
);

Then(
  'the adults-only dilemmas are marked {string}',
  async function (this: GameWorld, mark: string) {
    // The mark of the screen, which the driver reads in the language of the app.
    assert.equal(mark, '+18');
    const marked = this.marked ?? [];
    const forAdults = marked.filter(({ dilemmaId }) => catalogEntryOf(dilemmaId).minimumAge === 18);
    assert.ok(forAdults.length > 0, 'the search shows no dilemma for adults');
    for (const dilemma of marked) {
      assert.equal(
        dilemma.markedAdultsOnly,
        catalogEntryOf(dilemma.dilemmaId).minimumAge === 18,
        `${dilemma.dilemmaId} is marked as it should not be`,
      );
    }
  },
);

Then(
  'the compromising dilemmas are marked {string}',
  async function (this: GameWorld, mark: string) {
    // The mark of the screen, which the driver reads in the language of the app.
    assert.equal(mark, 'Compromising');
    const marked = this.marked ?? [];
    assert.ok(
      marked.some(({ dilemmaId }) => catalogEntryOf(dilemmaId).compromising),
      'the search shows no compromising dilemma',
    );
    for (const dilemma of marked) {
      assert.equal(
        dilemma.markedCompromising,
        catalogEntryOf(dilemma.dilemmaId).compromising,
        `${dilemma.dilemmaId} is marked as it should not be`,
      );
    }
  },
);

Given(
  'has set the time per dilemma to {int} seconds',
  async function (this: GameWorld, seconds: number) {
    await this.driver.changeSettings(await this.host(), { timePerDilemmaSeconds: seconds });
  },
);

/** Test data: a dilemma suitable from 16 only in Spanish, the language the room plays in. */
const SPANISH_ONLY_DILEMMA = 'spanish-only-1';

Given(
  'has chosen a specific dilemma suitable from 16 for round {int}',
  async function (this: GameWorld, round: number) {
    const dilemmaId = SPANISH_ONLY_DILEMMA;
    assert.equal(catalogEntryOf(dilemmaId).minimumAge, 16);
    assert.ok(
      await this.driver.tryToSetRound(await this.host(), round, { origin: 'specific', dilemmaId }),
      `round ${round} does not take a specific dilemma`,
    );
  },
);

When(
  'the host chooses the ambience {string} in the settings',
  async function (this: GameWorld, name: string) {
    await this.driver.chooseAmbience(await this.host(), ambienceNamed(name));
  },
);

When(
  'the host chooses the ambience {string} in the settings and saves',
  async function (this: GameWorld, name: string) {
    await this.driver.saveAmbience(await this.host(), ambienceNamed(name));
  },
);

When('closes the settings without saving', async function (this: GameWorld) {
  await this.driver.closeTheOpenSettings(await this.host());
});

Then('the room has the configuration of {string}', async function (this: GameWorld, name: string) {
  assert.equal(await this.driver.ambienceSeenBy(await this.host()), ambienceNamed(name));
});

Then('round {int} keeps its dilemma', async function (this: GameWorld, round: number) {
  assert.deepEqual(await roundOf(this, round), {
    origin: 'specific',
    putBy: 'you',
    dilemmaId: SPANISH_ONLY_DILEMMA,
  });
});

Then(
  'the rounds without a dilemma follow {string}',
  async function (this: GameWorld, name: string) {
    const contents = CONTENTS_OF[ambienceNamed(name)];
    const rounds = await this.driver.roundsSeenBy(await this.host());
    assert.equal(rounds.length, contents.length);
    rounds.forEach((round, index) => {
      if (round.origin !== 'random' && round.dilemmaId) return;
      assert.deepEqual(round, { origin: 'random', categories: null, content: contents[index] });
    });
  },
);

Then('round {int} is random', async function (this: GameWorld, round: number) {
  assert.equal((await roundOf(this, round)).origin, 'random');
});

Then('the time per dilemma is {int} seconds', async function (this: GameWorld, seconds: number) {
  const settings = await this.driver.settingsSeenBy(await this.host());
  assert.equal(settings.timePerDilemmaSeconds, seconds);
});

Then(
  'the game context records the ambience {string}',
  async function (this: GameWorld, name: string) {
    assert.equal((await this.driver.settingsOfTheGame()).ambience, SHOWN[name]);
  },
);

// Compromising dilemmas.

Given('has made the room anonymous', async function (this: GameWorld) {
  await this.driver.changeSettings(await this.host(), { variant: 'anonymous' });
});

Then('compromising dilemmas are turned off', async function (this: GameWorld) {
  assert.equal((await this.driver.settingsSeenBy(await this.host())).compromisingDilemmas, false);
});

Given(
  /^a host in the lobby of (a nominal|an anonymous|an adults-only) room$/,
  async function (this: GameWorld, kind: string) {
    const host = await this.host();
    if (kind === 'an anonymous') await this.driver.changeSettings(host, { variant: 'anonymous' });
    if (kind === 'an adults-only') await this.driver.changeSettings(host, { adultsOnly: true });
  },
);

Given('a host in the lobby of a room not marked as adults only', async function (this: GameWorld) {
  assert.equal((await this.driver.settingsSeenBy(await this.host())).adultsOnly, false);
});

Given(
  /^(?:an anonymous room with compromising dilemmas turned on|a host in the lobby of an anonymous room with compromising dilemmas turned on)$/,
  async function (this: GameWorld) {
    const host = await this.host();
    await this.driver.changeSettings(host, { variant: 'anonymous' });
    await this.driver.changeSettings(host, { compromisingDilemmas: true });
  },
);

When(
  /^(?:the host|"([^"]*)") turns on compromising dilemmas$/,
  async function (this: GameWorld, player: string | undefined) {
    const host = await this.host();
    if (player) assert.equal(player, host);
    await this.driver.changeSettings(host, { compromisingDilemmas: true });
  },
);

Then('the game can include compromising dilemmas', async function (this: GameWorld) {
  assert.equal((await this.driver.settingsSeenBy(await this.host())).compromisingDilemmas, true);
});

Then(
  'everyone in the lobby sees that the room includes compromising dilemmas',
  async function (this: GameWorld) {
    for (const viewer of inTheLobby(this)) {
      const settings = await this.driver.settingsSeenBy(viewer);
      assert.equal(settings.compromisingDilemmas, true, `as ${viewer} sees it`);
    }
  },
);

Then(
  'the host sees compromising dilemmas turned off with the reason {string}',
  async function (this: GameWorld, reason: string) {
    const seen = await this.driver.compromisingSwitchSeenBy(await this.host());
    assert.equal(seen.offBecause, reasonCalled(reason));
  },
);

Then('the host cannot turn them on', async function (this: GameWorld) {
  const host = await this.host();
  assert.equal((await this.driver.compromisingSwitchSeenBy(host)).on, false);
  assert.equal((await this.driver.settingsSeenBy(host)).compromisingDilemmas, false);
});

When('the host makes the room nominal', async function (this: GameWorld) {
  await this.driver.changeSettings(await this.host(), { variant: 'nominal' });
});

Then('they stay off if the host makes the room anonymous again', async function (this: GameWorld) {
  const host = await this.host();
  await this.driver.changeSettings(host, { variant: 'anonymous' });
  assert.equal((await this.driver.settingsSeenBy(host)).compromisingDilemmas, false);
});

Given('a room with compromising dilemmas turned off', async function (this: GameWorld) {
  assert.equal((await this.driver.settingsSeenBy(await this.host())).compromisingDilemmas, false);
});

When(
  'a game of {int} random rounds is put together',
  async function (this: GameWorld, count: number) {
    const host = await this.host();
    await this.driver.setRounds(
      host,
      Array.from({ length: count }, () => ({ origin: 'random', categories: null })),
    );
    await this.driver.startGame(host);
  },
);

Then('none of its dilemmas is compromising', async function (this: GameWorld) {
  const dilemmas = await this.driver.dilemmasOfTheGame();
  assert.ok(dilemmas.length > 0, 'the game has no dilemmas');
  for (const dilemmaId of dilemmas) {
    assert.equal(catalogEntryOf(dilemmaId).compromising, false, `${dilemmaId} is compromising`);
  }
});

Then('no compromising dilemma is shown', async function (this: GameWorld) {
  const shown = await this.driver.searchWithMarks(await this.host(), 1);
  assert.ok(shown.length > 0, 'the search shows nothing');
  assert.ok(shown.every(({ dilemmaId }) => !catalogEntryOf(dilemmaId).compromising));
});

// The content of the random rounds.

When(
  /^the host sets round (\d+) to (adults-only|compromising|adults-only and compromising|from 16 and not compromising) content$/,
  async function (this: GameWorld, round: string, content: string) {
    assert.ok(
      await setContent(this, Number(round), contentCalled(content)),
      `round ${round} does not take ${content} content`,
    );
  },
);

/** The dilemma of the round is of the age and compromising or not as its content asks. */
Then(
  /^round (\d+) plays (?:an adults-only dilemma|a compromising dilemma|a dilemma that is both adults-only and compromising|a dilemma suitable from 16 that is not compromising)$/,
  async function (this: GameWorld, round: string) {
    const seen = await roundOf(this, Number(round));
    const entry = await dilemmaOfRound(this, Number(round));
    assert.ok(seen.origin === 'random', 'the round is not random');
    const { age, compromising } = seen.content;
    assert.ok(age !== 'any' || compromising !== 'any', 'the round asks for nothing');
    if (age !== 'any') assert.equal(entry.minimumAge, age === 'adults-only' ? 18 : 16);
    if (compromising !== 'any') assert.equal(entry.compromising === true, compromising === 'yes');
  },
);

Then(
  /^the host (can|cannot) set (the age of the dilemma|whether the dilemma) of a random round(?: is compromising)?$/,
  async function (this: GameWorld, can: string, part: string) {
    const choices = await this.driver.contentChoicesFor(await this.host(), 1);
    const axis = part === 'the age of the dilemma' ? 'age' : 'compromising';
    assert.equal(choices[axis], can === 'can', `the host ${can} set the ${axis} of round 1`);
  },
);

Given(
  /^(?:an adults-only anonymous room|a host in the lobby of an anonymous adults-only room) with compromising dilemmas turned on$/,
  async function (this: GameWorld) {
    const host = await this.host();
    await this.driver.changeSettings(host, { variant: 'anonymous', adultsOnly: true });
    await this.driver.changeSettings(host, { compromisingDilemmas: true });
  },
);

Given(
  /^round (\d+) is random with (adults-only|compromising|adults-only and compromising) content$/,
  async function (this: GameWorld, round: string, content: string) {
    assert.ok(await setContent(this, Number(round), contentCalled(content)));
  },
);

When('the host turns off compromising dilemmas', async function (this: GameWorld) {
  await this.driver.changeSettings(await this.host(), { compromisingDilemmas: false });
});

// The content of the rounds when the game is put together.

Given(
  /^an (adults-only|anonymous) room (?:with compromising dilemmas turned on )?whose round (\d+) is random(?: from "([^"]*)")? with (adults-only|compromising|not compromising) content$/,
  async function (
    this: GameWorld,
    kind: string,
    round: string,
    category: string | undefined,
    content: string,
  ) {
    const host = await this.host();
    if (kind === 'adults-only') await this.driver.changeSettings(host, { adultsOnly: true });
    else {
      await this.driver.changeSettings(host, { variant: 'anonymous' });
      await this.driver.changeSettings(host, { compromisingDilemmas: true });
    }
    assert.ok(
      await this.driver.tryToSetRound(host, Number(round), {
        origin: 'random',
        categories: category ? [category as never] : null,
        content: contentCalled(content),
      }),
    );
  },
);

Given(
  'there are no adults-only dilemmas of {string} left to play',
  function (this: GameWorld, category: string) {
    // Test data: the catalog has no dilemma of that category for adults.
    assert.equal(category, 'honesty');
  },
);

Given(
  'there are no dilemmas of {string} that are not compromising',
  function (this: GameWorld, category: string) {
    // Test data: every dilemma of that category in the catalog is compromising.
    assert.equal(category, 'love-and-relationships');
  },
);

Then(
  /^the dilemma of round (\d+) is (adults only|compromising|not compromising)$/,
  async function (this: GameWorld, round: string, content: string) {
    const entry = await dilemmaOfRound(this, Number(round));
    if (content === 'adults only') assert.equal(entry.minimumAge, 18);
    else assert.equal(entry.compromising === true, content === 'compromising');
  },
);

Then(
  'the dilemma of round {int} is a {string} dilemma of any content',
  async function (this: GameWorld, round: number, category: string) {
    const entry = await dilemmaOfRound(this, round);
    assert.equal(entry.category, category);
  },
);

Then(
  'no five consecutive rounds have more than one game theory dilemma',
  async function (this: GameWorld) {
    const kinds = (await this.driver.dilemmasOfTheGame()).map(
      (dilemmaId) => catalogEntryOf(dilemmaId).type === 'game-theory',
    );
    for (let start = 0; start + 5 <= kinds.length; start += 1) {
      assert.ok(kinds.slice(start, start + 5).filter(Boolean).length <= 1);
    }
  },
);

// Joining a room with an ambience, and the warning of compromising dilemmas.

Then(
  'the player sees that the room is {string}, anonymous, with adults-only dilemmas and with compromising dilemmas before entering',
  async function (this: GameWorld, name: string) {
    const preview = await this.driver.roomPreviewSeenBy(this.player);
    assert.ok(preview, 'the player sees no room');
    assert.equal(preview.ambience, ambienceNamed(name));
    assert.equal(preview.variant, 'anonymous');
    assert.equal(preview.adultsOnly, true);
    assert.equal(preview.compromisingDilemmas, true);
  },
);

Then(
  '{string} is warned that the game includes compromising dilemmas before playing',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.warnedAboutCompromisingDilemmas(player), true);
  },
);

Then('{string} can stay in the room or leave it', async function (this: GameWorld, player: string) {
  // The warning offers both: staying is the room going on with them in it.
  assert.ok((await this.driver.playersSeenBy(player)).some(({ nickname }) => nickname === player));
});

Given(
  'an anonymous room with {string} as host and {string} and {string} in the lobby',
  async function (this: GameWorld, host: string, first: string, second: string) {
    await this.hostIs(host);
    await this.driver.changeSettings(host, { variant: 'anonymous' });
    await this.isInTheRoom(first);
    await this.isInTheRoom(second);
  },
);

Then(
  '{string} and {string} are warned that the game includes compromising dilemmas',
  async function (this: GameWorld, first: string, second: string) {
    for (const player of [first, second]) {
      assert.equal(await this.driver.warnedAboutCompromisingDilemmas(player), true, player);
    }
  },
);

Then('{string} is not warned', async function (this: GameWorld, player: string) {
  assert.equal(await this.driver.warnedAboutCompromisingDilemmas(player), false);
});

Given(
  '{string} sees the warning about compromising dilemmas',
  async function (this: GameWorld, player: string) {
    const host = await this.host();
    await this.driver.changeSettings(host, { variant: 'anonymous' });
    await this.driver.changeSettings(host, { compromisingDilemmas: true });
    await this.isInTheRoom(player);
    assert.equal(await this.driver.warnedAboutCompromisingDilemmas(player), true);
  },
);

When('{string} leaves the room from the warning', async function (this: GameWorld, player: string) {
  await this.driver.leaveFromTheWarning(player);
  this.inRoom.delete(player);
});

Then('nobody in the lobby sees {string}', async function (this: GameWorld, player: string) {
  for (const viewer of inTheLobby(this)) {
    const seen = (await this.driver.playersSeenBy(viewer)).map(({ nickname }) => nickname);
    assert.ok(!seen.includes(player), `${viewer} still sees ${player}`);
  }
});

When(
  '{string} tries to choose a compromising catalog dilemma for round {int}',
  async function (this: GameWorld, player: string, round: number) {
    await this.isInTheRoom(player);
    this.dilemmaId = 'compromising-1';
    this.accepted = await this.driver.chooseRoundDilemma(player, round, this.dilemmaId);
  },
);

Then('{string} is told why', async function (this: GameWorld, player: string) {
  // The search of the lobby only shows dilemmas that suit the room, and says so.
  assert.equal(this.accepted, false);
  assert.equal(await this.driver.onlySuitableDilemmasExplainedTo(player), true);
});

// The badges of the minimum of players and of the anonymous room

/** The fewest players a badge such as «2+ players» says. */
function minimumOn(badge: string): number {
  const minimum = /^(\d+)\+ players$/.exec(badge)?.[1];
  if (!minimum) throw new Error(`The steps do not know the badge "${badge}"`);
  return Number(minimum);
}

Then(
  'the ambience {string} shows the badge {string}',
  async function (this: GameWorld, name: string, badge: string) {
    const offered = await this.driver.ambiencesToCreateWith(this.player);
    const option = offered.find(({ ambience }) => ambience === ambienceNamed(name));
    assert.ok(option, `${name} is not offered`);
    assert.equal(option.minimumPlayers, minimumOn(badge));
  },
);

/** Whether those ambiences, among the ones to create a room with, carry a mark. */
async function markedAs(
  world: GameWorld,
  names: readonly string[],
  mark: 'markedAnonymous' | 'markedAdultsOnly',
  marked: boolean,
): Promise<void> {
  const offered = await world.driver.ambiencesToCreateWith(world.player);
  for (const name of names) {
    const option = offered.find(({ ambience }) => ambience === ambienceNamed(name));
    assert.ok(option, `${name} is not offered`);
    assert.equal(option[mark], marked, `${name} is ${marked ? 'not ' : ''}${mark}`);
  }
}

Then(
  '{string} and {string} are marked as anonymous',
  async function (this: GameWorld, first: string, second: string) {
    await markedAs(this, [first, second], 'markedAnonymous', true);
  },
);

Then(
  '{string} and {string} are not',
  async function (this: GameWorld, first: string, second: string) {
    await markedAs(this, [first, second], 'markedAnonymous', false);
  },
);

Then(
  '{string} and {string} show the badge {string}',
  async function (this: GameWorld, first: string, second: string, badge: string) {
    assert.equal(badge, '+18');
    await markedAs(this, [first, second], 'markedAdultsOnly', true);
  },
);

Then(
  '{string} and {string} do not',
  async function (this: GameWorld, first: string, second: string) {
    await markedAs(this, [first, second], 'markedAdultsOnly', false);
  },
);

Then(
  '{string} says it has what {string} has, plus adult topics',
  async function (this: GameWorld, spicy: string, classic: string) {
    assert.deepEqual([spicy, classic].map(ambienceNamed), ['spicy', 'classic']);
    assert.ok(await this.driver.ambiencesSayWhatTheyAdd(this.player));
  },
);

Then(
  'the switch {string} says it is anonymous and has compromising questions',
  async function (this: GameWorld, name: string) {
    assert.equal(name, 'No filter');
    assert.ok(await this.driver.ambiencesSayWhatTheyAdd(this.player));
  },
);

Given('a host in the settings of the room', async function (this: GameWorld) {
  await this.host();
});

Then(
  /^the variant "(nominal|anonymous)" shows "([^"]*)"$/,
  async function (this: GameWorld, variant: 'nominal' | 'anonymous', badge: string) {
    const minimums = await this.driver.minimumPlayersOfTheVariantsSeenBy(await this.host());
    assert.equal(minimums[variant], minimumOn(badge));
  },
);

When('the host makes the room anonymous in the settings', async function (this: GameWorld) {
  await this.driver.makeAnonymousInTheSettings(await this.host());
});

Then(
  'the ambience card of the settings shows {string}, {string} and {string}',
  async function (this: GameWorld, name: string, badge: string, anonymous: string) {
    assert.equal(anonymous, 'Anonymous');
    const card = await this.driver.ambienceCardSeenBy(await this.host());
    assert.deepEqual(card, {
      ambience: SHOWN[name],
      minimumPlayers: minimumOn(badge),
      markedAnonymous: true,
    });
  },
);

Given(
  /^a lobby of a (nominal|anonymous) room$/,
  async function (this: GameWorld, variant: 'nominal' | 'anonymous') {
    this.variant = variant;
    await this.isInTheRoom('Luis');
  },
);

Then(
  'everyone in the lobby sees the badge {string} next to the ambience',
  async function (this: GameWorld, badge: string) {
    for (const viewer of this.inRoom) {
      assert.equal(await this.driver.minimumPlayersSeenBy(viewer), minimumOn(badge), viewer);
    }
  },
);

Then(
  'the player sees the badge {string} next to the ambience before entering',
  async function (this: GameWorld, badge: string) {
    const preview = await this.driver.roomPreviewSeenBy(this.player);
    assert.ok(preview, `${this.player} sees no room`);
    assert.equal(preview.minimumPlayers, minimumOn(badge));
  },
);

Given(
  /^an? (nominal|anonymous) room$/,
  async function (this: GameWorld, variant: 'nominal' | 'anonymous') {
    this.variant = variant;
    await this.host();
  },
);

Then('the ambience {string} is chosen', async function (this: GameWorld, name: string) {
  assert.equal(await this.driver.ambienceChosenToPlayTheDilemma(), ambienceNamed(name));
});

When(
  'the visitor chooses the ambience {string} and creates the room',
  async function (this: GameWorld, name: string) {
    await this.driver.createTheRoomOfTheDilemma(ambienceNamed(name));
  },
);
