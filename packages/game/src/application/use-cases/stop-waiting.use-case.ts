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

export interface StopWaitingInput extends ManageSentGameMemberInput {
  /** Whether the sender knows nobody else is missing, so it closes the game. */
  readonly closing: boolean;
}

/**
 * The sender stops waiting for a member still missing (glossary, «Dejar de esperar»), who may play
 * again while it is open. If nobody else was missing it closes, and it is refused to whoever does not
 * know it.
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

  async execute({ identity, sentGameId, memberId, closing }: StopWaitingInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    const wasClosed = game.closing !== null;
    game.stopWaitingFor(member.id, memberId, this.#clock.now(), { closing });
    await this.#repository.save(game);
    await recordClosingIfJustClosed(this.#usage, game, wasClosed);
  }
}
