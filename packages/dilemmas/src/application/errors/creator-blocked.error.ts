import type { Rejection } from '../../domain/entities/dilemma.ts';

/** The curation team blocked the player: they cannot create, change nor publish dilemmas. */
export class CreatorBlockedError extends Error {
  readonly reasons: Rejection;

  constructor(reasons: Rejection) {
    super('the curation team blocked this creator');
    this.name = 'CreatorBlockedError';
    this.reasons = reasons;
  }
}
