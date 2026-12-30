import { ResearchEvent } from '@thelever-app/events';
import type {
  ResearchRecord,
  ResearchRecords,
} from '../../application/ports/research-records.port.ts';

/** The dataset in memory, for the tests: like the one in PostgreSQL, it takes only valid events. */
export class InMemoryResearchRecords implements ResearchRecords {
  #records: ResearchRecord[] = [];

  /** Everything in the dataset, in the order it entered. */
  get all(): readonly ResearchRecord[] {
    return [...this.#records];
  }

  async add(records: readonly ResearchRecord[]): Promise<void> {
    const parsed = records.map(({ event, enteredOn }) => ({
      event: ResearchEvent.parse(event),
      enteredOn,
    }));
    this.#records.push(...parsed);
  }

  async ofPlayer(researchIds: readonly string[]): Promise<readonly ResearchRecord[]> {
    return this.#records.filter(
      ({ event }) => 'researchId' in event && researchIds.includes(event.researchId),
    );
  }

  async deletePlayer(researchId: string): Promise<void> {
    this.#records = this.#records
      .filter(({ event }) => !isOf(event, researchId) && !isAbout(event, researchId))
      .map((record) => withoutTheirGap(record, researchId));
    const withPlayers = new Set(
      this.#records.flatMap(({ event }) =>
        'researchId' in event && 'game' in event ? [event.game] : [],
      ),
    );
    this.#records = this.#records.filter(
      ({ event }) => 'researchId' in event || withPlayers.has(event.game),
    );
  }

  async deleteEnteredBefore(day: string): Promise<number> {
    const before = this.#records.length;
    this.#records = this.#records.filter(({ enteredOn }) => enteredOn >= day);
    return before - this.#records.length;
  }
}

function isOf(event: ResearchEvent, researchId: string): boolean {
  return 'researchId' in event && event.researchId === researchId;
}

function isAbout(event: ResearchEvent, researchId: string): boolean {
  if (event.kind === 'prediction-made') {
    return event.prediction.of === 'vote' && event.prediction.about === researchId;
  }
  return event.kind === 'reaction-made' && event.to.kind === 'vote' && event.to.of === researchId;
}

function withoutTheirGap(record: ResearchRecord, researchId: string): ResearchRecord {
  const { event } = record;
  if (event.kind !== 'dilemma-played' || event.gap?.researchId !== researchId) return record;
  return { ...record, event: { ...event, gap: { researchId: null } } };
}
