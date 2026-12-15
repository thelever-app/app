import type { GameData } from '@thelever-app/consent';
import type { ForgetDailyVotesOf, ForgetWorldRankingOf } from '@thelever-app/dilemmas/published';
import type { EraseGameData } from '@thelever-app/game/published';

/**
 * The game data of Consent are the rooms, sent games and leagues of Game, and the votes of the day
 * and the world ranking Dilemas keeps.
 */
export class GameDataInGame implements GameData {
  readonly #eraseGameData: EraseGameData;
  readonly #forgetDailyVotes: ForgetDailyVotesOf;
  readonly #forgetWorldRanking: ForgetWorldRankingOf;

  constructor(
    eraseGameData: EraseGameData,
    forgetDailyVotes: ForgetDailyVotesOf,
    forgetWorldRanking: ForgetWorldRankingOf,
  ) {
    this.#eraseGameData = eraseGameData;
    this.#forgetDailyVotes = forgetDailyVotes;
    this.#forgetWorldRanking = forgetWorldRanking;
  }

  async erase(identity: string): Promise<void> {
    await this.#eraseGameData.execute(identity);
    await this.#forgetDailyVotes.execute(identity);
    await this.#forgetWorldRanking.execute(identity);
  }
}
