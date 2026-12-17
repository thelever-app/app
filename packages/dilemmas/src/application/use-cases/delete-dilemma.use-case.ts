import type { Dilemma } from '../../domain/entities/dilemma.ts';
import { DilemmaInPlayError } from '../errors/dilemma-in-play.error.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PrivateDilemmaRounds } from '../ports/private-dilemma-rounds.port.ts';
import type { ReportedDilemmas } from '../ports/reported-dilemmas.port.ts';
import { privateDilemmaOf } from '../private-dilemmas.ts';

export interface DeleteDilemmaInput {
  readonly identity: string;
  readonly dilemmaId: string;
}

/**
 * A player deletes a private dilemma, with its translations, and the rounds of the open rooms that
 * had it are left empty. One someone reported is withdrawn instead, and no longer theirs: the
 * version reported is kept for the report. One a game of an open room plays is not deleted until
 * the room closes, since the game reads it.
 */
export class DeleteDilemmaUseCase {
  readonly #repository: DilemmaRepository;
  readonly #reports: ReportedDilemmas;
  readonly #rounds: PrivateDilemmaRounds;

  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly reports: ReportedDilemmas;
    readonly rounds: PrivateDilemmaRounds;
  }) {
    this.#repository = ports.repository;
    this.#reports = ports.reports;
    this.#rounds = ports.rounds;
  }

  async execute({ identity, dilemmaId }: DeleteDilemmaInput): Promise<void> {
    await this.#delete(await privateDilemmaOf(this.#repository, identity, dilemmaId));
  }

  /**
   * Every private dilemma of the player, as when they delete their data: while a game plays one, it
   * throws DilemmaInPlayError, so that the deletion is tried again.
   */
  async deleteAllOf(identity: string): Promise<void> {
    for (const dilemma of await this.#repository.findCreatedBy(identity)) {
      if (dilemma.isPrivateOf(identity)) await this.#delete(dilemma);
    }
  }

  async #delete(original: Dilemma): Promise<void> {
    const family = [...(await this.#repository.findTranslationsOf(original.id)), original];
    const ids = family.map(({ id }) => id);
    if (await this.#reports.anyReported(ids)) {
      for (const dilemma of family) {
        dilemma.withdrawAndUnlink();
        await this.#repository.save(dilemma);
      }
    } else {
      if (await this.#rounds.anyInPlay(ids)) throw new DilemmaInPlayError(original.id);
      // The translations first: each points to its original.
      for (const dilemma of family) await this.#repository.delete(dilemma.id);
    }
    await this.#rounds.emptyRoundsWith(ids);
  }
}
