import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import type { ManageSentGameMemberInput } from './stop-waiting.use-case.ts';

/** The sender waits again for a member they stopped waiting for (glossary, «Volver a esperar»). */
export class WaitAgainUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute({ identity, sentGameId, memberId }: ManageSentGameMemberInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    game.waitAgainFor(member.id, memberId, this.#clock.now());
    await this.#repository.save(game);
  }
}
