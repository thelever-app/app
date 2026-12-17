import type { Clock } from '../ports/clock.port.ts';
import type { DailyRequests } from '../ports/daily-requests.port.ts';

/**
 * Forgets what each player asked the automatic filter on the days before today (UTC): the daily
 * limit only counts today. How many players and kinds it forgot.
 */
export class ForgetPastDailyRequestsUseCase {
  readonly #requests: DailyRequests;
  readonly #clock: Clock;

  constructor(requests: DailyRequests, clock: Clock) {
    this.#requests = requests;
    this.#clock = clock;
  }

  async execute(): Promise<{ readonly forgotten: number }> {
    const today = this.#clock.now().toISOString().slice(0, 10);
    return { forgotten: await this.#requests.forgetBefore(today) };
  }
}
