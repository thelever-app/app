import type { Dilemma } from '../../domain/entities/dilemma.ts';
import { DilemmaInPlayError } from '../errors/dilemma-in-play.error.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PrivateDilemmaRounds } from '../ports/private-dilemma-rounds.port.ts';
import type { ReportedDilemmas } from '../ports/reported-dilemmas.port.ts';
import { ownDilemmaOf } from '../private-dilemmas.ts';

export interface DeleteDilemmaInput {
  readonly identity: string;
  readonly dilemmaId: string;
}

/**
 * A player deletes a dilemma, with its translations, and the rounds of the open rooms that had it
 * are left empty. A public one, or one someone reported, is withdrawn instead, and no longer theirs:
 * its versions are kept for the games that played them and for the report. A private one a game of an
 * open room plays is not deleted until the room closes, since the game reads it.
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
    await this.#delete(await ownDilemmaOf(this.#repository, identity, dilemmaId));
  }

  /**
   * Every dilemma of the player, as when they delete their data: the private ones are deleted, and
   * the public ones stay where they are without their author. While a game plays a private one, it
   * throws DilemmaInPlayError, so that the deletion is tried again.
   */
  async deleteAllOf(identity: string): Promise<void> {
    for (const dilemma of await this.#repository.findCreatedBy(identity)) {
      if (dilemma.visibility === 'private') {
        await this.#delete(dilemma);
        continue;
      }
      for (const member of [dilemma, ...(await this.#repository.findTranslationsOf(dilemma.id))]) {
        member.unlink();
        await this.#repository.save(member);
      }
    }
  }

  async #delete(original: Dilemma): Promise<void> {
    const family = [...(await this.#repository.findTranslationsOf(original.id)), original];
    const ids = family.map(({ id }) => id);
    if (original.visibility === 'public' || (await this.#reports.anyReported(ids))) {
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
