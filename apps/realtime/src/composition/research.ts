import {
  FindResearchIdUseCase,
  type ResearchConsentRepository,
  TakeOutOfTheDatasetUseCase,
} from '@thelever-app/consent';
import { type FirstAccessRepository, WasAdultOnUseCase } from '@thelever-app/identity';
import { ResearchDatasetInResearch } from '@thelever-app/integrations/consent';
import {
  PlayedLeagueDaysInResearch,
  PlayedRoomsInResearch,
  PlayedSentGamesInResearch,
} from '@thelever-app/integrations/game';
import { ContributorsInConsentAndIdentity } from '@thelever-app/integrations/research';
import {
  ContributeGamesUseCase,
  ContributeVoteAloneUseCase,
  DeleteOldResearchRecordsUseCase,
  DeleteResearchRecordsUseCase,
  type GateLog,
  type ResearchRecords,
} from '@thelever-app/research';
import { randomUUID } from 'node:crypto';
import type { RunCommand } from '../rooms/run-command.ts';

/** Where the consents, the ages and the dataset are kept, wherever the server and the jobs run. */
export interface ResearchDependencies {
  readonly firstAccesses: FirstAccessRepository;
  readonly researchConsents: ResearchConsentRepository;
  readonly researchRecords: ResearchRecords;
  readonly gateLog: GateLog;
  readonly clock: { now(): Date };
}

function contributorsOf({ firstAccesses, researchConsents }: ResearchDependencies) {
  return new ContributorsInConsentAndIdentity(
    new FindResearchIdUseCase(researchConsents),
    new WasAdultOnUseCase(firstAccesses),
  );
}

/** What takes a vote given alone to the consent gate, as the room server does. */
export function contributeVoteAloneOf(
  dependencies: ResearchDependencies,
): ContributeVoteAloneUseCase {
  const { researchRecords, gateLog, clock } = dependencies;
  return new ContributeVoteAloneUseCase(
    contributorsOf(dependencies),
    researchRecords,
    gateLog,
    clock,
  );
}

/** What the job that deletes the game data does with the dataset. */
export interface DatasetUseCases {
  /** Where Game leaves what was played before deleting it: the consent gate. */
  readonly playedRooms: PlayedRoomsInResearch;
  readonly playedSentGames: PlayedSentGamesInResearch;
  readonly playedLeagueDays: PlayedLeagueDaysInResearch;
  readonly takeOutOfTheDataset: TakeOutOfTheDatasetUseCase;
  readonly deleteOldResearchRecords: DeleteOldResearchRecordsUseCase;
}

export function datasetUseCases(
  dependencies: ResearchDependencies,
  runCommand: RunCommand,
): DatasetUseCases {
  const { researchConsents, researchRecords, gateLog, clock } = dependencies;
  const contributeGames = new ContributeGamesUseCase(
    contributorsOf(dependencies),
    researchRecords,
    gateLog,
    { next: () => randomUUID() },
    clock,
  );
  return {
    playedRooms: new PlayedRoomsInResearch(contributeGames),
    playedSentGames: new PlayedSentGamesInResearch(contributeGames),
    playedLeagueDays: new PlayedLeagueDaysInResearch(contributeGames),
    takeOutOfTheDataset: new TakeOutOfTheDatasetUseCase(
      researchConsents,
      new ResearchDatasetInResearch(new DeleteResearchRecordsUseCase(researchRecords)),
      runCommand,
    ),
    deleteOldResearchRecords: new DeleteOldResearchRecordsUseCase(researchRecords, clock),
  };
}
