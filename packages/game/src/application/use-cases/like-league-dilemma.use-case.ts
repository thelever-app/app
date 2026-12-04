import { LeagueDayNotRevealedError } from '../../domain/errors/league-day-not-revealed.error.ts';
import { NotInTheLeagueError } from '../../domain/errors/not-in-the-league.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import { closeIfDue, leagueOf } from './league-days.ts';

export interface LikeLeagueDilemmaInput {
  readonly identity: string;
  readonly leagueId: string;
  /** The day whose reveal the member sees. */
  readonly day: string;
  /** Whether they like it, or take the like back. */
  readonly liked: boolean;
}

/** In the reveal of a day of their league, a member likes its dilemma, or takes it back. */
export class LikeLeagueDilemmaUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;
  readonly #likes: DilemmaLikes;
  readonly #seals: SealProvider;
  readonly #clock: Clock;

  constructor(
    leagues: LeagueRepository,
    days: LeagueDayRepository,
    likes: DilemmaLikes,
    seals: SealProvider,
    clock: Clock,
  ) {
    this.#leagues = leagues;
    this.#days = days;
    this.#likes = likes;
    this.#seals = seals;
    this.#clock = clock;
  }

  async execute({ identity, leagueId, day, liked }: LikeLeagueDilemmaInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    if (!league.memberOf(identity)) throw new NotInTheLeagueError(identity);
    const at = this.#clock.now();
    const kept = await this.#days.find(league.id, day);
    if (kept && closeIfDue(kept, league, at)) await this.#days.save(kept);
    if (!kept || kept.closedAt === null || kept.answeredMemberIds.length === 0) {
      throw new LeagueDayNotRevealedError(day);
    }
    const { dilemmaId } = kept.dilemma;
    if (!liked) {
      await this.#likes.unlike(identity, dilemmaId);
      return;
    }
    await this.#likes.like({
      identity,
      dilemmaId,
      seal: await this.#seals.sealFor(identity),
      at,
    });
  }
}
