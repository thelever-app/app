import type { SentGame } from '../../domain/entities/sent-game.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';

export interface ListYourSentGamesInput {
  readonly identity: string;
}

/**
 * Where the member stands in a sent game: it is their turn while they have dilemmas left, it is
 * open and they do not sit out; once it closes, its result is out; else, they wait for the others.
 */
export type YourSentGameState = 'your-turn' | 'result' | 'waiting';

/** A sent game the device is in, as the home lists it (glossary, «Tus partidas»). */
export interface YourSentGame {
  readonly sentGameId: string;
  /** The name its sender gave it, if any. */
  readonly name: string | null;
  readonly sender: {
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  };
  readonly state: YourSentGameState;
  readonly dilemmaCount: number;
  /** The dilemmas the member has neither answered nor skipped. */
  readonly dilemmasLeft: number;
  /** The nicknames of the other members still to finish, in their order. */
  readonly waitingFor: readonly string[];
  /** How many members answered or skipped every dilemma, of `memberCount`: not who sits out. */
  readonly finishedCount: number;
  readonly memberCount: number;
  readonly deadlineAt: Date;
}

const ORDER: Readonly<Record<YourSentGameState, number>> = {
  'your-turn': 0,
  result: 1,
  waiting: 2,
};

/**
 * The sent games where the device claimed a member or has a nickname kept for it, the sender's too,
 * while they are kept, but those it sits out of until their result is out: first
 * those where it is the member's turn, then those whose result is out, then those that wait for
 * the others; within each, the one that closes first.
 */
export class ListYourSentGamesUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute({ identity }: ListYourSentGamesInput): Promise<readonly YourSentGame[]> {
    const at = this.#clock.now();
    const ids = await this.#repository.findIdsWith(identity);
    const games = await Promise.all(ids.map((id) => this.#repository.findById(id)));
    return games
      .flatMap((game) => (game ? yoursIn(game, identity, at) : []))
      .sort(
        (a, b) =>
          ORDER[a.state] - ORDER[b.state] || a.deadlineAt.getTime() - b.deadlineAt.getTime(),
      );
  }
}

function yoursIn(game: SentGame, identity: string, at: Date): YourSentGame[] {
  const you = game.memberOf(identity) ?? game.memberKeptFor(identity);
  if (!you) return [];
  const closed = game.isClosedAt(at);
  const sittingOut = game.isSittingOut(you.id);
  // Who sits out has nothing to do in it until its result is out; the sender still manages it.
  if (!closed && sittingOut && you.id !== game.senderId) return [];
  const sender = game.members.find(({ id }) => id === game.senderId);
  if (!sender) return [];
  const missing = new Set(game.missingMemberIds);
  const dilemmasLeft = game.dilemmasLeftOf(you.id);
  const yourTurn = dilemmasLeft > 0 && !sittingOut;
  const state: YourSentGameState = closed ? 'result' : yourTurn ? 'your-turn' : 'waiting';
  return [
    {
      sentGameId: game.id,
      name: game.settings.name,
      sender: { nickname: sender.nickname, avatar: sender.avatar },
      state,
      dilemmaCount: game.dilemmas.length,
      dilemmasLeft,
      waitingFor: game.members
        .filter(({ id }) => id !== you.id && missing.has(id))
        .map(({ nickname }) => nickname),
      // Who answered or skipped every dilemma: not who sits out, whom the group no longer waits for.
      finishedCount: game.members.filter(({ id }) => game.dilemmasLeftOf(id) === 0).length,
      memberCount: game.members.length,
      deadlineAt: game.deadlineAt,
    },
  ];
}
