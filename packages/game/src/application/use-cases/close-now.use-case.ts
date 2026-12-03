import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import { recordClosingIfJustClosed } from './record-closing.ts';

export interface CloseNowInput {
  /** Who uses the device of the sender. */
  readonly identity: string;
  readonly sentGameId: string;
}

/** The sender closes the sent game now, for everyone (glossary, «Cerrar ya»). */
export class CloseNowUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, clock: Clock, usage: Usage) {
    this.#repository = repository;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId }: CloseNowInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    game.closeNow(member.id, this.#clock.now());
    await this.#repository.save(game);
    await recordClosingIfJustClosed(this.#usage, game, false);
  }
}
