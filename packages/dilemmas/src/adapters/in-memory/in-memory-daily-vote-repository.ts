import type { DailyAmbience } from '../../domain/services/daily-dilemma.ts';
import type {
  DailyVote,
  DailyVoteRepository,
} from '../../application/ports/daily-vote-repository.port.ts';

export class InMemoryDailyVoteRepository implements DailyVoteRepository {
  readonly #votes = new Map<string, DailyVote>();

  async save(vote: DailyVote): Promise<void> {
    const key = keyOf(vote.identity, vote.dilemmaId, vote.version);
    const kept = this.#votes.get(key);
    const sameDay = kept?.day === vote.day;
    this.#votes.set(
      key,
      copyOf({
        ...vote,
        worldPrediction:
          sameDay && vote.worldPrediction === null ? kept.worldPrediction : vote.worldPrediction,
        worldSeen: (sameDay && kept.worldSeen) || vote.worldSeen,
      }),
    );
  }

  async find(identity: string, dilemmaId: string, version: number): Promise<DailyVote | undefined> {
    const vote = this.#votes.get(keyOf(identity, dilemmaId, version));
    return vote && copyOf(vote);
  }

  async findOf(identity: string): Promise<DailyVote[]> {
    return [...this.#votes.values()]
      .filter((vote) => vote.identity === identity)
      .sort((a, b) => a.day.localeCompare(b.day))
      .map(copyOf);
  }

  async findOfDay(day: string, ambience: DailyAmbience): Promise<DailyVote[]> {
    return [...this.#votes.values()]
      .filter((vote) => vote.day === day && vote.ambience === ambience)
      .map(copyOf);
  }

  async forgetKeptUntilBefore(at: Date): Promise<number> {
    let forgotten = 0;
    for (const [key, vote] of this.#votes) {
      if (vote.keptUntil.getTime() < at.getTime()) {
        this.#votes.delete(key);
        forgotten++;
      }
    }
    return forgotten;
  }

  async forgetOf(identity: string): Promise<void> {
    for (const [key, vote] of this.#votes) if (vote.identity === identity) this.#votes.delete(key);
  }

  /** Every vote it keeps, for the tests to see. */
  votes(): readonly DailyVote[] {
    return [...this.#votes.values()].map(copyOf);
  }
}

function keyOf(identity: string, dilemmaId: string, version: number): string {
  return JSON.stringify([identity, dilemmaId, version]);
}

function copyOf(vote: DailyVote): DailyVote {
  return { ...vote, keptUntil: new Date(vote.keptUntil) };
}
