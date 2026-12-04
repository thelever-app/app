import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { leagueOf } from './league-days.ts';
import { recordUsage } from './record-usage.ts';

export interface ManageLeagueMemberInput {
  readonly leagueId: string;
  /** The founder, from their verified token. */
  readonly identity: string;
  readonly memberId: string;
}

/** The founder takes a member out: they stop playing, and their answer of the day stays kept. */
export class TakeOutOfLeagueUseCase {
  readonly #leagues: LeagueRepository;
  readonly #usage: Usage;

  constructor(leagues: LeagueRepository, usage: Usage) {
    this.#leagues = leagues;
    this.#usage = usage;
  }

  async execute({ leagueId, identity, memberId }: ManageLeagueMemberInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    league.takeOut(identity, memberId);
    await this.#leagues.save(league);
    const member = league.takenOut.find(({ id }) => id === memberId);
    if (member) {
      await recordUsage(this.#usage, {
        kind: 'league-left',
        identity: member.identity,
        leagueId: league.id,
        by: 'founder',
      });
    }
  }
}
