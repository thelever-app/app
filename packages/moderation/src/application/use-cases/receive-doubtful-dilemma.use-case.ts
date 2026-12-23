import { FilterFlag } from '../../domain/entities/filter-flag.ts';
import type { FilterReason } from '../../domain/vos/filter-verdict.vo.ts';
import type { Language } from '../../domain/vos/language.vo.ts';
import type { ReviewPurpose } from '../../domain/vos/review-purpose.vo.ts';
import { type ReceivePorts, receiveEntry } from './receive-entry.ts';

export interface ReceiveDoubtfulDilemmaInput {
  readonly dilemmaId: string;
  readonly version: number;
  /** What it waits for a person for. */
  readonly purpose: ReviewPurpose;
  /** What the filter found; none in one it approved that a person always reviews. */
  readonly reasons: readonly FilterReason[];
  readonly language: Language;
  /** Who created it. */
  readonly identity: string;
  readonly flaggedAt: Date;
}

/** How another context hands Moderation a version of a dilemma of a player a person decides on. */
export interface ReceiveDoubtfulDilemma {
  execute(input: ReceiveDoubtfulDilemmaInput): Promise<void>;
}

/**
 * Moderation receives a version of a dilemma of a player a person has to decide on: it opens an
 * issue in the moderation repository, where someone of the curation team approves or rejects it.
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
