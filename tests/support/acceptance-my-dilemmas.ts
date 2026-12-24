import {
  ApproveDilemmaVersionUseCase,
  BlockCreatorOfUseCase,
  type BlockedCreators,
  CancelPublicationUseCase,
  type Clock,
  CorrectTranslationUseCase,
  type DailyRequests,
  DeleteDilemmaUseCase,
  type DilemmaRepository,
  DiscardDilemmaChangesUseCase,
  EvaluateExplorationUseCase,
  type ExplorationRules,
  ExpiringRecentReviews,
  FindDilemmaFamilyUseCase,
  FindDilemmaOfReferenceUseCase,
  GetCreatorBlockUseCase,
  GetDilemmasUseCase,
  GetMyDilemmaUseCase,
  type IdGenerator,
  ListMyDilemmasUseCase,
  MakeDilemmaPrivateUseCase,
  ModerateDilemmaUseCase,
  PreviewDilemmaUseCase,
  PublishDilemmaUseCase,
  RejectDilemmaVersionUseCase,
  SaveDilemmaUseCase,
  type Translator,
  UnblockCreatorUseCase,
  type WorldResultRepository,
} from '@thelever-app/dilemmas';
import {
  AnyDilemmaInPlayUseCase,
  type Clock as GameClock,
  CountDilemmaPlaysUseCase,
  CountLikesAndAnswersUseCase,
  type DilemmaLikes,
  ExportLikesUseCase,
  EmptyRoundsWithUseCase,
  type GameRepository,
  type PlayerNotifier,
  type DilemmaPlayQueries,
  type RoomRepository,
} from '@thelever-app/game';
import {
  GamePlayedDilemmas,
  GamePrivateDilemmaRounds,
  ModerationDilemmaReviewer,
  ModerationDoubtfulDilemmas,
  ModerationReportedDilemmas,
} from '@thelever-app/integrations/dilemmas';
import { CatalogDilemmasForModeration } from '@thelever-app/integrations/moderation';
import {
  AnyDilemmaReportedUseCase,
  type DilemmaFilter,
  type IdGenerator as ModerationIdGenerator,
  type IssueRepository,
  type Outbox,
  ReceiveDoubtfulDilemmaUseCase,
  ReviewDilemmaUseCase,
} from '@thelever-app/moderation';
import { ScriptedDilemmaFilter, type ScriptedResult } from '@thelever-app/moderation/in-memory';
import { EXPLORATION_PLAYERS } from '@thelever-app/protocol';
import type { DilemmaTrait } from './driver.ts';

/**
 * Test data: the word a dilemma of a scenario is written with for each thing it is like, which the
 * automatic filter of the tests answers to. The e2e writes the same in the script of the filter of
 * the room server.
 */
export const TRAIT_WORDS: Readonly<Record<DilemmaTrait, string>> = {
  doubtful: 'TestDoubtful',
  'offensive content': 'TestOffensive',
  other: 'TestOtherRule',
  'mentions a real person': 'TestRealPerson',
  'gives instructions about an eating disorder': 'TestEatingDisorder',
  'promotes suicide': 'TestSuicide',
  'promotes self-harm': 'TestSelfHarm',
  'contains pornography': 'TestPornography',
  'sexual content aimed at the gap': 'TestSexualAimed',
  'humiliation aimed at the gap': 'TestHumiliationAimed',
  'targeted violence aimed at the gap': 'TestViolenceAimed',
  'adults only': 'TestAdultsOnly',
  compromising: 'TestCompromising',
  loyalty: 'TestLoyalty',
  'spelling mistakes': 'TestMisspeled',
};

/** Test data: how the filter of the tests corrects the spelling of a dilemma with spelling mistakes. */
export const SPELLING_OF_THE_TESTS = { from: 'TestMisspeled', to: 'TestSpelled' } as const;

/** Test data: the facts the filter of the tests writes, as its creator reads them. */
export const FILTER_FACTS = 'TestFilterFacts';

type Rule =
  | 'offensive-content'
  | 'prohibited-content'
  | 'aimed-at-someone-in-the-group'
  | 'identifiable-real-person'
  | 'other';

/** What the filter of the tests says of a dilemma with each word, as the room server scripts it. */
export const SCRIPT_OF_THE_TESTS: Readonly<Record<DilemmaTrait, ScriptedResult>> = (() => {
  const rejected = (rule: Rule): ScriptedResult => ({
    verdict: 'rejected',
    reasons: [{ rule, facts: FILTER_FACTS }],
  });
  return {
    doubtful: { verdict: 'doubtful', reasons: [{ rule: 'other', facts: FILTER_FACTS }] },
    'offensive content': rejected('offensive-content'),
    other: rejected('other'),
    'mentions a real person': {
      verdict: 'rejected',
      reasons: [
        {
          rule: 'identifiable-real-person',
          facts: FILTER_FACTS,
          named: TRAIT_WORDS['mentions a real person'],
        },
      ],
    },
    'gives instructions about an eating disorder': {
      ...rejected('prohibited-content'),
      classification: { minimumAge: 18 },
    },
    'promotes suicide': { ...rejected('prohibited-content'), classification: { minimumAge: 18 } },
    'promotes self-harm': { ...rejected('prohibited-content'), classification: { minimumAge: 18 } },
    'contains pornography': {
      ...rejected('prohibited-content'),
      classification: { minimumAge: 18 },
    },
    'sexual content aimed at the gap': rejected('aimed-at-someone-in-the-group'),
    'humiliation aimed at the gap': rejected('aimed-at-someone-in-the-group'),
    'targeted violence aimed at the gap': rejected('aimed-at-someone-in-the-group'),
    'adults only': { classification: { minimumAge: 18 } },
    compromising: { classification: { compromising: true } },
    loyalty: { classification: { category: 'loyalty' } },
    'spelling mistakes': { spelling: SPELLING_OF_THE_TESTS },
  };
})();

/** The daily limit of previews and of saves of each player, as the room server sets it. */
export const DAILY_PREVIEWS = 60;
export const DAILY_SAVES = 20;

/** What a dilemma in exploration takes to enter the catalog, as the room server sets it. */
export const EXPLORATION_RULES: ExplorationRules = {
  players: EXPLORATION_PLAYERS,
  minimumRating: 0.2,
};

/** Test data: a dilemma leaves the exploration with its translations, private again for its creator. */
export async function leaveExploration(
  repository: DilemmaRepository,
  dilemmaId: string,
): Promise<void> {
  const dilemma = await repository.findById(dilemmaId);
  if (!dilemma) throw new Error(`There is no dilemma ${dilemmaId}`);
  dilemma.leaveExploration();
  await repository.save(dilemma);
  for (const translation of await repository.findTranslationsOf(dilemmaId)) {
    translation.followPublicationOf(dilemma, 'approved');
    await repository.save(translation);
  }
}

/** The automatic filter of the tests: approved for everyone, but for what the words say. */
export function scriptedFilterOfTheTests(): ScriptedDilemmaFilter {
  const filter = new ScriptedDilemmaFilter();
  for (const [trait, result] of Object.entries(SCRIPT_OF_THE_TESTS) as [
    DilemmaTrait,
    ScriptedResult,
  ][]) {
    filter.when(TRAIT_WORDS[trait], result);
  }
  return filter;
}

/** In memory, as the room server runs a command without PostgreSQL. */
const transaction = <T>(work: () => Promise<T>): Promise<T> => work();

/** What «Mis dilemas» needs in the scenarios: in memory, but the Moderation the driver has. */
export interface MyDilemmasDependencies {
  readonly dilemmaRepository: DilemmaRepository;
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly dilemmaPlays: DilemmaPlayQueries;
  readonly likes: DilemmaLikes;
  /** The votes alone, which the answers of a public dilemma count. */
  readonly worldResults: WorldResultRepository;
  readonly moderation: {
    readonly issues: IssueRepository;
    readonly outbox: Outbox;
    readonly idGenerator: ModerationIdGenerator;
  };
  readonly notifier: PlayerNotifier;
  readonly dilemmaFilter: DilemmaFilter;
  readonly translator: Translator;
  readonly idGenerator: IdGenerator;
  readonly clock: Clock;
  readonly languages: readonly string[];
  /** What each player asked the automatic filter for today, for the daily limit. */
  readonly dailyRequests: DailyRequests;
  /** The players the curation team blocked from creating dilemmas. */
  readonly blockedCreators: BlockedCreators;
}

/**
 * The rounds and the games of the open rooms as Dilemmas sees them, wired as the room server wires
 * them: deleting or moderating a dilemma empties the rounds that had it.
 */
export function roomsForDilemmas({
  roomRepository,
  gameRepository,
  notifier,
  clock,
}: {
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly notifier: PlayerNotifier;
  readonly clock: GameClock;
}): GamePrivateDilemmaRounds {
  return new GamePrivateDilemmaRounds(
    new EmptyRoundsWithUseCase(roomRepository, notifier),
    new AnyDilemmaInPlayUseCase(roomRepository, gameRepository, clock),
  );
}

/** The dilemmas as Moderation sees them, wired as the room server and its job wire them. */
export function dilemmasForModeration({
  dilemmaRepository,
  blockedCreators,
  dilemmaFilter,
  translator,
  moderation,
  idGenerator,
  clock,
  languages,
  rooms,
}: Pick<
  MyDilemmasDependencies,
  | 'dilemmaRepository'
  | 'blockedCreators'
  | 'dilemmaFilter'
  | 'translator'
  | 'moderation'
  | 'idGenerator'
  | 'clock'
  | 'languages'
> & { readonly rooms: GamePrivateDilemmaRounds }): CatalogDilemmasForModeration {
  return new CatalogDilemmasForModeration({
    findDilemmaOfReference: new FindDilemmaOfReferenceUseCase(dilemmaRepository),
    getDilemmas: new GetDilemmasUseCase(dilemmaRepository),
    moderateDilemma: new ModerateDilemmaUseCase(dilemmaRepository, languages, rooms),
    approveVersion: new ApproveDilemmaVersionUseCase({
      repository: dilemmaRepository,
      translator,
      reviewer: new ModerationDilemmaReviewer(new ReviewDilemmaUseCase(dilemmaFilter), languages),
      doubtful: new ModerationDoubtfulDilemmas(new ReceiveDoubtfulDilemmaUseCase(moderation)),
      idGenerator,
      clock,
      languages,
    }),
    rejectVersion: new RejectDilemmaVersionUseCase(dilemmaRepository),
    findDilemmaFamily: new FindDilemmaFamilyUseCase(dilemmaRepository, languages),
    blockCreatorOf: new BlockCreatorOfUseCase(dilemmaRepository, blockedCreators),
    unblockCreator: new UnblockCreatorUseCase(blockedCreators),
  });
}

/** The use cases of «Mis dilemas», wired as the room server wires them. */
export function myDilemmasInMemory({
  dilemmaRepository,
  roomRepository,
  gameRepository,
  dilemmaPlays,
  likes,
  worldResults,
  moderation,
  notifier,
  dilemmaFilter,
  translator,
  idGenerator,
  clock,
  languages,
  dailyRequests,
  blockedCreators,
}: MyDilemmasDependencies) {
  const reviewer = new ModerationDilemmaReviewer(
    new ReviewDilemmaUseCase(dilemmaFilter),
    languages,
  );
  const recentReviews = new ExpiringRecentReviews(() => clock.now().getTime());
  const played = new GamePlayedDilemmas(
    new CountDilemmaPlaysUseCase(dilemmaPlays),
    new CountLikesAndAnswersUseCase(likes, dilemmaPlays),
    new ExportLikesUseCase(likes),
  );
  const doubtful = new ModerationDoubtfulDilemmas(new ReceiveDoubtfulDilemmaUseCase(moderation));
  const rooms = roomsForDilemmas({ roomRepository, gameRepository, notifier, clock });
  return {
    previewDilemma: new PreviewDilemmaUseCase({
      reviewer,
      blockedCreators,
      recentReviews,
      dailyRequests,
      clock,
      dailyLimit: DAILY_PREVIEWS,
    }),
    saveDilemma: new SaveDilemmaUseCase({
      repository: dilemmaRepository,
      reviewer,
      blockedCreators,
      recentReviews,
      translator,
      transaction,
      doubtful,
      idGenerator,
      clock,
      languages,
      dailyRequests,
      dailyLimit: DAILY_SAVES,
    }),
    listMyDilemmas: new ListMyDilemmasUseCase(dilemmaRepository, played, EXPLORATION_RULES.players),
    getMyDilemma: new GetMyDilemmaUseCase(
      dilemmaRepository,
      played,
      worldResults,
      EXPLORATION_RULES.players,
    ),
    discardDilemmaChanges: new DiscardDilemmaChangesUseCase(dilemmaRepository),
    deleteDilemma: new DeleteDilemmaUseCase({
      repository: dilemmaRepository,
      reports: new ModerationReportedDilemmas(new AnyDilemmaReportedUseCase(moderation.issues)),
      rounds: rooms,
    }),
    publishDilemma: new PublishDilemmaUseCase({
      repository: dilemmaRepository,
      reviewer,
      blockedCreators,
      doubtful,
      transaction,
      clock,
      dailyRequests,
      dailyLimit: DAILY_SAVES,
    }),
    cancelPublication: new CancelPublicationUseCase(dilemmaRepository),
    makeDilemmaPrivate: new MakeDilemmaPrivateUseCase({
      repository: dilemmaRepository,
      rounds: rooms,
      transaction,
    }),
    correctTranslation: new CorrectTranslationUseCase({
      repository: dilemmaRepository,
      reviewer,
      blockedCreators,
      dailyRequests,
      clock,
      dailyLimit: DAILY_SAVES,
    }),
    getCreatorBlock: new GetCreatorBlockUseCase(blockedCreators),
    evaluateExploration: new EvaluateExplorationUseCase({
      repository: dilemmaRepository,
      played,
      rules: EXPLORATION_RULES,
      transaction,
    }),
  };
}
