import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { leagueOf } from './league-days.ts';
import { recordUsage } from './record-usage.ts';

/** A member told the league who is missing today: only the product analytics keep it. */
export class RecordLeagueReminderUseCase {
  readonly #leagues: LeagueRepository;
  readonly #usage: Usage;

  constructor(leagues: LeagueRepository, usage: Usage) {
    this.#leagues = leagues;
    this.#usage = usage;
  }

  async execute({
    leagueId,
    identity,
  }: {
    readonly leagueId: string;
    readonly identity: string;
  }): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    if (!league.memberOf(identity)) throw new NotInTheLeagueError(identity);
    await recordUsage(this.#usage, { kind: 'league-reminded', identity, leagueId: league.id });
  }
}
