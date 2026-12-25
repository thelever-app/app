import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { RankedView, RevealView } from '../support/driver.ts';
import { OPTION_TEXTS } from '../support/test-catalog.ts';
import type { GameWorld } from '../support/world.ts';
import { everyTitle } from './end-of-the-game.steps.ts';
import { firstDilemmaIsPrivateOf } from './my-dilemmas.steps.ts';

const POSITIONS: Record<string, number> = { first: 1, second: 2, third: 3 };

/** The room of the scenario: its host and players, and how many dilemmas it plays. */
async function roomWith(
  world: GameWorld,
  players: readonly string[],
  dilemmas: number,
): Promise<void> {
  const [host, ...guests] = players as [string, ...string[]];
  await world.hostIs(host);
  for (const guest of guests) await world.isInTheRoom(guest);
  world.dilemmaCount = dilemmas;
  world.requestGame();
}

/** The dilemma the scenario talks about: the first one, unless a step said which. */
function positionOf(world: GameWorld, ordinal: string): number {
  const position = POSITIONS[ordinal];
  assert.ok(position, `the scenario says the "${ordinal}" dilemma`);
  return position === 1 ? (world.position ?? 1) : position;
}

async function revealSeenBy(world: GameWorld, viewer: string): Promise<RevealView> {
  const reveal = await world.driver.revealSeenBy(viewer);
  assert.ok(reveal, `${viewer} sees no reveal`);
  return reveal;
}

// The room

Given(
  'a room with players {string}, {string} and {string} and {int} dilemmas',
  async function (this: GameWorld, first: string, second: string, third: string, count: number) {
    await roomWith(this, [first, second, third], count);
  },
);

Given(
  'a room with players {string}, {string}, {string}, {string} and {string}',
  async function (
    this: GameWorld,
    first: string,
    second: string,
    third: string,
    fourth: string,
    fifth: string,
  ) {
    await roomWith(this, [first, second, third, fourth, fifth], 3);
  },
);

Given(
  'a nominal room with players {string}, {string} and {string} and {int} dilemmas',
  async function (this: GameWorld, first: string, second: string, third: string, count: number) {
    await roomWith(this, [first, second, third], count);
    assert.equal((await this.driver.settingsSeenBy(first)).variant, 'nominal');
    this.variant = 'nominal';
  },
);

Given(
  'an anonymous room with players {string}, {string} and {string} and {int} dilemmas',
  async function (this: GameWorld, first: string, second: string, third: string, count: number) {
    await roomWith(this, [first, second, third], count);
    await this.driver.changeSettings(first, { variant: 'anonymous' });
    this.variant = 'anonymous';
  },
);

// Moving through the rounds

Given('the reveal is on the {word} dilemma', async function (this: GameWorld, ordinal: string) {
  if (ordinal === 'last') {
    // The game plays toward its titles: with nothing else said, a game where each one has a winner.
    if (this.plans.size === 0) {
      if (this.variant === 'nominal') everyTitle(this, [...this.inRoom][0]!);
      else everyAnonymousTitle(this);
    }
    await this.game();
    await this.toRevealOf((await this.driver.dilemmasOfTheGame()).length);
    return;
  }
  await this.toRevealOf(positionOf(this, ordinal));
});

// Moving on with the group

When('every player is ready to move on', async function (this: GameWorld) {
  await this.everyoneMovesOn();
});

When('{string} is ready to move on', async function (this: GameWorld, player: string) {
  await this.driver.getReadyToMoveOn(player);
});

When(
  '{string} and {string} are ready to move on',
  async function (this: GameWorld, first: string, second: string) {
    for (const player of [first, second]) await this.driver.getReadyToMoveOn(player);
  },
);

When(
  '{string} and {string} are ready to move on at the same time',
  async function (this: GameWorld, first: string, second: string) {
    await this.driver.getReadyToMoveOnTogether([first, second]);
  },
);

When('{string} moves everyone on', async function (this: GameWorld, player: string) {
  await this.driver.moveEveryoneOn(player);
});

When(
  '{string} double taps the button to move on',
  async function (this: GameWorld, player: string) {
    await this.driver.doubleTapTheWayOn(player);
  },
);

When(
  '{string} lets go too soon of the button to move everyone on',
  async function (this: GameWorld, player: string) {
    await this.driver.letGoTooSoonOfMovingEveryoneOn(player);
  },
);

When(
  '{string} holds down Enter on the button to move everyone on',
  async function (this: GameWorld, player: string) {
    await this.driver.moveEveryoneOnWithTheKeyboard(player);
  },
);

Then('all players still see the reveal of the first dilemma', async function (this: GameWorld) {
  for (const player of this.present()) {
    assert.equal(await this.driver.dilemmaShownTo(player), 1);
    assert.ok(await this.driver.revealSeenBy(player), `${player} is not on the reveal`);
  }
});

Then(
  'all players see that {int} of {int} players are ready to move on',
  async function (this: GameWorld, ready: number, of: number) {
    for (const player of this.present()) {
      assert.deepEqual(await this.driver.readyToMoveOnSeenBy(player), { ready, of });
    }
  },
);

Then(
  '{string} and {string} get the second dilemma',
  async function (this: GameWorld, first: string, second: string) {
    for (const player of [first, second]) {
      assert.equal(await this.driver.dilemmaShownTo(player), 2);
      assert.equal(await this.driver.revealSeenBy(player), undefined, `${player} is in a reveal`);
    }
  },
);

Then('no player sees in the player strip that someone moved on', async function (this: GameWorld) {
  for (const player of this.present()) {
    assert.equal(await this.driver.movedOnSeenBy(player), null);
  }
});

Then('all players get the second dilemma', async function (this: GameWorld) {
  for (const player of this.present()) {
    assert.equal(await this.driver.dilemmaShownTo(player), 2);
    assert.equal(
      await this.driver.revealSeenBy(player),
      undefined,
      `${player} is still in a reveal`,
    );
  }
});

Then(
  '{string} and {string} see in the player strip that {string} moved on',
  async function (this: GameWorld, firstViewer: string, secondViewer: string, player: string) {
    for (const viewer of [firstViewer, secondViewer]) {
      assert.equal(await this.driver.movedOnSeenBy(viewer), player);
    }
  },
);

Then(
  'the notice in the player strip of {string} covers nothing of the dilemma',
  async function (this: GameWorld, viewer: string) {
    assert.ok(await this.driver.moveOnNoticeCoversNothing(viewer), 'the notice covers the dilemma');
    this.viewers = [viewer];
  },
);

Then('it disappears by itself', async function (this: GameWorld) {
  const [viewer] = this.viewers;
  assert.ok(viewer, 'no step said whose notice');
  assert.ok(await this.driver.moveOnNoticeDisappears(viewer), 'the notice stays');
});

Then('no player can go back to the first dilemma', async function (this: GameWorld) {
  for (const player of this.present()) {
    assert.equal(await this.driver.canGoBack(player), false, `${player} can go back`);
    assert.equal((await revealSeenBy(this, player)).position, 2);
  }
});

Given(
  '{string} disconnects during the reveal of the first dilemma',
  async function (this: GameWorld, player: string) {
    await this.toRevealOf(1);
    await this.driver.disconnect(player);
    this.away.add(player);
  },
);

When('{string} reconnects', async function (this: GameWorld, player: string) {
  await this.driver.reconnect(player);
  this.away.delete(player);
});

// What the reveal of a dilemma shows

Given(
  '{string} was chosen for the gap of the first dilemma',
  async function (this: GameWorld, person: string) {
    this.beforeTheGame();
    const host = await this.host();
    // One for each player, so each one is about someone else.
    const found = (await this.driver.searchDilemmas(host, 'about {gap}')).slice(
      0,
      this.inRoom.size,
    );
    await this.driver.setRounds(
      host,
      found.map((dilemmaId) => ({ origin: 'specific', dilemmaId })),
    );
    await this.game();
    const about = [...(await this.driver.peopleInTheGap())].find(([, chosen]) => chosen === person);
    assert.ok(about, `no dilemma of the game is about ${person}`);
    this.position = about[0];
  },
);

Given(
  '{string} predicted the votes of {string} and {string} and only the one of {string} was right',
  function (this: GameWorld, person: string, first: string, second: string, right: string) {
    const position = positionOf(this, 'first');
    const wrong = right === first ? second : first;
    this.plan(position, right, { vote: PULL });
    this.plan(position, wrong, { vote: NOTHING });
    this.plan(position, person, {
      predictions: [
        { player: right, vote: PULL },
        { player: wrong, vote: PULL },
      ],
    });
  },
);

Then(
  'all players see {string} as the person in the gap, without a vote',
  async function (this: GameWorld, person: string) {
    for (const viewer of this.present()) {
      const { personInTheGap, votes } = await revealSeenBy(this, viewer);
      assert.equal(personInTheGap, person);
      assert.ok(
        !votes.some(({ player }) => player === person),
        `${viewer} sees a vote of ${person}`,
      );
    }
  },
);

Then(
  'all players see that {string} guessed {int} of {int} votes',
  async function (this: GameWorld, person: string, right: number, of: number) {
    for (const viewer of this.present()) {
      const reveal = await revealSeenBy(this, viewer);
      assert.equal(reveal.personInTheGap, person);
      assert.deepEqual(reveal.personInTheGapHits, { right, of });
    }
  },
);

Given(
  'the other {int} players voted it, {int} for the first option and {int} for the second',
  async function (this: GameWorld, voters: number, pulling: number, waiting: number) {
    const position = positionOf(this, 'first');
    const person = (await this.driver.peopleInTheGap()).get(position);
    const others = [...this.inRoom].filter((player) => player !== person);
    assert.equal(others.length, voters);
    assert.equal(pulling + waiting, voters);
    others.forEach((player, index) => {
      this.plan(position, player, { vote: index < pulling ? PULL : NOTHING });
    });
  },
);

Then(
  'all players see that the dilemma was about {string}',
  async function (this: GameWorld, person: string) {
    for (const viewer of this.present()) {
      assert.equal((await revealSeenBy(this, viewer)).personInTheGap, person);
    }
  },
);

Given('the first dilemma comes from the catalog', function (this: GameWorld) {
  // Every dilemma the driver picks for the game comes from the catalog.
});

// Who chose a dilemma for its round is not who created it: only a private dilemma has a creator
// the reveal can show, and only its creator knows it is theirs.
Given(
  'the first dilemma is a private dilemma of {string}',
  async function (this: GameWorld, creator: string) {
    await firstDilemmaIsPrivateOf(this, creator);
  },
);

Then(
  '{string} and {string} see that it is a private dilemma of {string}',
  async function (this: GameWorld, first: string, second: string, creator: string) {
    for (const viewer of [first, second]) {
      const reveal = await revealSeenBy(this, viewer);
      assert.equal(reveal.privateDilemma, true, `${viewer} does not see it is private`);
      assert.equal(reveal.chosenBy, creator, viewer);
      assert.equal(reveal.yourPrivateDilemma, false, viewer);
    }
  },
);

Then(
  '{string} sees that it is her private dilemma',
  async function (this: GameWorld, creator: string) {
    const reveal = await revealSeenBy(this, creator);
    assert.equal(reveal.privateDilemma, true);
    assert.equal(reveal.yourPrivateDilemma, true);
  },
);

Then('no player sees who created it', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    const reveal = await revealSeenBy(this, viewer);
    if (reveal.privateDilemma) {
      assert.equal(reveal.chosenBy, null, `${viewer} sees who created it`);
      assert.equal(reveal.yourPrivateDilemma, viewer === this.player, viewer);
    } else {
      assert.equal(reveal.yourPrivateDilemma, false, `${viewer} sees it as theirs`);
    }
  }
});

Then('all players see how many chose each option', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    const { distribution, didNotVoteCount } = await revealSeenBy(this, viewer);
    assert.ok(distribution, `${viewer} sees no distribution`);
    const total = distribution.reduce((sum, { count }) => sum + count, 0);
    assert.equal(total + didNotVoteCount, this.inRoom.size);
  }
});

Then('all players see what each player voted', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    const { votes } = await revealSeenBy(this, viewer);
    assert.deepEqual(votes.map(({ player }) => player).sort(), [...this.inRoom].sort());
  }
});

Then(
  'each player sees which of their own predictions were right',
  async function (this: GameWorld) {
    for (const viewer of this.present()) {
      const seen = await this.driver.ownPredictionsSeenBy(viewer);
      const { votePredictions, votes } = await revealSeenBy(this, viewer);
      const voted = new Set(votes.flatMap(({ player, vote }) => (vote === null ? [] : player)));
      const own = votePredictions
        .filter(({ player, about }) => player === viewer && voted.has(about))
        .map(({ about, right }) => ({ about, right }));
      assert.ok(seen.length > 0, `${viewer} sees none of their predictions`);
      assert.deepEqual(
        seen.toSorted((a, b) => a.about.localeCompare(b.about)),
        own.toSorted((a, b) => a.about.localeCompare(b.about)),
        `${viewer} does not see how their own predictions went`,
      );
    }
  },
);

Then('no player sees the points of anyone so far', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.equal((await revealSeenBy(this, viewer)).showsPoints, false);
  }
});

Given(
  '{string} did not vote the {word} dilemma',
  function (this: GameWorld, player: string, ordinal: string) {
    this.plan(positionOf(this, ordinal), player, null);
  },
);

Then(
  '{string} appears as {string}',
  async function (this: GameWorld, player: string, recorded: string) {
    assert.equal(recorded, 'did not vote');
    for (const viewer of this.present()) {
      const { votes } = await revealSeenBy(this, viewer);
      assert.deepEqual(
        votes.find((vote) => vote.player === player),
        { player, vote: null },
      );
    }
    this.player = player;
  },
);

Then('her vote is not counted in the distribution', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    const { distribution, votes } = await revealSeenBy(this, viewer);
    const voted = votes.filter(({ vote }) => vote !== null).length;
    assert.equal(
      distribution?.reduce((sum, { count }) => sum + count, 0),
      voted,
    );
  }
});

Given(
  '{string} chose the dilemma of the first round in the lobby',
  async function (this: GameWorld, player: string) {
    this.beforeTheGame();
    const host = await this.host();
    assert.ok(await this.driver.tryToSetRound(host, 1, { origin: 'specific' }));
    await this.isInTheRoom(player);
    const dilemmaId = await this.unusedDilemma();
    assert.ok(await this.driver.chooseRoundDilemma(player, 1, dilemmaId), `${player} cannot`);
    await this.game();
    this.position = await this.driver.positionChosenBy(player);
  },
);

Then('all players see that {string} chose it', async function (this: GameWorld, player: string) {
  for (const viewer of this.present()) {
    assert.equal((await revealSeenBy(this, viewer)).chosenBy, player);
  }
});

Then('no player sees who chose it', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.equal((await revealSeenBy(this, viewer)).chosenBy, null);
  }
});

// An anonymous room

Then('no player receives what any other player voted', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.deepEqual((await revealSeenBy(this, viewer)).votes, []);
  }
  assert.equal(await this.driver.whoAnsweredIsSent(), false);
});

Then(
  'all players see that {int} player did not vote',
  async function (this: GameWorld, count: number) {
    for (const viewer of this.present()) {
      assert.equal((await revealSeenBy(this, viewer)).didNotVoteCount, count);
    }
  },
);

Then('nobody sees who it was', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.deepEqual((await revealSeenBy(this, viewer)).votes, []);
  }
  assert.equal(await this.driver.whoAnsweredIsSent(), false);
});

Given(
  'only {string} and {string} voted the first dilemma',
  function (this: GameWorld, first: string, second: string) {
    for (const player of this.inRoom) {
      if (player !== first && player !== second) this.plan(1, player, null);
    }
  },
);

Then('nobody sees how many chose each option', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.equal((await revealSeenBy(this, viewer)).distribution, null);
  }
});

Then('all players see that there were too few votes to show it', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.equal((await revealSeenBy(this, viewer)).tooFewVotes, true);
  }
});

// The points and the ranking of an anonymous room

/** Test data: the rounds a room of these scenarios plays, enough for a ranking and quick to play. */
const ROUNDS = 3;

/** Test data: the names of an anonymous room of ten, its host first. */
const TEN = ['Ana', 'Luis', 'Marta', 'Sara', 'Nico', 'Pablo', 'Lucía', 'Inés', 'Diego', 'Nora'];

const [PULL, NOTHING] = OPTION_TEXTS;

/** The distribution prediction of the two usual options with that share for the first one. */
function predicting(share: number) {
  return [
    { option: PULL, share },
    { option: NOTHING, share: 100 - share },
  ];
}

/**
 * Every player votes the first option of every round, so the group goes all one way, and predicts
 * that share for it: 100 reads the group right, 50 the even split, unless the step says.
 */
function readEveryRound(world: GameWorld, shares: Readonly<Record<string, number>>): void {
  for (let position = 1; position <= (world.dilemmaCount ?? ROUNDS); position += 1) {
    for (const player of world.inRoom) {
      world.plan(position, player, { vote: PULL, distribution: predicting(shares[player] ?? 50) });
    }
  }
}

/**
 * The game is on the ranking of who reads the group best: every round is played as planned, and
 * everyone moves on through the titles and the screens of the group.
 */
async function toTheRanking(world: GameWorld): Promise<void> {
  await world.toTheResults();
  const viewer = world.present()[0]!;
  for (let moves = 0; (await resultsScreenOf(world, viewer)).kind !== 'ranking'; moves += 1) {
    assert.ok(moves < 10, 'the ranking never comes');
    await world.everyoneMovesOn();
  }
}

/** Test data: the seconds each one takes to answer in a game where the third player is El Rayo. */
const SECONDS = [2, 3, 1];

/**
 * Every round of an anonymous room as the scenario says: the votes of each one, the first option
 * unless it says; the share each one predicts for the first option, 50 unless it says; and the
 * seconds each one takes to answer. Who skips a round does not answer it.
 */
function playAnonymous(
  world: GameWorld,
  rounds: readonly {
    readonly votes?: Readonly<Record<string, string>>;
    readonly shares?: Readonly<Record<string, number>>;
    readonly skip?: readonly string[];
  }[],
  seconds: Readonly<Record<string, number>> = {},
): void {
  rounds.forEach(({ votes = {}, shares = {}, skip = [] }, index) => {
    for (const player of world.inRoom) {
      world.plan(
        index + 1,
        player,
        skip.includes(player)
          ? null
          : {
              vote: votes[player] ?? PULL,
              distribution: predicting(shares[player] ?? 50),
              ...(seconds[player] !== undefined && { afterSeconds: seconds[player] }),
            },
      );
    }
  });
}

/**
 * A game of an anonymous room where every title and both screens of the group have something to
 * show: the first dilemma is voted 2 to 1 and the others 3 to 0; `reader` predicts best in every
 * one, so they are Ojo de halcón and El Mentalista; and `fast` always answers first, so they are El
 * Rayo.
 */
export function everyAnonymousTitle(world: GameWorld, reader?: string, fast?: string): void {
  const [first, second, third] = [...world.inRoom] as [string, string, string];
  const hawk = reader ?? second;
  const lightning = fast ?? third;
  const others = [first, second, third].filter((player) => player !== lightning);
  const rounds = world.dilemmaCount ?? ROUNDS;
  // 65 % is the closest the screen gets to 2 of 3.
  playAnonymous(
    world,
    Array.from({ length: rounds }, (_, index) =>
      index === 0
        ? { votes: { [third]: NOTHING }, shares: { [hawk]: 65 } }
        : { shares: { [hawk]: 100 } },
    ),
    { [lightning]: SECONDS[2]!, [others[0]!]: SECONDS[0]!, [others[1]!]: SECONDS[1]! },
  );
}

/** The screen of the results `viewer` is on. */
async function resultsScreenOf(world: GameWorld, viewer: string) {
  const seen = await world.driver.resultsScreenSeenBy(viewer);
  assert.ok(seen, `${viewer} sees no screen of the results`);
  return seen;
}

/**
 * Everyone moves on through the titles of an anonymous room, from the screen they are on, and the
 * screens of the group too if `andGroup`: it gives the titles they saw, and keeps the screens of
 * the group.
 */
async function throughTheTitles(world: GameWorld, andGroup: boolean): Promise<string[]> {
  await world.toTheResults();
  const viewer = world.present()[0]!;
  const titles: string[] = [];
  const group: { which: 'divided' | 'united'; dilemma: number }[] = [];
  for (let moves = 0; ; moves += 1) {
    assert.ok(moves < 10, 'the results never end');
    const screen = await resultsScreenOf(world, viewer);
    if (screen.kind === 'title') titles.push(screen.title);
    if (screen.kind === 'group') group.push({ which: screen.which, dilemma: screen.dilemma });
    if (screen.kind === 'ranking' || (!andGroup && screen.kind !== 'title')) break;
    await world.everyoneMovesOn();
  }
  world.groupScreens = group;
  return titles;
}

async function rankingSeenBy(world: GameWorld, viewer: string): Promise<readonly RankedView[]> {
  const ranking = await world.driver.rankingSeenBy(viewer);
  assert.ok(ranking, `${viewer} sees no ranking`);
  return ranking;
}

async function rankedIn(world: GameWorld, player: string): Promise<RankedView> {
  const ranked = (await rankingSeenBy(world, await world.host())).find(
    (row) => row.player === player,
  );
  assert.ok(ranked, `${player} is not in the ranking`);
  return ranked;
}

async function pointsIn(world: GameWorld, player: string, position: number) {
  return (await world.driver.pointsOf(player)).find((scored) => scored.position === position)
    ?.points;
}

// Ten players enter one by one: more than a step usually takes.
Given('an anonymous room with {int} players', async function (this: GameWorld, count: number) {
  await roomWith(this, TEN.slice(0, count), ROUNDS);
  await this.driver.changeSettings(TEN[0]!, { variant: 'anonymous' });
  this.variant = 'anonymous';
});

Then('no player scores points for the first dilemma', async function (this: GameWorld) {
  for (const player of this.inRoom) {
    assert.equal(await pointsIn(this, player, 1), undefined, `${player} scored`);
  }
});

Then(
  'no player sees anything about their distribution prediction',
  async function (this: GameWorld) {
    for (const viewer of this.present()) {
      const { ownDistributionPrediction, ownPoints } = await revealSeenBy(this, viewer);
      assert.equal(ownDistributionPrediction, null);
      assert.equal(ownPoints, null);
    }
  },
);

Then('all players see the ranking of who reads the group best', async function (this: GameWorld) {
  for (const viewer of this.present()) await rankingSeenBy(this, viewer);
});

Then('nobody sees what any player voted or who knows them best', async function (this: GameWorld) {
  assert.equal(await this.driver.whoAnsweredIsSent(), false);
  for (const viewer of this.present()) {
    assert.equal(await this.driver.knownBestSeenBy(viewer), false);
  }
  for (const player of this.inRoom) {
    const messages = JSON.stringify(await this.driver.messagesReceivedByOthers(player));
    for (const vote of await this.driver.votesCastBy(player)) {
      assert.ok(!messages.includes(vote), `the others receive what ${player} voted`);
    }
  }
});

Given(
  '{string} has the most points for the distribution predictions',
  function (this: GameWorld, player: string) {
    readEveryRound(this, { [player]: 100 });
  },
);

Given(
  '{string} and {string} share the most points for the distribution predictions',
  function (this: GameWorld, first: string, second: string) {
    readEveryRound(this, { [first]: 100, [second]: 100 });
  },
);

Given(
  '{string} and {string} share the highest total of points and {string} has the next one',
  function (this: GameWorld, first: string, second: string, next: string) {
    readEveryRound(this, { [first]: 100, [second]: 100, [next]: 80 });
  },
);

Given('no dilemma had enough votes to score', function (this: GameWorld) {
  // With only two votes in each round, none is scored.
  const [skipping] = this.inRoom;
  readEveryRound(this, {});
  for (let position = 1; position <= (this.dilemmaCount ?? ROUNDS); position += 1) {
    this.plan(position, skipping!, null);
  }
});

Given('{string} left the game', async function (this: GameWorld, player: string) {
  await this.game();
  await this.driver.leave(player);
  this.away.add(player);
});

When('the ranking of who reads the group best is shown', async function (this: GameWorld) {
  await toTheRanking(this);
});

Then(
  '{string} is marked as El Mentalista of the game',
  async function (this: GameWorld, player: string) {
    assert.equal((await rankedIn(this, player)).mentalist, true);
  },
);

Then(
  '{string} and {string} are both marked as El Mentalista of the game',
  async function (this: GameWorld, first: string, second: string) {
    for (const player of [first, second]) {
      assert.equal((await rankedIn(this, player)).mentalist, true, `${player} is not`);
    }
  },
);

Then('nobody is marked as El Mentalista of the game', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    const ranking = await rankingSeenBy(this, viewer);
    assert.deepEqual(
      ranking.filter(({ mentalist }) => mentalist),
      [],
    );
  }
});

Then(
  'the ranking has {string} and {string}',
  async function (this: GameWorld, first: string, second: string) {
    for (const viewer of this.present()) {
      const players = (await rankingSeenBy(this, viewer)).map(({ player }) => player);
      assert.deepEqual([...players].sort(), [first, second].sort());
    }
  },
);

Then('the game ends', async function (this: GameWorld) {
  for (const viewer of this.present()) {
    assert.ok(await this.driver.endOfTheGameSeenBy(viewer), `${viewer} does not see its end`);
  }
});

Given(
  /^the first dilemma has 2 options and the group voted (\d+) % and (?:\d+) %$/,
  function (this: GameWorld, first: string) {
    const pulling = (Number(first) * this.inRoom.size) / 100;
    [...this.inRoom].forEach((player, index) =>
      this.plan(1, player, { vote: index < pulling ? PULL : NOTHING }),
    );
  },
);

Given(
  /^(\d+) of the players voted the first dilemma, (\d+) for the first option and (?:\d+) for the second$/,
  function (this: GameWorld, voters: string, pulling: string) {
    [...this.inRoom].forEach((player, index) => {
      if (index >= Number(voters)) this.plan(1, player, null);
      else this.plan(1, player, { vote: index < Number(pulling) ? PULL : NOTHING });
    });
  },
);

Given(
  /^"([^"]+)" predicted (\d+) % and (?:\d+) %$/,
  function (this: GameWorld, player: string, first: string) {
    const position = positionOf(this, 'first');
    const plan = this.plans.get(position)?.get(player) ?? { vote: PULL };
    this.plan(position, player, { ...plan, distribution: predicting(Number(first)) });
  },
);

// The others predict something else, so what each player receives tells whose it is.
Given(
  /^"([^"]+)" predicted (\d+) % and (?:\d+) % on the first dilemma$/,
  function (this: GameWorld, player: string, first: string) {
    const share = Number(first);
    for (const other of this.inRoom) {
      if (other === player) continue;
      this.plan(1, other, { vote: PULL, distribution: predicting(share === 30 ? 70 : 30) });
    }
    this.plan(1, player, { vote: PULL, distribution: predicting(share) });
  },
);

Then(
  '{string} scores {int} points for the first dilemma',
  async function (this: GameWorld, player: string, points: number) {
    assert.equal(await pointsIn(this, player, positionOf(this, 'first')), points);
  },
);

Then(
  '{string} scores no points for the first dilemma',
  async function (this: GameWorld, player: string) {
    assert.equal(await pointsIn(this, player, 1), undefined);
  },
);

Then(
  '{string} sees a mark on each bar at the share she predicted',
  async function (this: GameWorld, player: string) {
    const predicted = this.plans.get(1)?.get(player)?.distribution;
    const seen = (await revealSeenBy(this, player)).ownDistributionPrediction;
    assert.deepEqual(
      [...(seen ?? [])].sort((a, b) => a.option.localeCompare(b.option)),
      [...(predicted ?? [])].sort((a, b) => a.option.localeCompare(b.option)),
    );
  },
);

Then(
  '{string} sees the points she scored for the first dilemma',
  async function (this: GameWorld, player: string) {
    const { ownPoints } = await revealSeenBy(this, player);
    assert.ok(ownPoints !== null, `${player} sees no points`);
    assert.equal(ownPoints, await pointsIn(this, player, 1));
  },
);

Then(
  'no other player receives the prediction or the points of {string}',
  async function (this: GameWorld, player: string) {
    for (const viewer of this.present().filter((other) => other !== player)) {
      // Whoever has no screen open sees nothing, and receives nothing.
      const reveal = await this.driver.revealSeenBy(viewer);
      if (!reveal) continue;
      const { ownDistributionPrediction, ownPoints } = reveal;
      const theirs = this.plans.get(1)?.get(player)?.distribution;
      assert.notDeepEqual(
        [...(ownDistributionPrediction ?? [])].sort((a, b) => a.option.localeCompare(b.option)),
        [...(theirs ?? [])].sort((a, b) => a.option.localeCompare(b.option)),
        `${viewer} receives the prediction of ${player}`,
      );
      const own = await this.driver.answerRecordedFor(viewer, 1);
      assert.deepEqual(ownDistributionPrediction, own?.distributionPrediction ?? null);
      assert.equal(ownPoints, (await pointsIn(this, viewer, 1)) ?? null);
    }
  },
);

Given(
  '{string} joined the game in the {word} round',
  async function (this: GameWorld, player: string, ordinal: string) {
    await this.toRound(positionOf(this, ordinal));
    await this.isInTheRoom(player);
  },
);

Given(
  '{string} voted the {word} dilemma and predicted its distribution',
  function (this: GameWorld, player: string, ordinal: string) {
    this.plan(positionOf(this, ordinal), player, { vote: PULL, distribution: predicting(70) });
  },
);

Then(
  '{string} scores points for the {word} dilemma',
  async function (this: GameWorld, player: string, ordinal: string) {
    const points = await pointsIn(this, player, positionOf(this, ordinal));
    assert.ok(typeof points === 'number', `${player} scored nothing`);
  },
);

Then(
  '{string} is in the ranking of who reads the group best',
  async function (this: GameWorld, player: string) {
    await toTheRanking(this);
    await rankedIn(this, player);
  },
);

Then(
  '{string} and {string} share the first position',
  async function (this: GameWorld, first: string, second: string) {
    for (const player of [first, second]) {
      assert.equal((await rankedIn(this, player)).position, 1, `${player} is not first`);
    }
  },
);

Then('{string} is third', async function (this: GameWorld, player: string) {
  assert.equal((await rankedIn(this, player)).position, 3);
});

// The titles and the screens of the group of an anonymous room

Then('all players see the first title of an anonymous room', async function (this: GameWorld) {
  const [first] = await this.driver.titlesOfTheGame();
  assert.ok(first && first.title !== 'El Mentalista', 'the game has no title of an anonymous room');
  for (const viewer of this.present()) {
    const seen = await resultsScreenOf(this, viewer);
    assert.equal(seen.kind === 'title' && seen.title, first.title, `${viewer} sees another screen`);
  }
});

// Every player gets ready on each screen of the results: more than a step usually takes.
When(
  'the players have moved through every title and both screens of the group',
  async function (this: GameWorld) {
    await throughTheTitles(this, true);
    assert.deepEqual(
      this.groupScreens.map(({ which }) => which),
      ['divided', 'united'],
    );
  },
);

// Every player gets ready on each screen of the results: more than a step usually takes.
When(
  'the players have moved through every title of an anonymous room',
  async function (this: GameWorld) {
    await throughTheTitles(this, false);
  },
);

When('the titles of an anonymous room are shown', async function (this: GameWorld) {
  if (this.plans.size === 0) everyAnonymousTitle(this);
  await this.toTheResults();
});

// Every player gets ready on each screen of the results: more than a step usually takes.
When('the screens of the group are shown', async function (this: GameWorld) {
  await throughTheTitles(this, true);
});

// Every player gets ready on each screen of the results: more than a step usually takes.
Then(
  'they come in this order: {string} and {string}',
  async function (this: GameWorld, first: string, second: string) {
    assert.deepEqual(await throughTheTitles(this, false), [first, second]);
  },
);

Then(
  'then the dilemma that divided the group the most and the one that united it the most',
  async function (this: GameWorld) {
    await throughTheTitles(this, true);
    assert.deepEqual(
      this.groupScreens.map(({ which }) => which),
      ['divided', 'united'],
    );
  },
);

Given(
  '{string} scored the most points for a single distribution prediction',
  function (this: GameWorld, player: string) {
    playAnonymous(
      this,
      [{ shares: { [player]: 100 } }, {}, {}].map((round) => ({
        ...round,
        shares: {
          ...Object.fromEntries([...this.inRoom].map((other) => [other, 75])),
          ...round.shares,
        },
      })),
    );
  },
);

Given(
  '{string} took the least time on average to answer',
  function (this: GameWorld, player: string) {
    const others = [...this.inRoom].filter((other) => other !== player);
    const seconds = { [player]: SECONDS[2]!, [others[0]!]: SECONDS[0]!, [others[1]!]: SECONDS[1]! };
    playAnonymous(this, [{}, {}, {}], seconds);
  },
);

Given(
  '{string} is {string} with {int} points in the second dilemma',
  function (this: GameWorld, player: string, title: string, points: number) {
    assert.equal(title, 'Ojo de halcón');
    // 65 % for 2 of 3 is 98 points, the best of the game; the others predict worse.
    assert.equal(points, 98);
    const [runnerUp] = [...this.inRoom].filter((other) => other !== player);
    playAnonymous(this, [
      { shares: { [runnerUp!]: 75 } },
      { votes: { [runnerUp!]: NOTHING }, shares: { [player]: 65, [runnerUp!]: 75 } },
      { shares: { [runnerUp!]: 75 } },
    ]);
  },
);

Then(
  'all players see the avatar of {string}, that he scored {int} points in the second dilemma and the runner-up',
  async function (this: GameWorld, player: string, points: number) {
    for (const viewer of this.present()) {
      const seen = await resultsScreenOf(this, viewer);
      assert.ok(seen.kind === 'title', `${viewer} sees no title`);
      assert.deepEqual(seen.winners, [[player]]);
      assert.equal(seen.withAvatarsAndFacts, true);
      assert.deepEqual(seen.facts, [{ count: points, dilemma: 2 }]);
      assert.ok(seen.runnersUp.length > 0, `${viewer} sees no runner-up`);
    }
  },
);

Then(
  'no player receives the distribution prediction of {string} or what anyone voted',
  async function (this: GameWorld, player: string) {
    assert.equal(await this.driver.whoAnsweredIsSent(), false);
    const received = JSON.stringify(await this.driver.everythingOthersReceived(player));
    // Nobody else predicted 65 %, the share of Luis in the second dilemma.
    assert.ok(!received.includes('"share":65'), `the others receive the prediction of ${player}`);
  },
);

Given(
  'every player scored the same points in their best distribution prediction',
  function (this: GameWorld) {
    playAnonymous(this, [{}, {}, {}]);
  },
);

Given(
  'the first dilemma was voted {int} to {int} and the third {int} to {int}',
  function (this: GameWorld, most: number, fewest: number, all: number, none: number) {
    assert.deepEqual([most, fewest, all, none], [2, 1, 3, 0]);
    const [, , third] = [...this.inRoom];
    // The second one is voted 2 to 1 as well, so the third is the only one all on one side.
    playAnonymous(this, [{ votes: { [third!]: NOTHING } }, { votes: { [third!]: NOTHING } }, {}]);
  },
);

Then('the third dilemma is the one that united the group the most', function (this: GameWorld) {
  assert.deepEqual(
    this.groupScreens.find(({ which }) => which === 'united'),
    { which: 'united', dilemma: 3 },
  );
});

Given(
  'only {string} and {string} voted the third dilemma',
  function (this: GameWorld, first: string, second: string) {
    const [skipping] = [...this.inRoom].filter((player) => player !== first && player !== second);
    // The third would be the one all on one side, and the first the closest to an even split.
    playAnonymous(this, [
      { votes: { [first]: NOTHING } },
      { votes: { [first]: NOTHING } },
      { skip: [skipping!] },
    ]);
  },
);

Then('neither of them shows the third dilemma', function (this: GameWorld) {
  assert.ok(this.groupScreens.length > 0, 'no screen of the group is shown');
  assert.ok(this.groupScreens.every(({ dilemma }) => dilemma !== 3));
});

Given(
  'only the second dilemma had enough votes to show its distribution',
  function (this: GameWorld) {
    const [skipping] = this.inRoom;
    playAnonymous(this, [{ skip: [skipping!] }, {}, { skip: [skipping!] }]);
  },
);

Then('only the dilemma that divided the group the most is shown', function (this: GameWorld) {
  assert.deepEqual(this.groupScreens, [{ which: 'divided', dilemma: 2 }]);
});

Given('no dilemma had enough votes to show its distribution', function (this: GameWorld) {
  const [skipping] = this.inRoom;
  playAnonymous(this, [{ skip: [skipping!] }, { skip: [skipping!] }, { skip: [skipping!] }]);
});

Given(
  '{string} is El Mentalista and {string} and {string} is {string}',
  function (this: GameWorld, reader: string, hawkEye: string, fast: string, lightning: string) {
    assert.deepEqual([hawkEye, lightning], ['Ojo de halcón', 'El Rayo']);
    everyAnonymousTitle(this, reader, fast);
  },
);

Then(
  'the ranking shows the badges of El Mentalista and {string} next to {string}',
  async function (this: GameWorld, title: string, player: string) {
    const ranked = await rankedIn(this, player);
    assert.ok(ranked.titles.includes('El Mentalista'), `${player} has no badge of El Mentalista`);
    assert.ok(ranked.titles.includes(title), `${player} has no badge of ${title}`);
  },
);

// Sharing a private dilemma

Then('{string} is offered to share the result', async function (this: GameWorld, viewer: string) {
  assert.equal(await this.driver.offeredToShareTheResult(viewer), true);
});

// Said of another player right after the step above: they are not offered to share it.
Then('{string} is not', async function (this: GameWorld, viewer: string) {
  assert.equal(await this.driver.offeredToShareTheResult(viewer), false);
});
