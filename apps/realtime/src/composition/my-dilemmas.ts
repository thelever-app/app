import {
  DeleteDilemmaUseCase,
  type DilemmaRepository,
  DiscardDilemmaChangesUseCase,
  ExpiringRecentReviews,
  GetMyDilemmaUseCase,
  type IdGenerator,
  ListMyDilemmasUseCase,
  PreviewDilemmaUseCase,
  SaveDilemmaUseCase,
  type Clock,
  type Translator,
} from '@thelever-app/dilemmas';
import {
  CountPrivatePlaysUseCase,
  EmptyRoundsWithUseCase,
  type PlayerNotifier,
  type PrivatePlayQueries,
  type RoomRepository,
} from '@thelever-app/game';
import {
  GamePlayedDilemmas,
  GamePrivateDilemmaRounds,
  ModerationDilemmaReviewer,
  ModerationDoubtfulDilemmas,
  ModerationReportedDilemmas,
} from '@thelever-app/integrations/dilemmas';
import {
  AnyDilemmaReportedUseCase,
  type DilemmaFilter,
  type IssueRepository,
  type Outbox,
  ReceiveDoubtfulDilemmaUseCase,
  ReviewDilemmaUseCase,
} from '@thelever-app/moderation';
import { LanguageDto } from '@thelever-app/protocol';
import { catalogDilemmasForModeration } from './moderation.ts';

/** What the dilemmas each player creates need, on the storage of the room server. */
export interface MyDilemmaDependencies {
  readonly dilemmaRepository: DilemmaRepository;
  readonly roomRepository: RoomRepository;
  readonly privatePlays: PrivatePlayQueries;
  readonly issues: IssueRepository;
  readonly outbox: Outbox;
  readonly notifier: PlayerNotifier;
  /** The automatic filter of Moderation, which reviews and classifies what a player writes. */
  readonly dilemmaFilter: DilemmaFilter;
  /** What translates each dilemma into every language of the app when it is saved. */
  readonly translator: Translator;
  readonly idGenerator: IdGenerator;
  readonly clock: Clock;
}

/** The use cases of «Mis dilemas» (glossary, «Dilema privado»). */
export interface MyDilemmaUseCases {
  readonly previewDilemma: PreviewDilemmaUseCase;
  readonly saveDilemma: SaveDilemmaUseCase;
  readonly listMyDilemmas: ListMyDilemmasUseCase;
  readonly getMyDilemma: GetMyDilemmaUseCase;
  readonly discardDilemmaChanges: DiscardDilemmaChangesUseCase;
  readonly deleteDilemma: DeleteDilemmaUseCase;
}

/**
 * Deleting the dilemmas of a player: withdrawn if reported, so the team still sees them, and out of
 * the rounds of the open rooms. Erasing the data of an identity deletes them this way too.
 */
export function deleteDilemma({
  dilemmaRepository,
  roomRepository,
  issues,
  notifier,
}: Pick<
  MyDilemmaDependencies,
  'dilemmaRepository' | 'roomRepository' | 'issues' | 'notifier'
>): DeleteDilemmaUseCase {
  return new DeleteDilemmaUseCase({
    repository: dilemmaRepository,
    reports: new ModerationReportedDilemmas(new AnyDilemmaReportedUseCase(issues)),
    rounds: new GamePrivateDilemmaRounds(new EmptyRoundsWithUseCase(roomRepository, notifier)),
  });
}

export function myDilemmaUseCases(dependencies: MyDilemmaDependencies): MyDilemmaUseCases {
  const { dilemmaRepository, privatePlays, issues, outbox, idGenerator, clock } = dependencies;
  const reviewer = new ModerationDilemmaReviewer(
    new ReviewDilemmaUseCase(dependencies.dilemmaFilter),
    LanguageDto.options,
  );
  // The review of the preview, which saving reuses so the filter is not asked twice.
  const recentReviews = new ExpiringRecentReviews();
  return {
    previewDilemma: new PreviewDilemmaUseCase(reviewer, recentReviews),
    saveDilemma: new SaveDilemmaUseCase({
      repository: dilemmaRepository,
      reviewer,
      recentReviews,
      translator: dependencies.translator,
      doubtful: new ModerationDoubtfulDilemmas(
        new ReceiveDoubtfulDilemmaUseCase({
          issues,
          outbox,
          dilemmas: catalogDilemmasForModeration(dilemmaRepository, dependencies.translator),
          idGenerator,
        }),
      ),
      idGenerator,
      clock,
      languages: LanguageDto.options,
    }),
    listMyDilemmas: new ListMyDilemmasUseCase(dilemmaRepository),
    getMyDilemma: new GetMyDilemmaUseCase(
      dilemmaRepository,
      new GamePlayedDilemmas(new CountPrivatePlaysUseCase(privatePlays)),
    ),
    discardDilemmaChanges: new DiscardDilemmaChangesUseCase(dilemmaRepository),
    deleteDilemma: deleteDilemma(dependencies),
  };
}
