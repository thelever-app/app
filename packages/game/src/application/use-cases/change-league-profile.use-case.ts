import { AvatarVO } from '../../domain/vos/avatar.vo.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';
import { leagueOf } from './league-days.ts';

export interface ChangeLeagueProfileInput {
  readonly leagueId: string;
  /** The member, from their verified token. */
  readonly identity: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
}

/** A member changes the nickname and the avatar the league knows them by. */
export class ChangeLeagueProfileUseCase {
  readonly #leagues: LeagueRepository;

  constructor(leagues: LeagueRepository) {
    this.#leagues = leagues;
  }

  async execute({ leagueId, identity, nickname, avatar }: ChangeLeagueProfileInput): Promise<void> {
    const league = await leagueOf(this.#leagues, leagueId);
    league.changeProfile(identity, {
      nickname,
      avatar: new AvatarVO(avatar.face, avatar.hair, avatar.color),
    });
    await this.#leagues.save(league);
  }
}
