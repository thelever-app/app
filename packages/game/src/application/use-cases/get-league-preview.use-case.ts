import { MAXIMUM_LEAGUE_MEMBERS, type LeagueAmbience } from '../../domain/entities/league.ts';
import { AdultsOnlyLeagueError } from '../../domain/errors/adults-only-league.error.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import { leagueOf } from './league-days.ts';

export interface LeaguePreview {
  readonly leagueId: string;
  readonly name: string;
  /** The daily dilemmas it plays, classic first. */
  readonly dailyDilemmas: readonly LeagueAmbience[];
  /** The nickname of whoever manages it, who took out whoever was taken out. */
  readonly founder: string;
  readonly members: readonly {
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  }[];
  /** Whether it has the most members a league takes. */
  readonly full: boolean;
  /** Whether the device is already a member, and then goes straight in. */
  readonly member: boolean;
  /** Whether the founder took the device out, which cannot come back by the link. */
  readonly takenOut: boolean;
}

/**
 * What whoever opens the link of a league sees before joining it: its name, the daily dilemmas it plays and its
 * members. Nobody under 18 sees those of a Spicy league: AdultsOnlyLeagueError.
 */
export class GetLeaguePreviewUseCase {
  readonly #leagues: LeagueRepository;
  readonly #seals: SealProvider;

  constructor(leagues: LeagueRepository, seals: SealProvider) {
    this.#leagues = leagues;
    this.#seals = seals;
  }

  async execute({
    leagueId,
    identity,
  }: {
    readonly leagueId: string;
    readonly identity: string;
  }): Promise<LeaguePreview> {
    const league = await leagueOf(this.#leagues, leagueId);
    const { underEighteen } = await this.#seals.sealFor(identity);
    if (league.plays('spicy') && underEighteen) throw new AdultsOnlyLeagueError(league.id);
    return {
      leagueId: league.id,
      name: league.name,
      dailyDilemmas: league.dailyDilemmas,
      founder: league.members.find(({ id }) => id === league.founderId)!.nickname,
      members: league.members.map(({ nickname, avatar }) => ({ nickname, avatar })),
      full: league.members.length >= MAXIMUM_LEAGUE_MEMBERS,
      member: league.memberOf(identity) !== null,
      takenOut: league.wasTakenOut(identity),
    };
  }
}
