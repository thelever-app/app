import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGameOf } from './find-sent-game.ts';

export interface PlayAgainInput {
  readonly identity: string;
  readonly sentGameId: string;
}

/** The member who sat out plays the sent game again, where they left it, while it is open. */
export class PlayAgainUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute({ identity, sentGameId }: PlayAgainInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    game.playAgain(member.id, this.#clock.now());
    await this.#repository.save(game);
  }
}
