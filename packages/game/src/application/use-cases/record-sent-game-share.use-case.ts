import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import { recordUsage } from './record-usage.ts';

export interface RecordSentGameShareInput {
  readonly identity: string;
  readonly sentGameId: string;
  /** Who is missing, from «Recordar al grupo»; or that the result is ready, from «Avisar al grupo». */
  readonly what: 'reminder' | 'result';
}

/** A member shared a reminder or the result with the group: only the product analytics keep it. */
export class RecordSentGameShareUseCase {
  readonly #repository: SentGameRepository;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, usage: Usage) {
    this.#repository = repository;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId, what }: RecordSentGameShareInput): Promise<void> {
    await findSentGameOf(this.#repository, sentGameId, identity);
    await recordUsage(this.#usage, { kind: 'sent-game-shared', identity, sentGameId, what });
  }
}
