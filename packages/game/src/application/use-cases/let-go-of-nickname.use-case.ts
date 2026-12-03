import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGameOf } from './find-sent-game.ts';

export interface LetGoOfNicknameInput {
  readonly identity: string;
  readonly sentGameId: string;
}

/**
 * The device lets go of the nickname it claimed by mistake, before playing with it (glossary,
 * «Soltar el apodo»): whoever it belongs to may claim it, and the device chooses again.
 */
export class LetGoOfNicknameUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute({ identity, sentGameId }: LetGoOfNicknameInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    game.letGoOfNickname(member.id, this.#clock.now());
    await this.#repository.save(game);
  }
}
