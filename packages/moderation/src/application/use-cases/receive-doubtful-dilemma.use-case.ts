import { FilterFlag } from '../../domain/entities/filter-flag.ts';
import type { FilterReason } from '../../domain/vos/filter-verdict.vo.ts';
import type { Language } from '../../domain/vos/language.vo.ts';
import { type ReceivePorts, receiveEntry } from './receive-entry.ts';

export interface ReceiveDoubtfulDilemmaInput {
  readonly dilemmaId: string;
  readonly version: number;
  readonly reasons: readonly FilterReason[];
  readonly language: Language;
  /** Who created it. */
  readonly identity: string;
  readonly flaggedAt: Date;
}

/** How another context hands Moderation a version of a private dilemma the filter found doubtful. */
export interface ReceiveDoubtfulDilemma {
  execute(input: ReceiveDoubtfulDilemmaInput): Promise<void>;
}

/**
 * Moderation receives a version of a private dilemma the automatic filter found doubtful: it opens
 * an issue in the moderation repository, where a person of the curation team approves or rejects
 * it.
 */
export class ReceiveDoubtfulDilemmaUseCase implements ReceiveDoubtfulDilemma {
  readonly #ports: ReceivePorts;

  constructor(ports: ReceivePorts) {
    this.#ports = ports;
  }

  async execute(input: ReceiveDoubtfulDilemmaInput): Promise<void> {
    const flag = FilterFlag.receive({ id: this.#ports.idGenerator.generate(), ...input });
    await receiveEntry(
      this.#ports,
      { kind: 'dilemma-review', dilemmaId: input.dilemmaId, version: input.version },
      flag,
      input.flaggedAt,
    );
  }
}
