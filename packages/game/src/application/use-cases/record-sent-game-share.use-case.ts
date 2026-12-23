import { NotAMemberError } from '../../domain/errors/not-a-member.error.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGame } from './find-sent-game.ts';
import { recordUsage } from './record-usage.ts';

export interface RecordSentGameShareInput {
  readonly identity: string;
  readonly sentGameId: string;
  /**
   * The link of the game for tomorrow, from the end of the game of a room; who is missing, from
   * «Recordar al grupo»; or that the result is ready, from «Avisar al grupo».
   */
  readonly what: 'invitation' | 'reminder' | 'result';
}

/**
 * A member, or who has a nickname kept for them, shared the link, a reminder or the result with the
 * group: only the product analytics keep it.
 */
export class RecordSentGameShareUseCase {
  readonly #repository: SentGameRepository;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, usage: Usage) {
    this.#repository = repository;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId, what }: RecordSentGameShareInput): Promise<void> {
    const game = await findSentGame(this.#repository, sentGameId);
    if (!game.memberOf(identity) && !game.memberKeptFor(identity)) {
      throw new NotAMemberError(sentGameId);
    }
    await recordUsage(this.#usage, { kind: 'sent-game-shared', identity, sentGameId, what });
  }
}
