import {
  type FindDilemmaFamily,
  type FindDilemmaOfReference,
  type GetDilemmas,
  type ModerateDilemma,
  type ApproveDilemmaVersion,
  type RejectDilemmaVersion,
} from '@thelever-app/dilemmas/published';
import type { ModeratedDilemmas, RejectionReasons } from '@thelever-app/moderation';

/**
 * The anticorruption layer between Moderation and Dilemmas (ADR 0001): what Moderation needs of
 * the dilemmas, through what Dilemmas publishes. In the command of Moderation, so in PostgreSQL a
 * dilemma is hidden or withdrawn with the issue that decided it.
 */
export class CatalogDilemmasForModeration implements ModeratedDilemmas {
  readonly #findDilemmaOfReference: FindDilemmaOfReference;
  readonly #getDilemmas: GetDilemmas;
  readonly #moderateDilemma: ModerateDilemma;
  readonly #approveVersion: ApproveDilemmaVersion;
  readonly #rejectVersion: RejectDilemmaVersion;
  readonly #findDilemmaFamily: FindDilemmaFamily;

  constructor(ports: {
    readonly findDilemmaOfReference: FindDilemmaOfReference;
    readonly getDilemmas: GetDilemmas;
    readonly moderateDilemma: ModerateDilemma;
    readonly approveVersion: ApproveDilemmaVersion;
    readonly rejectVersion: RejectDilemmaVersion;
    readonly findDilemmaFamily: FindDilemmaFamily;
  }) {
    this.#findDilemmaOfReference = ports.findDilemmaOfReference;
    this.#getDilemmas = ports.getDilemmas;
    this.#moderateDilemma = ports.moderateDilemma;
    this.#approveVersion = ports.approveVersion;
    this.#rejectVersion = ports.rejectVersion;
    this.#findDilemmaFamily = ports.findDilemmaFamily;
  }

  async approve(dilemmaId: string, version: number): Promise<boolean> {
    return this.#approveVersion.execute({ dilemmaId, version });
  }

  async reject(dilemmaId: string, version: number, reasons: RejectionReasons): Promise<boolean> {
    return this.#rejectVersion.execute({ dilemmaId, version, rejection: reasons });
  }

  async familyOf(dilemmaId: string): Promise<readonly string[]> {
    return this.#findDilemmaFamily.execute(dilemmaId);
  }

  async dilemmaOf(reference: string): Promise<string | null> {
    return this.#findDilemmaOfReference.execute(reference);
  }

  async textOf(dilemmaId: string): Promise<string | null> {
    try {
      const {
        dilemmas: [dilemma],
      } = await this.#getDilemmas.execute({ dilemmas: [{ dilemmaId }] });
      return dilemma?.text ?? null;
    } catch {
      return null;
    }
  }

  async hide(dilemmaId: string): Promise<void> {
    await this.#moderateDilemma.execute({ dilemmaId, action: 'hide' });
  }

  async restore(dilemmaId: string): Promise<void> {
    await this.#moderateDilemma.execute({ dilemmaId, action: 'restore' });
  }

  async withdraw(dilemmaId: string, reasons: RejectionReasons): Promise<void> {
    await this.#moderateDilemma.execute({ dilemmaId, action: 'withdraw', statement: reasons });
  }
}
