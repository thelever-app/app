import type { WorldNicknameRepository } from '../ports/world-nickname-repository.port.ts';
import type { WorldPointsRepository } from '../ports/world-points-repository.port.ts';

/**
 * Takes out of the world ranking an identity that withdraws the game consent: its world points
 * and its world nickname.
 */
export class ForgetWorldRankingOfUseCase {
  readonly #points: WorldPointsRepository;
  readonly #nicknames: WorldNicknameRepository;

  constructor(points: WorldPointsRepository, nicknames: WorldNicknameRepository) {
    this.#points = points;
    this.#nicknames = nicknames;
  }

  async execute(identity: string): Promise<void> {
    await this.#points.forgetOf(identity);
    await this.#nicknames.forgetOf(identity);
  }
}

/** Takes an identity out of the world ranking. */
export type ForgetWorldRankingOf = Pick<ForgetWorldRankingOfUseCase, 'execute'>;
