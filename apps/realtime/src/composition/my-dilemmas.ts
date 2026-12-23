import { EXPLORATION_PLAYERS } from '@thelever-app/protocol';
import {
  type BlockedCreators,
  CancelPublicationUseCase,
  CorrectTranslationUseCase,
  DeleteDilemmaUseCase,
  type DilemmaRepository,
  type PlayedDilemmas,
  DiscardDilemmaChangesUseCase,
  type ExplorationRules,
  ExpiringRecentReviews,
  GetCreatorBlockUseCase,
  GetMyDilemmaUseCase,
  type IdGenerator,
  ListMyDilemmasUseCase,
  MakeDilemmaPrivateUseCase,
  PreviewDilemmaUseCase,
  PublishDilemmaUseCase,
  SaveDilemmaUseCase,
  type Clock,
  type DailyRequests,
  type Translator,
  type WorldResultRepository,
} from '@thelever-app/dilemmas';
import {
  CountDilemmaPlaysUseCase,
  CountLikesAndAnswersUseCase,
  type DilemmaLikes,
  ExportLikesUseCase,
  type GameRepository,
  type PlayerNotifier,
  type DilemmaPlayQueries,
  type RoomRepository,
} from '@thelever-app/game';
import {
  GamePlayedDilemmas,
  ModerationReportedDilemmas,
} from '@thelever-app/integrations/dilemmas';
import {
  AnyDilemmaReportedUseCase,
  type DilemmaFilter,
  type IssueRepository,
  type Outbox,
} from '@thelever-app/moderation';
import { LanguageDto } from '@thelever-app/protocol';
import type { RunCommand } from '../rooms/run-command.ts';
import { dilemmaReviewer, doubtfulDilemmas } from './moderation.ts';
import { roomsForDilemmas } from './rooms-for-dilemmas.ts';

/** What the dilemmas each player creates need, on the storage of the room server. */
export interface MyDilemmaDependencies {
  readonly dilemmaRepository: DilemmaRepository;
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly dilemmaPlays: DilemmaPlayQueries;
  /** The likes, which outlive the rooms. */
  readonly likes: DilemmaLikes;
  /** The votes alone, which the answers of a public dilemma count. */
  readonly worldResults: WorldResultRepository;
  readonly issues: IssueRepository;
  readonly outbox: Outbox;
  readonly notifier: PlayerNotifier;
  /** The automatic filter of Moderation, which reviews and classifies what a player writes. */
  readonly dilemmaFilter: DilemmaFilter;
  /** What translates each dilemma into every language of the app when it is saved. */
  readonly translator: Translator;
  readonly idGenerator: IdGenerator;
  readonly clock: Clock;
  /** What each player asked the automatic filter for today, for the daily limit. */
  readonly dailyRequests: DailyRequests;
  /** The players the curation team blocked from creating dilemmas. */
  readonly blockedCreators: BlockedCreators;
  /** What keeps what a player saves in one transaction, once the filter and the translator answered. */
  readonly runCommand: RunCommand;
}

/**
 * The daily limit (glossary, «Tope diario») of previews and of saves of each player: each one asks
 * the automatic filter, and a save asks the translator too, which cost. Publishing a dilemma and
 * correcting a translation count as a save.
 */
export const DAILY_PREVIEWS = 60;
export const DAILY_SAVES = 20;

/**
 * When a dilemma leaves the exploration (glossary, «Exploración») and what it takes to enter the
 * catalog: with 50 players, 16 likes given in games.
 */
export const EXPLORATION_RULES: ExplorationRules = {
  players: EXPLORATION_PLAYERS,
  minimumRating: 0.2,
};

/** The use cases of «Mis dilemas» (glossary, «Dilema privado»). */
export interface MyDilemmaUseCases {
  readonly previewDilemma: PreviewDilemmaUseCase;
  readonly saveDilemma: SaveDilemmaUseCase;
  readonly listMyDilemmas: ListMyDilemmasUseCase;
  readonly getMyDilemma: GetMyDilemmaUseCase;
  readonly discardDilemmaChanges: DiscardDilemmaChangesUseCase;
  readonly deleteDilemma: DeleteDilemmaUseCase;
  readonly publishDilemma: PublishDilemmaUseCase;
  readonly cancelPublication: CancelPublicationUseCase;
  readonly makeDilemmaPrivate: MakeDilemmaPrivateUseCase;
  readonly correctTranslation: CorrectTranslationUseCase;
  readonly getCreatorBlock: GetCreatorBlockUseCase;
}

/** How Dilemmas reads what Game keeps of how its dilemmas were played and liked. */
export function playedDilemmas(
  dependencies: Pick<MyDilemmaDependencies, 'dilemmaPlays' | 'likes'>,
): PlayedDilemmas {
  return new GamePlayedDilemmas(
    new CountDilemmaPlaysUseCase(dependencies.dilemmaPlays),
    new CountLikesAndAnswersUseCase(dependencies.likes, dependencies.dilemmaPlays),
    new ExportLikesUseCase(dependencies.likes),
  );
}

/**
 * Deleting the dilemmas of a player: withdrawn if reported, so the team still sees them, and out of
 * the rounds of the open rooms. Erasing the data of an identity deletes them this way too.
 */
export function deleteDilemma(
  dependencies: Pick<
    MyDilemmaDependencies,
    'dilemmaRepository' | 'roomRepository' | 'gameRepository' | 'issues' | 'notifier' | 'clock'
  >,
): DeleteDilemmaUseCase {
  return new DeleteDilemmaUseCase({
    repository: dependencies.dilemmaRepository,
    reports: new ModerationReportedDilemmas(new AnyDilemmaReportedUseCase(dependencies.issues)),
    rounds: roomsForDilemmas(dependencies),
  });
}

export function myDilemmaUseCases(dependencies: MyDilemmaDependencies): MyDilemmaUseCases {
  const { dilemmaRepository, blockedCreators, idGenerator, clock, dailyRequests } = dependencies;
  const reviewer = dilemmaReviewer(dependencies.dilemmaFilter);
  const doubtful = doubtfulDilemmas(dependencies);
  const played = playedDilemmas(dependencies);
  // The review of the preview, which saving reuses so the filter is not asked twice.
  const recentReviews = new ExpiringRecentReviews();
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
      translator: dependencies.translator,
      transaction: dependencies.runCommand,
      doubtful,
      idGenerator,
      clock,
      languages: LanguageDto.options,
      dailyRequests,
      dailyLimit: DAILY_SAVES,
    }),
    listMyDilemmas: new ListMyDilemmasUseCase(dilemmaRepository, played, EXPLORATION_RULES.players),
    getMyDilemma: new GetMyDilemmaUseCase(
      dilemmaRepository,
      played,
      dependencies.worldResults,
      EXPLORATION_RULES.players,
    ),
    discardDilemmaChanges: new DiscardDilemmaChangesUseCase(dilemmaRepository),
    deleteDilemma: deleteDilemma(dependencies),
    publishDilemma: new PublishDilemmaUseCase({
      repository: dilemmaRepository,
      reviewer,
      blockedCreators,
      doubtful,
      transaction: dependencies.runCommand,
      clock,
      dailyRequests,
      dailyLimit: DAILY_SAVES,
    }),
    cancelPublication: new CancelPublicationUseCase(dilemmaRepository),
    makeDilemmaPrivate: new MakeDilemmaPrivateUseCase({
      repository: dilemmaRepository,
      rounds: roomsForDilemmas(dependencies),
      transaction: dependencies.runCommand,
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
  };
}
