import type { Clock } from '../../domain/ports/clock.port.ts';
import type { PlayedSentGames } from '../ports/played-games.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { playedSentGameOf } from './played-games.ts';
import { recordClosingIfJustClosed } from './record-closing.ts';

export interface CloseSentGamesOutput {
  /** The sent games whose deadline it recorded as having closed them. */
  readonly closedIds: readonly string[];
  /** The sent games it deleted, almost a day after they closed. */
  readonly deletedIds: readonly string[];
}

/**
 * Records the closing of the sent games whose deadline ended, which anyone opening them already sees
 * as closed, and deletes those closed almost a day ago or more with everything they hold, handing
 * over what was played in the same command. One it cannot handle does not stop the others; it fails
 * at the end, so the next run tries again.
 */
export class CloseSentGamesUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;
  readonly #usage: Usage;
  readonly #playedSentGames: PlayedSentGames;
  readonly #runCommand: <T>(command: () => Promise<T>) => Promise<T>;

  constructor(
    repository: SentGameRepository,
    clock: Clock,
    usage: Usage,
    playedSentGames: PlayedSentGames,
    /** Runs each sent game in a command of its own, so one that fails does not undo the others. */
    runCommand: <T>(command: () => Promise<T>) => Promise<T> = (command) => command(),
  ) {
    this.#repository = repository;
    this.#clock = clock;
    this.#usage = usage;
    this.#playedSentGames = playedSentGames;
    this.#runCommand = runCommand;
  }

  async execute(): Promise<CloseSentGamesOutput> {
    const now = this.#clock.now();
    const closedIds: string[] = [];
    const deletedIds: string[] = [];
    const errors: unknown[] = [];
    for (const id of await this.#repository.findIdsDueToClose(now)) {
      try {
        const closed = await this.#runCommand(async () => {
          const game = await this.#repository.findById(id);
          if (!game || !game.closeIfDeadlineEnded(now)) return false;
          await this.#repository.save(game);
          await recordClosingIfJustClosed(this.#usage, game, false);
          return true;
        });
        if (closed) closedIds.push(id);
      } catch (error) {
        errors.push(error);
      }
    }
    for (const id of await this.#repository.findIdsDueForDeletion(now)) {
      try {
        await this.#runCommand(async () => {
          const game = await this.#repository.findById(id);
          if (!game) return;
          await this.#repository.delete(id);
          await this.#playedSentGames.record(playedSentGameOf(game, now));
        });
        deletedIds.push(id);
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        `${errors.length} sent games could not be closed or deleted`,
      );
    }
    return { closedIds, deletedIds };
  }
}
