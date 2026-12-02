import type { AnswerDraft } from '../../domain/entities/game.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGameOf } from './find-sent-game.ts';
import { recordClosingIfJustClosed } from './record-closing.ts';
import { recordUsage } from './record-usage.ts';

export interface AnswerSentDilemmaInput {
  readonly identity: string;
  readonly sentGameId: string;
  readonly dilemmaId: string;
  readonly answer: AnswerDraft;
}

/**
 * A member answers a dilemma of the sent game, or changes their answer, until it closes; the last one
 * to finish closes it. The seal is the one in force now.
 */
export class AnswerSentDilemmaUseCase {
  readonly #repository: SentGameRepository;
  readonly #sealProvider: SealProvider;
  readonly #clock: Clock;
  readonly #usage: Usage;

  constructor(
    repository: SentGameRepository,
    sealProvider: SealProvider,
    clock: Clock,
    usage: Usage,
  ) {
    this.#repository = repository;
    this.#sealProvider = sealProvider;
    this.#clock = clock;
    this.#usage = usage;
  }

  async execute({
    identity,
    sentGameId,
    dilemmaId,
    answer,
  }: AnswerSentDilemmaInput): Promise<void> {
    const { game, member } = await findSentGameOf(this.#repository, sentGameId, identity);
    const at = this.#clock.now();
    const wasClosed = game.closing !== null;
    const hadFinished = game.hasFinished(member.id);
    game.answer(member.id, dilemmaId, answer, await this.#sealProvider.sealFor(identity), at);
    await this.#repository.save(game);
    if (!hadFinished && game.hasFinished(member.id)) {
      await recordUsage(this.#usage, { kind: 'sent-game-finished', identity, sentGameId });
    }
    await recordClosingIfJustClosed(this.#usage, game, wasClosed);
  }
}
