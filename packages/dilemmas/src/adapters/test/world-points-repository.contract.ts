import { describe, expect, it } from 'vitest';
import type {
  WorldPoints,
  WorldPointsRepository,
} from '../../application/ports/world-points-repository.port.ts';
import type { WorldRankingQueries } from '../../application/ports/world-ranking-queries.port.ts';

function points(identity: string, day: string, scored: number, ambience = 'classic'): WorldPoints {
  return { identity, day, ambience: ambience as WorldPoints['ambience'], points: scored };
}

/** What every WorldPointsRepository with its WorldRankingQueries must do, in memory or in PostgreSQL (ADR 0002). */
export function describeWorldPointsRepositoryContract(
  name: string,
  create: () => Promise<WorldPointsRepository & WorldRankingQueries>,
): void {
  describe(`${name} (WorldPointsRepository and WorldRankingQueries contract)`, () => {
    it('should keep the first points of a day and ambience, and find them by day', async () => {
      const repository = await create();
      await repository.keep([points('ana', '2026-12-15', 80), points('ana', '2026-12-14', 60)]);

      await repository.keep([
        points('ana', '2026-12-15', 10),
        points('ana', '2026-12-15', 40, 'spicy'),
      ]);

      expect(await repository.findOf('ana')).toEqual([
        points('ana', '2026-12-14', 60),
        points('ana', '2026-12-15', 80),
        points('ana', '2026-12-15', 40, 'spicy'),
      ]);
    });

    it('should keep nothing for an empty list', async () => {
      const repository = await create();

      await repository.keep([]);

      expect(await repository.findOf('ana')).toEqual([]);
    });

    it('should forget the points of the days before one, of everyone', async () => {
      const repository = await create();
      await repository.keep([
        points('ana', '2026-12-13', 80),
        points('bea', '2026-12-13', 70),
        points('ana', '2026-12-14', 60),
      ]);

      await repository.forgetDaysBefore('2026-12-14');

      expect(await repository.findOf('ana')).toEqual([points('ana', '2026-12-14', 60)]);
      expect(await repository.findOf('bea')).toEqual([]);
    });

    it('should forget the points of one identity only', async () => {
      const repository = await create();
      await repository.keep([points('ana', '2026-12-14', 80), points('bea', '2026-12-14', 70)]);

      await repository.forgetOf('ana');

      expect(await repository.findOf('ana')).toEqual([]);
      expect(await repository.findOf('bea')).toHaveLength(1);
    });

    it('should add up the points of each player from Monday to Sunday, and give ties the same place', async () => {
      const repository = await create();
      await repository.keep([
        points('ana', '2026-12-13', 100),
        points('ana', '2026-12-14', 80),
        points('ana', '2026-12-20', 20),
        points('bea', '2026-12-15', 100),
        points('carla', '2026-12-16', 100),
        points('dani', '2026-12-17', 50),
        points('eva', '2026-12-21', 100),
        points('fran', '2026-12-14', 100, 'spicy'),
      ]);

      const week = await repository.standings({
        ambience: 'classic',
        week: '2026-12-14',
        identity: 'dani',
        upTo: 20,
      });

      expect(week).toEqual({
        players: 4,
        first: [
          { identity: 'ana', place: 1, points: 100 },
          { identity: 'bea', place: 1, points: 100 },
          { identity: 'carla', place: 1, points: 100 },
          { identity: 'dani', place: 4, points: 50 },
        ],
        mine: { identity: 'dani', place: 4, points: 50 },
      });
    });

    it('should give the places up to a limit, and the one of the player beyond it', async () => {
      const repository = await create();
      await repository.keep([
        points('ana', '2026-12-14', 100),
        points('bea', '2026-12-14', 90),
        points('carla', '2026-12-14', 90),
        points('dani', '2026-12-14', 10),
      ]);

      const week = await repository.standings({
        ambience: 'classic',
        week: '2026-12-14',
        identity: 'dani',
        upTo: 2,
      });

      expect(week.first.map(({ identity }) => identity)).toEqual(['ana', 'bea', 'carla']);
      expect(week.mine).toEqual({ identity: 'dani', place: 4, points: 10 });
    });

    it('should give no place to a player without points that week', async () => {
      const repository = await create();
      await repository.keep([points('ana', '2026-12-14', 100)]);

      const week = await repository.standings({
        ambience: 'classic',
        week: '2026-12-21',
        identity: 'ana',
        upTo: 20,
      });

      expect(week).toEqual({ players: 0, first: [], mine: null });
    });
  });
}
