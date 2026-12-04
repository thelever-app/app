import type { LeagueRepository } from '../../application/ports/league-repository.port.ts';
import { League, type LeagueSnapshot } from '../../domain/entities/league.ts';
import type { InMemoryLeagueDayRepository } from './in-memory-league-day-repository.ts';

/** Stores snapshots, not the leagues themselves, so changes that were not saved are lost like in a database. */
export class InMemoryLeagueRepository implements LeagueRepository {
  readonly #snapshots = new Map<string, LeagueSnapshot>();
  readonly #days: InMemoryLeagueDayRepository | undefined;

  /** With the days of the leagues, which go with them as in the database. */
  constructor(days?: InMemoryLeagueDayRepository) {
    this.#days = days;
  }

  async save(league: League): Promise<void> {
    this.#snapshots.set(league.id, league.toSnapshot());
  }

  async findById(id: string): Promise<League | undefined> {
    const snapshot = this.#snapshots.get(id);
    return snapshot && League.fromSnapshot(snapshot);
  }

  async findIdsWith(identity: string): Promise<readonly string[]> {
    return [...this.#snapshots.values()]
      .filter(({ members }) => members.some((member) => member.identity === identity))
      .map(({ id }) => id);
  }

  async findAllIds(): Promise<readonly string[]> {
    return [...this.#snapshots.keys()];
  }

  async delete(id: string): Promise<void> {
    this.#snapshots.delete(id);
    this.#days?.forgetLeague(id);
  }
}
