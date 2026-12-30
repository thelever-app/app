import { describeResearchRecords } from '../../test/research-records.contract.ts';
import { InMemoryResearchRecords } from '../in-memory-research-records.ts';

describeResearchRecords('InMemoryResearchRecords', async () => {
  const records = new InMemoryResearchRecords();
  return { records, eventsKept: async () => records.all.map(({ event }) => event) };
});
