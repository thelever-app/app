import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import { recordClosingIfJustClosed } from './record-closing.ts';
import { recordUsage } from './record-usage.ts';

export interface SkipSentDilemmaInput {
  readonly identity: string;
  readonly sentGameId: string;
  readonly dilemmaId: string;
}

/** A member skips a dilemma of the sent game they reported as offensive, and goes on with the next. */
export class SkipSentDilemmaUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, clock: Clock, usage: Usage) {
    this.#repository = repository;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId, dilemmaId }: SkipSentDilemmaInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    const wasClosed = game.closing !== null;
    const hadFinished = game.hasFinished(member.id);
    game.skip(member.id, dilemmaId, this.#clock.now());
    await this.#repository.save(game);
    if (!hadFinished && game.hasFinished(member.id)) {
      await recordUsage(this.#usage, { kind: 'sent-game-finished', identity, sentGameId });
    }
    await recordClosingIfJustClosed(this.#usage, game, wasClosed);
  }
}
