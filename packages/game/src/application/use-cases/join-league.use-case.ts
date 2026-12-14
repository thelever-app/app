import type { Clock } from '../../domain/ports/clock.port.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import { AvatarVO } from '../../domain/vos/avatar.vo.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { recordUsage } from './record-usage.ts';
import { leagueOf } from './league-days.ts';

export interface JoinLeagueInput {
  readonly leagueId: string;
  readonly identity: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
}

/** Whoever opens the link of a league joins it with a nickname of their own. */
export class JoinLeagueUseCase {
  readonly #leagues: LeagueRepository;
  readonly #ids: IdGenerator;
  readonly #clock: Clock;
  readonly #seals: SealProvider;
  readonly #usage: Usage;

  constructor(
    leagues: LeagueRepository,
    ids: IdGenerator,
    clock: Clock,
    seals: SealProvider,
    usage: Usage,
  ) {
    this.#leagues = leagues;
    this.#ids = ids;
    this.#clock = clock;
    this.#seals = seals;
    this.#usage = usage;
  }

  async execute({ leagueId, identity, nickname, avatar }: JoinLeagueInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    const { underEighteen } = await this.#seals.sealFor(identity);
    league.join({
      memberId: this.#ids.generate(),
      identity,
      nickname,
      avatar: new AvatarVO(avatar.face, avatar.hair, avatar.color),
      underEighteen,
      at: this.#clock.now(),
    });
    await this.#leagues.save(league);
    await recordUsage(this.#usage, { kind: 'league-joined', identity, leagueId: league.id });
  }
}
