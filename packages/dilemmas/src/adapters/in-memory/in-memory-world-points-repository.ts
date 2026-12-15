import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';
import { lastDayOf } from '../../domain/services/world-week.ts';
import type {
  WorldPoints,
  WorldPointsRepository,
} from '../../application/ports/world-points-repository.port.ts';
import type {
  WorldRankingQueries,
  WorldStanding,
} from '../../application/ports/world-ranking-queries.port.ts';

export class InMemoryWorldPointsRepository implements WorldPointsRepository, WorldRankingQueries {
  readonly #points = new Map<string, WorldPoints>();

  async keep(points: readonly WorldPoints[]): Promise<void> {
    for (const each of points) {
      const key = keyOf(each.identity, each.day, each.ambience);
      if (!this.#points.has(key)) this.#points.set(key, { ...each });
    }
  }

  async findOf(identity: string): Promise<WorldPoints[]> {
    return [...this.#points.values()]
      .filter((points) => points.identity === identity)
      .sort((a, b) => a.day.localeCompare(b.day) || a.ambience.localeCompare(b.ambience))
      .map((points) => ({ ...points }));
  }

  async forgetDaysBefore(day: string): Promise<void> {
    for (const [key, points] of this.#points) if (points.day < day) this.#points.delete(key);
  }

  async forgetOf(identity: string): Promise<void> {
    for (const [key, points] of this.#points) {
      if (points.identity === identity) this.#points.delete(key);
    }
  }

  async standings({
    ambience,
    week,
    identity,
    upTo,
  }: {
    readonly ambience: DailyAmbience;
    readonly week: string;
    readonly identity: string;
    readonly upTo: number;
  }): Promise<{
    readonly players: number;
    readonly first: readonly WorldStanding[];
    readonly mine: WorldStanding | null;
  }> {
    const last = lastDayOf(week);
    const totals = new Map<string, number>();
    for (const points of this.#points.values()) {
      if (points.ambience !== ambience || points.day < week || points.day > last) continue;
      totals.set(points.identity, (totals.get(points.identity) ?? 0) + points.points);
    }
    const standings = [...totals]
      .map(([who, points]) => ({
        identity: who,
        points,
        place: 1 + [...totals.values()].filter((other) => other > points).length,
      }))
      .sort((a, b) => a.place - b.place || a.identity.localeCompare(b.identity));
    return {
      players: standings.length,
      first: standings.filter(({ place }) => place <= upTo),
      mine: standings.find((standing) => standing.identity === identity) ?? null,
    };
  }

  /** Every world points it keeps, for the tests to see. */
  all(): readonly WorldPoints[] {
    return [...this.#points.values()].map((points) => ({ ...points }));
  }
}

function keyOf(identity: string, day: string, ambience: DailyAmbience): string {
  return JSON.stringify([identity, day, ambience]);
}
