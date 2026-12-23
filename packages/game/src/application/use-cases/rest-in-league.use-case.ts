import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { leagueOf } from './league-days.ts';

/**
 * A member rests in the league (glossary, «Descansar»): nobody waits for them nor predicts them, and
 * they keep their points, until they answer a dilemma there.
 */
export class RestInLeagueUseCase {
  readonly #leagues: LeagueRepository;

  constructor(leagues: LeagueRepository) {
    this.#leagues = leagues;
  }

  async execute({
    leagueId,
    identity,
  }: {
    readonly leagueId: string;
    readonly identity: string;
  }): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    league.rest(identity);
    await this.#leagues.save(league);
  }
}
