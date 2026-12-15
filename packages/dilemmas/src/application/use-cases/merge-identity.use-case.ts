import type { DailyReminderRepository } from '../ports/daily-reminder-repository.port.ts';
import type { DailyVoteRepository } from '../ports/daily-vote-repository.port.ts';
import type { WorldNicknameRepository } from '../ports/world-nickname-repository.port.ts';
import type { WorldPointsRepository } from '../ports/world-points-repository.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';

/** How another context passes to an account what a device had in this one. */
export interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/**
 * A device signs in to an account: the account keeps the daily votes and the marks of the votes
 * alone of the device. Where both voted the same dilemma, the vote of the account stays; that of
 * the device was already counted in the world result, and stays counted. The daily reminder of the
 * device passes to the account if it is on, or if the account has none. The account keeps its own
 * world points of a day, and takes those of the device it has not, and the world nickname of the
 * device if it has none.
 */
export class MergeIdentityUseCase implements MergeIdentity {
  readonly #worldResults: WorldResultRepository;
  readonly #dailyVotes: DailyVoteRepository;
  readonly #reminders: DailyReminderRepository;
  readonly #worldPoints: WorldPointsRepository;
  readonly #worldNicknames: WorldNicknameRepository;

  constructor(
    worldResults: WorldResultRepository,
    dailyVotes: DailyVoteRepository,
    reminders: DailyReminderRepository,
    worldPoints: WorldPointsRepository,
    worldNicknames: WorldNicknameRepository,
  ) {
    this.#worldResults = worldResults;
    this.#dailyVotes = dailyVotes;
    this.#reminders = reminders;
    this.#worldPoints = worldPoints;
    this.#worldNicknames = worldNicknames;
  }

  async execute({ from, into }: { from: string; into: string }): Promise<void> {
    for (const vote of await this.#dailyVotes.findOf(from)) {
      const own = await this.#dailyVotes.find(into, vote.dilemmaId, vote.version);
      if (!own) await this.#dailyVotes.save({ ...vote, identity: into });
    }
    await this.#dailyVotes.forgetOf(from);
    await this.#worldResults.moveReceipts(from, into);
    const device = await this.#reminders.find(from);
    if (device && (device.isOn || !(await this.#reminders.find(into)))) {
      await this.#reminders.save(device.of(into));
    }
    await this.#reminders.forget(from);
    await this.#worldPoints.keep(
      (await this.#worldPoints.findOf(from)).map((points) => ({ ...points, identity: into })),
    );
    await this.#worldPoints.forgetOf(from);
    const nickname = await this.#worldNicknames.findOf(from);
    await this.#worldNicknames.forgetOf(from);
    if (nickname && !(await this.#worldNicknames.findOf(into))) {
      await this.#worldNicknames.save(nickname.of(into));
    }
  }
}
