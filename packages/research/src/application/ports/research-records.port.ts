import type { ResearchEvent } from '@thelever-app/events';

/** A research record: an event of the dataset and the day it entered it. */
export interface ResearchRecord {
  readonly event: ResearchEvent;
  readonly enteredOn: string;
}

/**
 * Where the dataset is kept. It only grows: what is in it never changes, and it only loses what a
 * player takes out and what has been there too long.
 */
export interface ResearchRecords {
  add(records: readonly ResearchRecord[]): Promise<void>;
  /** Everything a player did, the oldest first, by their research ids. */
  ofPlayer(researchIds: readonly string[]): Promise<readonly ResearchRecord[]>;
  /**
   * Takes a player out: what they did and what others predicted or reacted about them. Where their
   * name took a gap, it stays as that of a member of the group outside the dataset; and a game
   * nobody is left in goes too.
   */
  deletePlayer(researchId: string): Promise<void>;
  /** Deletes what entered before that day; how many records. */
  deleteEnteredBefore(day: string): Promise<number>;
}
