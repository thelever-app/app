import type { Rejection } from '../../domain/entities/dilemma.ts';
import type { BlockedCreators } from '../ports/blocked-creators.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

/** How another context blocks who created a dilemma. */
export interface BlockCreatorOf {
  /** Who it blocked; null if nobody is left to block: the curation team, or a player who left. */
  execute(input: {
    readonly dilemmaId: string;
    readonly reasons: Rejection;
  }): Promise<string | null>;
}

/** How another context lets a blocked creator create again. */
export interface UnblockCreator {
  execute(identity: string): Promise<void>;
}

/**
 * The curation team blocks the creator of a dilemma: they cannot create, change nor publish any,
 * but they still play, and their public dilemmas stay in the catalog.
 */
export class BlockCreatorOfUseCase implements BlockCreatorOf {
  readonly #repository: DilemmaRepository;
  readonly #blockedCreators: BlockedCreators;

  constructor(repository: DilemmaRepository, blockedCreators: BlockedCreators) {
    this.#repository = repository;
    this.#blockedCreators = blockedCreators;
  }

  async execute({
    dilemmaId,
    reasons,
  }: {
    readonly dilemmaId: string;
    readonly reasons: Rejection;
  }): Promise<string | null> {
    const creator = (await this.#repository.findById(dilemmaId))?.creator;
    if (creator?.type !== 'player') return null;
    await this.#blockedCreators.block(creator.identity, reasons);
    return creator.identity;
  }
}

export class UnblockCreatorUseCase implements UnblockCreator {
  readonly #blockedCreators: BlockedCreators;

  constructor(blockedCreators: BlockedCreators) {
    this.#blockedCreators = blockedCreators;
  }

  async execute(identity: string): Promise<void> {
    await this.#blockedCreators.unblock(identity);
  }
}

/** Whether the curation team blocked a player, and why, in the language of their app. */
export class GetCreatorBlockUseCase {
  readonly #blockedCreators: BlockedCreators;

  constructor(blockedCreators: BlockedCreators) {
    this.#blockedCreators = blockedCreators;
  }

  async execute(identity: string): Promise<Rejection | null> {
    return (await this.#blockedCreators.find(identity)) ?? null;
  }
}
