import { InMemoryDailyRequests } from '../../../adapters/in-memory/in-memory-daily-requests.ts';
import { InMemoryDilemmaRepository } from '../../../adapters/in-memory/in-memory-dilemma-repository.ts';
import { InMemoryWorldResultRepository } from '../../../adapters/in-memory/in-memory-world-result-repository.ts';
import { LanguageTagTranslator } from '../../../adapters/in-memory/language-tag-translator.ts';
import { ScriptedDilemmaReviewer } from '../../../adapters/in-memory/scripted-dilemma-reviewer.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import { ExpiringRecentReviews } from '../../../adapters/process/expiring-recent-reviews.ts';
import type { DoubtfulVersion } from '../../ports/doubtful-dilemmas.port.ts';
import type {
  CountedDilemma,
  LikesAndAnswers,
  PlayCounts,
  PlayedDilemmas,
  PlayedVersion,
  PlayerLike,
} from '../../ports/played-dilemmas.port.ts';
import {
  ApproveDilemmaVersionUseCase,
  RejectDilemmaVersionUseCase,
} from '../../use-cases/decide-dilemma-version.use-cases.ts';
import { DeleteDilemmaUseCase } from '../../use-cases/delete-dilemma.use-case.ts';
import { DiscardDilemmaChangesUseCase } from '../../use-cases/discard-dilemma-changes.use-case.ts';
import { GetMyDilemmaUseCase } from '../../use-cases/get-my-dilemma.use-case.ts';
import { ListMyDilemmasUseCase } from '../../use-cases/list-my-dilemmas.use-case.ts';
import { ModerateDilemmaUseCase } from '../../use-cases/moderate-dilemma.use-case.ts';
import { PreviewDilemmaUseCase } from '../../use-cases/preview-dilemma.use-case.ts';
import { SaveDilemmaUseCase } from '../../use-cases/save-dilemma.use-case.ts';
import { InMemoryBlockedCreators } from '../../../adapters/in-memory/in-memory-blocked-creators.ts';
import {
  BlockCreatorOfUseCase,
  GetCreatorBlockUseCase,
  UnblockCreatorUseCase,
} from '../../use-cases/block-creators.use-cases.ts';
import {
  CancelPublicationUseCase,
  MakeDilemmaPrivateUseCase,
} from '../../use-cases/change-visibility.use-cases.ts';
import { CorrectTranslationUseCase } from '../../use-cases/correct-translation.use-case.ts';
import { EvaluateExplorationUseCase } from '../../use-cases/evaluate-exploration.use-case.ts';
import { PublishDilemmaUseCase } from '../../use-cases/publish-dilemma.use-case.ts';

export const LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca'];
export const AT = new Date('2026-12-16T10:00:00Z');
export const PREVIEWS_A_DAY = 3;
export const SAVES_A_DAY = 10;
export const REASON = { rule: 'offensive-content', facts: 'TestFacts', termsSection: '4.2' };
/** 50 players, and one like that is not of the creator. */
export const RULES = { players: 50, minimumLikes: 1 };
export const REJECTION = {
  facts: { es: 'TestFacts', fr: 'fr: TestFacts' },
  rule: '4.2',
  decidedAt: AT,
};

/** The use cases of «Mis dilemas» on memory, as a test drives them. */
export function setUp() {
  const repository = new InMemoryDilemmaRepository();
  const reviewer = new ScriptedDilemmaReviewer();
  const recentReviews = new ExpiringRecentReviews(() => 0);
  const translator = new LanguageTagTranslator();
  const idGenerator = new SequentialIdGenerator('TestId');
  const blockedCreators = new InMemoryBlockedCreators();
  const doubtful: DoubtfulVersion[] = [];
  const emptied: string[][] = [];
  const inPlay = new Set<string>();
  const reported = new Set<string>();
  /** What the use cases did inside a transaction, and what outside. */
  const steps: { readonly step: string; readonly inTransaction: boolean }[] = [];
  let inTransaction = false;
  const clock = { at: AT, now: () => clock.at };
  const dailyRequests = new InMemoryDailyRequests();
  const rounds = {
    emptyRoundsWith: async (ids: readonly string[]) => {
      emptied.push([...ids]);
    },
    anyInPlay: async (ids: readonly string[]) => ids.some((id) => inPlay.has(id)),
  };
  const counts: { value: PlayCounts; asked: PlayedVersion[][] } = {
    value: { games: 0, answers: 0, reactions: [], currentAnswers: [] },
    asked: [],
  };
  /** What each dilemma counts for its rating, at a version; nothing unless a test says so. */
  const rated = new Map<string, Partial<LikesAndAnswers>>();
  /** What each identity liked; nothing unless a test says so. */
  const liked = new Map<string, readonly PlayerLike[]>();
  const publicCounts = ({ dilemmaId, version }: CountedDilemma) =>
    rated.get(`${dilemmaId} ${version}`) ?? {};
  const played: PlayedDilemmas = {
    countsOf: async (current) => {
      counts.asked.push([...current]);
      return counts.value;
    },
    likesAndAnswersOf: async (dilemmas) =>
      dilemmas.map((dilemma) => ({
        dilemmaId: dilemma.dilemmaId,
        gameLikes: 0,
        catalogLikes: 0,
        answers: 0,
        ...publicCounts(dilemma),
      })),
    likesOf: async (identity) => liked.get(identity) ?? [],
  };
  const ports = {
    repository,
    reviewer,
    recentReviews,
    blockedCreators,
    translator: {
      translate: (...args: Parameters<LanguageTagTranslator['translate']>) => {
        steps.push({ step: 'translate', inTransaction });
        return translator.translate(...args);
      },
    },
    idGenerator,
    doubtful: {
      send: async (version: DoubtfulVersion) => {
        steps.push({ step: 'send', inTransaction });
        doubtful.push(version);
      },
    },
    transaction: async <T>(work: () => Promise<T>): Promise<T> => {
      inTransaction = true;
      try {
        return await work();
      } finally {
        inTransaction = false;
      }
    },
    clock,
    languages: LANGUAGES,
  };
  const save = new SaveDilemmaUseCase({ ...ports, dailyRequests, dailyLimit: SAVES_A_DAY });
  const preview = new PreviewDilemmaUseCase({
    reviewer,
    recentReviews,
    blockedCreators,
    dailyRequests,
    clock,
    dailyLimit: PREVIEWS_A_DAY,
  });
  const publish = new PublishDilemmaUseCase({ ...ports, dailyRequests, dailyLimit: SAVES_A_DAY });
  const correct = new CorrectTranslationUseCase({
    ...ports,
    dailyRequests,
    dailyLimit: SAVES_A_DAY,
  });
  const deleteDilemma = new DeleteDilemmaUseCase({
    repository,
    reports: { anyReported: async (ids) => ids.some((id) => reported.has(id)) },
    rounds,
  });
  return {
    repository,
    reviewer,
    blockedCreators,
    rated,
    liked,
    doubtful,
    emptied,
    inPlay,
    reported,
    steps,
    counts,
    clock,
    dailyRequests,
    preview: (change: object = {}) =>
      preview.execute({
        identity: 'TestAna',
        text: 'TestQuestion',
        options: ['TestYes', 'TestNo'],
        readerLanguage: 'es',
        underEighteen: false,
        ...change,
      }),
    save: (change: object = {}) =>
      save.execute({
        identity: 'TestAna',
        text: 'TestQuestion',
        options: [{ text: 'TestYes' }, { text: 'TestNo' }],
        readerLanguage: 'es',
        underEighteen: false,
        ...change,
      }),
    approve: new ApproveDilemmaVersionUseCase(ports),
    reject: new RejectDilemmaVersionUseCase(repository),
    discard: new DiscardDilemmaChangesUseCase(repository),
    remove: deleteDilemma,
    list: new ListMyDilemmasUseCase(repository, played),
    moderate: new ModerateDilemmaUseCase(repository, LANGUAGES, rounds),
    get: new GetMyDilemmaUseCase(repository, played, new InMemoryWorldResultRepository()),
    publish: (dilemmaId: string, change: object = {}) =>
      publish.execute({
        identity: 'TestAna',
        dilemmaId,
        readerLanguage: 'es',
        underEighteen: false,
        ...change,
      }),
    cancel: new CancelPublicationUseCase(repository),
    makePrivate: new MakeDilemmaPrivateUseCase({
      repository,
      rounds,
      transaction: ports.transaction,
    }),
    correct: (dilemmaId: string, change: object = {}) =>
      correct.execute({
        identity: 'TestAna',
        dilemmaId,
        language: 'fr',
        text: 'TestQuestion en français',
        options: ['TestOui', 'TestNon'],
        readerLanguage: 'es',
        ...change,
      }),
    evaluate: new EvaluateExplorationUseCase({
      repository,
      played,
      rules: RULES,
      transaction: ports.transaction,
    }),
    block: new BlockCreatorOfUseCase(repository, blockedCreators),
    unblock: new UnblockCreatorUseCase(blockedCreators),
    blockOf: new GetCreatorBlockUseCase(blockedCreators),
    /** A translation of a dilemma, as it is kept now. */
    translationInto: async (language: string, dilemmaId: string) =>
      (await repository.findTranslationsOf(dilemmaId)).find(
        (translation) => translation.language === language,
      )!,
  };
}
