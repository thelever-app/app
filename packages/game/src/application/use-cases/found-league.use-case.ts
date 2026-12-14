import { League, type LeagueAmbience } from '../../domain/entities/league.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { LinkIdGenerator } from '../../domain/ports/link-id-generator.port.ts';
import { AvatarVO } from '../../domain/vos/avatar.vo.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { recordUsage } from './record-usage.ts';

export interface FoundLeagueInput {
  /** Who founds it, from their verified token. */
  readonly identity: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  readonly name: string;
  /** The daily dilemmas it plays: the classic one, the spicy one or both. */
  readonly dailyDilemmas: readonly LeagueAmbience[];
  /** The time zone of the device of whoever founds it, whose midnight closes each day of the league. */
  readonly timeZone: string;
}

/** A player founds a league, its first member; one that plays the spicy dilemma only from 18. */
export class FoundLeagueUseCase {
  readonly #leagues: LeagueRepository;
  readonly #linkIds: LinkIdGenerator;
  readonly #ids: IdGenerator;
  readonly #clock: Clock;
  readonly #seals: SealProvider;
  readonly #usage: Usage;

  constructor(
    leagues: LeagueRepository,
    linkIds: LinkIdGenerator,
    ids: IdGenerator,
    clock: Clock,
    seals: SealProvider,
    usage: Usage,
  ) {
    this.#leagues = leagues;
    this.#linkIds = linkIds;
    this.#ids = ids;
    this.#clock = clock;
    this.#seals = seals;
    this.#usage = usage;
  }

  async execute(input: FoundLeagueInput): Promise<{ readonly leagueId: string }> {
    const { underEighteen } = await this.#seals.sealFor(input.identity);
    const league = League.found({
      id: this.#linkIds.generate(),
      name: input.name,
      dailyDilemmas: input.dailyDilemmas,
      timeZone: input.timeZone,
      founder: {
        memberId: this.#ids.generate(),
        identity: input.identity,
        nickname: input.nickname,
        avatar: new AvatarVO(input.avatar.face, input.avatar.hair, input.avatar.color),
        underEighteen,
      },
      at: this.#clock.now(),
    });
    await this.#leagues.save(league);
    await recordUsage(this.#usage, {
      kind: 'league-founded',
      identity: input.identity,
      leagueId: league.id,
      dailyDilemmas: league.dailyDilemmas,
    });
    return { leagueId: league.id };
  }
}
