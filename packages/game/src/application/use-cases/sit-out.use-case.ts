import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import { recordClosingIfJustClosed } from './record-closing.ts';

export interface SitOutInput {
  readonly identity: string;
  readonly sentGameId: string;
}

/**
 * The member will not play the sent game (glossary, «No jugar»): the group stops waiting for them,
 * and it closes if nobody else was missing.
 */
export class SitOutUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, clock: Clock, usage: Usage) {
    this.#repository = repository;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId }: SitOutInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    const wasClosed = game.closing !== null;
    game.sitOut(member.id, this.#clock.now());
    await this.#repository.save(game);
    await recordClosingIfJustClosed(this.#usage, game, wasClosed);
  }
}
