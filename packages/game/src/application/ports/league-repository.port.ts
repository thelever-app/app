import type { League } from '../../domain/entities/league.ts';

export interface LeagueRepository {
  save(league: League): Promise<void>;
  /** The league, locked for the command in progress, as two devices may change it at once. */
  findById(id: string): Promise<League | undefined>;
  /** The leagues where that identity is a member, or was taken out. */
  findIdsWith(identity: string): Promise<readonly string[]>;
  /** Every league, for the sweep that forgets what is no longer kept. */
  findAllIds(): Promise<readonly string[]>;
  /** Deletes it with its days. */
  delete(id: string): Promise<void>;
}
