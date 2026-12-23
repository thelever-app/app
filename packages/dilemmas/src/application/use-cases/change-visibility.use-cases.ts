import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PrivateDilemmaRounds } from '../ports/private-dilemma-rounds.port.ts';
import type { Transaction } from '../ports/transaction.port.ts';
import { ownDilemmaOf, privateDilemmaOf } from '../private-dilemmas.ts';

export interface ChangeVisibilityInput {
  readonly identity: string;
  readonly dilemmaId: string;
}

/** A player no longer wants to publish a dilemma that waits for the curation team: it stays private. */
export class CancelPublicationUseCase {
  readonly #repository: DilemmaRepository;

  constructor(repository: DilemmaRepository) {
    this.#repository = repository;
  }

  async execute({ identity, dilemmaId }: ChangeVisibilityInput): Promise<void> {
    const dilemma = await privateDilemmaOf(this.#repository, identity, dilemmaId);
    if (dilemma.cancelPublication()) await this.#repository.save(dilemma);
  }
}

/**
 * A player makes a public dilemma private, in every language: it leaves the catalog, or the
 * exploration, and the rounds of the open rooms that had it, and keeps its likes for when it is
 * published again. Nothing changes in one already private.
 */
export class MakeDilemmaPrivateUseCase {
  readonly #repository: DilemmaRepository;
  readonly #rounds: PrivateDilemmaRounds;
  readonly #transaction: Transaction;

  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly rounds: PrivateDilemmaRounds;
    readonly transaction: Transaction;
  }) {
    this.#repository = ports.repository;
    this.#rounds = ports.rounds;
    this.#transaction = ports.transaction;
  }

  async execute({ identity, dilemmaId }: ChangeVisibilityInput): Promise<void> {
    const dilemma = await ownDilemmaOf(this.#repository, identity, dilemmaId);
    if (dilemma.visibility === 'private') return;
    const translations = await this.#repository.findTranslationsOf(dilemma.id);
    await this.#transaction(async () => {
      dilemma.makePrivate();
      await this.#repository.save(dilemma);
      for (const translation of translations) {
        translation.followPublicationOf(dilemma, 'approved');
        await this.#repository.save(translation);
      }
      await this.#rounds.emptyRoundsWith([dilemma, ...translations].map(({ id }) => id));
    });
  }
}
