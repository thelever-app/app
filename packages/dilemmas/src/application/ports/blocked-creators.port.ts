import type { Rejection } from '../../domain/entities/dilemma.ts';

/**
 * The players the curation team blocked from creating dilemmas, with the statement of reasons each
 * one reads. A blocked player still plays, and their public dilemmas stay in the catalog.
 */
export interface BlockedCreators {
  /** Why that player is blocked, if they are. */
  find(identity: string): Promise<Rejection | undefined>;
  /** Blocks them; a later block replaces the reasons of an earlier one. */
  block(identity: string, reasons: Rejection): Promise<void>;
  /** Nothing if they are not blocked. */
  unblock(identity: string): Promise<void>;
}
