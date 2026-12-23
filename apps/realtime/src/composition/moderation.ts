import type { Logger } from '@thelever-app/db';
import {
  ApproveDilemmaVersionUseCase,
  type DilemmaRepository,
  FindDilemmaFamilyUseCase,
  type PrivateDilemmaRounds,
  FindDilemmaOfReferenceUseCase,
  GetDilemmasUseCase,
  ModerateDilemmaUseCase,
  RejectDilemmaVersionUseCase,
  type Translator,
  WithdrawWorldNicknameUseCase,
  type WorldNicknameRepository,
} from '@thelever-app/dilemmas';
import {
  FindNicknameOfReferenceUseCase,
  type GameRepository,
  type PlayerNotifier,
  type RoomRepository,
  type SentGameRepository,
  WithdrawNicknameUseCase,
} from '@thelever-app/game';
import {
  CatalogDilemmasForModeration,
  RoomNicknamesForModeration,
} from '@thelever-app/integrations/moderation';
import {
  type Clock,
  GetModerationNoticesUseCase,
  type IdGenerator,
  type IssueRepository,
  type ModerationNoticeRepository,
  type Outbox,
  type ReceiveDilemmaReport,
  ReceiveDilemmaReportUseCase,
  ReceiveIllegalContentNoticeUseCase,
  type ReceiveNicknameReport,
  ReceiveNicknameReportUseCase,
  SeeModerationNoticeUseCase,
} from '@thelever-app/moderation';
import { LanguageDto } from '@thelever-app/protocol';
import { RandomIdGenerator } from '../rooms/random-id-generator.ts';
import { roomsForDilemmas } from './rooms-for-dilemmas.ts';
import { LoggedDilemmaReports } from '../telemetry/logged-dilemma-reports.ts';

/** What Moderation keeps and reads, on the storage of the room server. */
export interface ModerationDependencies {
  readonly issues: IssueRepository;
  readonly outbox: Outbox;
  readonly moderationNotices: ModerationNoticeRepository;
  readonly dilemmaRepository: DilemmaRepository;
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly sentGameRepository: SentGameRepository;
  readonly notifier: PlayerNotifier;
  readonly worldNicknames: WorldNicknameRepository;
  readonly translator: Translator;
  readonly idGenerator: IdGenerator;
  readonly clock: Clock;
  readonly logger: Logger;
}

/**
 * What the room server does of Moderation: it receives the reports of the games and the notices
 * of the web form, and gives each player their moderation notices. Sending the issues to the
 * moderation repository and reading the decisions is the job sync-moderation's.
 */
export interface ModerationUseCases {
  readonly receiveDilemmaReport: ReceiveDilemmaReport;
  readonly receiveNicknameReport: ReceiveNicknameReport;
  readonly receiveIllegalContentNotice: ReceiveIllegalContentNoticeUseCase;
  readonly getModerationNotices: GetModerationNoticesUseCase;
  readonly seeModerationNotice: SeeModerationNoticeUseCase;
}

/**
 * The dilemmas of the catalog as Moderation sees them, every language of the app with them. The
 * translator translates a version of a private dilemma the team approves; one hidden or withdrawn
 * leaves the rounds of the open rooms that had it.
 */
export function catalogDilemmasForModeration(
  dilemmaRepository: DilemmaRepository,
  translator: Translator,
  rooms: PrivateDilemmaRounds,
): CatalogDilemmasForModeration {
  return new CatalogDilemmasForModeration({
    findDilemmaOfReference: new FindDilemmaOfReferenceUseCase(dilemmaRepository),
    getDilemmas: new GetDilemmasUseCase(dilemmaRepository),
    moderateDilemma: new ModerateDilemmaUseCase(dilemmaRepository, LanguageDto.options, rooms),
    approveVersion: new ApproveDilemmaVersionUseCase({
      repository: dilemmaRepository,
      translator,
      idGenerator: new RandomIdGenerator(),
      languages: LanguageDto.options,
    }),
    rejectVersion: new RejectDilemmaVersionUseCase(dilemmaRepository),
    findDilemmaFamily: new FindDilemmaFamilyUseCase(dilemmaRepository, LanguageDto.options),
  });
}

/** The nicknames of the players of the rooms, of the sent games and of the world ranking as Moderation sees them. */
export function roomNicknamesForModeration(
  roomRepository: RoomRepository,
  sentGameRepository: SentGameRepository,
  notifier: PlayerNotifier,
  worldNicknames: WorldNicknameRepository,
): RoomNicknamesForModeration {
  return new RoomNicknamesForModeration({
    findNicknameOfReference: new FindNicknameOfReferenceUseCase(roomRepository),
    withdrawNickname: new WithdrawNicknameUseCase(roomRepository, sentGameRepository, notifier),
    withdrawWorldNickname: new WithdrawWorldNicknameUseCase(worldNicknames),
  });
}

export function moderationUseCases({
  issues,
  outbox,
  moderationNotices,
  dilemmaRepository,
  roomRepository,
  gameRepository,
  sentGameRepository,
  notifier,
  worldNicknames,
  translator,
  idGenerator,
  clock,
  logger,
}: ModerationDependencies): ModerationUseCases {
  const ports = {
    issues,
    outbox,
    dilemmas: catalogDilemmasForModeration(
      dilemmaRepository,
      translator,
      roomsForDilemmas({ roomRepository, gameRepository, notifier, clock }),
    ),
    nicknames: roomNicknamesForModeration(
      roomRepository,
      sentGameRepository,
      notifier,
      worldNicknames,
    ),
    idGenerator,
    clock,
  };
  return {
    receiveDilemmaReport: new LoggedDilemmaReports(new ReceiveDilemmaReportUseCase(ports), logger),
    receiveNicknameReport: new ReceiveNicknameReportUseCase(ports),
    receiveIllegalContentNotice: new ReceiveIllegalContentNoticeUseCase(ports),
    getModerationNotices: new GetModerationNoticesUseCase(moderationNotices),
    seeModerationNotice: new SeeModerationNoticeUseCase(moderationNotices, clock),
  };
}
