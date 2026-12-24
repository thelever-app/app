import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGameOf } from './find-sent-game.ts';

export interface DeleteSentGameInput {
  /** Who uses the device of the sender. */
  readonly identity: string;
  readonly sentGameId: string;
}

/**
 * The sender deletes the sent game, for everyone, while nobody else has answered (glossary,
 * «Eliminar la partida»): nothing of it is kept and its link says it is no longer there.
 */
export class DeleteSentGameUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute({ identity, sentGameId }: DeleteSentGameInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    game.ensureCanBeDeletedBy(member.id, this.#clock.now());
    await this.#repository.delete(game.id);
  }
}
