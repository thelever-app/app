import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { leagueOf } from './league-days.ts';
import { recordUsage } from './record-usage.ts';
import type { ManageLeagueMemberInput } from './take-out-of-league.use-case.ts';

/** The founder brings back a member they took out, with their nickname and their points. */
export class BringBackToLeagueUseCase {
  readonly #leagues: LeagueRepository;
  readonly #usage: Usage;

  constructor(leagues: LeagueRepository, usage: Usage) {
    this.#leagues = leagues;
    this.#usage = usage;
  }

  async execute({ leagueId, identity, memberId }: ManageLeagueMemberInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    league.bringBack(identity, memberId);
    await this.#leagues.save(league);
    const member = league.members.find(({ id }) => id === memberId);
    if (member) {
      await recordUsage(this.#usage, {
        kind: 'league-joined',
        identity: member.identity,
        leagueId: league.id,
      });
    }
  }
}
