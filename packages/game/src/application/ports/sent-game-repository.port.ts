import type { SentGame } from '../../domain/entities/sent-game.ts';

export interface SentGameRepository {
  /**
   * Saves the sent game, and keeps apart what it played of each dilemma once closed (see
   * `SentGame.dilemmaPlays`), which outlives it for the statistics and the rating of the dilemma.
   */
  save(game: SentGame): Promise<void>;
  /** The sent game, locked for the command in progress, as two devices may change it at once. */
  findById(id: string): Promise<SentGame | undefined>;
  /** The sent games where a member was claimed with that identity, or a nickname is kept for it. */
  findIdsWith(identity: string): Promise<readonly string[]>;
  /** The sent games not yet recorded as closed whose deadline ended by then. */
  findIdsDueToClose(at: Date): Promise<readonly string[]>;
  /** The sent games closed a day or more before then, which are deleted with everything they hold. */
  findIdsDueForDeletion(at: Date): Promise<readonly string[]>;
  delete(id: string): Promise<void>;
}
