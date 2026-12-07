import type { LeagueDayRepository } from '../../application/ports/league-day-repository.port.ts';
import { LEAGUE_AMBIENCES, type LeagueAmbience } from '../../domain/entities/league.ts';
import { LeagueDay, type LeagueDaySnapshot } from '../../domain/entities/league-day.ts';

/** Stores snapshots, not the days themselves, so changes that were not saved are lost like in a database. */
export class InMemoryLeagueDayRepository implements LeagueDayRepository {
  readonly #snapshots = new Map<string, LeagueDaySnapshot>();

  async save(day: LeagueDay): Promise<void> {
    this.#snapshots.set(keyOf(day.leagueId, day.day, day.ambience), day.toSnapshot());
  }

  async find(
    leagueId: string,
    day: string,
    ambience: LeagueAmbience,
  ): Promise<LeagueDay | undefined> {
    const snapshot = this.#snapshots.get(keyOf(leagueId, day, ambience));
    return snapshot && LeagueDay.fromSnapshot(snapshot);
  }

  async findBetween(leagueId: string, from: string, to: string): Promise<LeagueDay[]> {
    return [...this.#snapshots.values()]
      .filter(
        (snapshot) => snapshot.leagueId === leagueId && snapshot.day >= from && snapshot.day <= to,
      )
      .sort(
        (a, b) =>
          a.day.localeCompare(b.day) ||
          LEAGUE_AMBIENCES.indexOf(a.ambience) - LEAGUE_AMBIENCES.indexOf(b.ambience),
      )
      .map((snapshot) => LeagueDay.fromSnapshot(snapshot));
  }

  /** Forgets every day of the league, which goes with it. */
  forgetLeague(leagueId: string): void {
    for (const [key, snapshot] of this.#snapshots) {
      if (snapshot.leagueId === leagueId) this.#snapshots.delete(key);
    }
  }

  async deleteBefore(leagueId: string, day: string): Promise<void> {
    for (const [key, snapshot] of this.#snapshots) {
      if (snapshot.leagueId === leagueId && snapshot.day < day) this.#snapshots.delete(key);
    }
  }
}

function keyOf(leagueId: string, day: string, ambience: LeagueAmbience): string {
  return JSON.stringify([leagueId, day, ambience]);
}
