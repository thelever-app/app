import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import { recordClosingIfJustClosed } from './record-closing.ts';

export interface ManageSentGameMemberInput {
  /** Who uses the device of the sender. */
  readonly identity: string;
  readonly sentGameId: string;
  readonly memberId: string;
}

/**
 * The sender stops waiting for a member still missing (glossary, «Dejar de esperar»), who may play
 * again while it is open; it closes if nobody else was missing.
 */
export class StopWaitingUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, clock: Clock, usage: Usage) {
    this.#repository = repository;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId, memberId }: ManageSentGameMemberInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    const wasClosed = game.closing !== null;
    game.stopWaitingFor(member.id, memberId, this.#clock.now());
    await this.#repository.save(game);
    await recordClosingIfJustClosed(this.#usage, game, wasClosed);
  }
}
