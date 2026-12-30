import { describe, expect, it } from 'vitest';
import { InMemoryResearchConsentRepository } from '../../../adapters/in-memory/in-memory-research-consent-repository.ts';
import { ResearchConsent } from '../../../domain/entities/research-consent.ts';
import {
  FindResearchIdUseCase,
  ListResearchIdsUseCase,
} from '../../use-cases/find-research-id.use-case.ts';
import { TakeOutOfTheDatasetUseCase } from '../../use-cases/take-out-of-the-dataset.use-case.ts';

const NOW = new Date('2026-12-30T10:00:00Z');
const CURRENT = { research: 2, 'commercial-licence': 1 };

async function arrange() {
  const repository = new InMemoryResearchConsentRepository();
  const given = ResearchConsent.unanswered('TestAnaIdentity');
  given.giveResearch(2, 'TestAnaResearchId', CURRENT, NOW);
  const withdrawn = ResearchConsent.unanswered('TestLuisIdentity');
  withdrawn.giveResearch(2, 'TestLuisOldResearchId', CURRENT, NOW);
  withdrawn.withdrawResearch(NOW);
  const givenAgain = ResearchConsent.unanswered('TestMartaIdentity');
  givenAgain.giveResearch(2, 'TestMartaOldResearchId', CURRENT, NOW);
  givenAgain.withdrawResearch(NOW);
  givenAgain.giveResearch(2, 'TestMartaResearchId', CURRENT, NOW);
  for (const consent of [given, withdrawn, givenAgain]) await repository.save(consent);
  return { repository };
}

describe('The research ids', () => {
  it('should give the id and the version only while the research consent stands', async () => {
    const find = new FindResearchIdUseCase((await arrange()).repository);

    expect(await find.execute('TestAnaIdentity')).toEqual({
      researchId: 'TestAnaResearchId',
      version: 2,
    });
    expect(await find.execute('TestLuisIdentity')).toBeUndefined();
    expect(await find.execute('TestStrangerIdentity')).toBeUndefined();
  });

  it('should list also the retired ones, whose records are still to delete', async () => {
    const list = new ListResearchIdsUseCase((await arrange()).repository);

    expect(await list.execute('TestMartaIdentity')).toEqual([
      'TestMartaResearchId',
      'TestMartaOldResearchId',
    ]);
    expect(await list.execute('TestStrangerIdentity')).toEqual([]);
  });

  it('should delete the records of the retired ones and forget them, and leave the rest', async () => {
    const { repository } = await arrange();
    const takenOut: string[] = [];
    const takeOut = new TakeOutOfTheDatasetUseCase(repository, {
      takeOut: async (researchId) => void takenOut.push(researchId),
    });

    const first = await takeOut.execute();
    const second = await takeOut.execute();

    expect(takenOut.sort()).toEqual(['TestLuisOldResearchId', 'TestMartaOldResearchId']);
    expect([first, second]).toEqual([{ takenOut: 2 }, { takenOut: 0 }]);
    const list = new ListResearchIdsUseCase(repository);
    expect(await list.execute('TestLuisIdentity')).toEqual([]);
    expect(await list.execute('TestMartaIdentity')).toEqual(['TestMartaResearchId']);
  });

  it('should keep the id it could not delete the records of, take out the others and fail', async () => {
    const { repository } = await arrange();
    const takenOut: string[] = [];
    const takeOut = new TakeOutOfTheDatasetUseCase(repository, {
      takeOut: async (researchId) => {
        if (researchId === 'TestLuisOldResearchId') throw new Error('The database is gone');
        takenOut.push(researchId);
      },
    });

    await expect(takeOut.execute()).rejects.toThrow(AggregateError);

    expect(takenOut).toEqual(['TestMartaOldResearchId']);
    expect(await new ListResearchIdsUseCase(repository).execute('TestLuisIdentity')).toEqual([
      'TestLuisOldResearchId',
    ]);
  });
});
