import type {
  AnswerLeagueDayUseCase,
  BringBackToLeagueUseCase,
  FoundLeagueUseCase,
  GetLeaguePreviewUseCase,
  GetLeagueUseCase,
  ChangeLeagueProfileUseCase,
  JoinLeagueUseCase,
  LeaveLeagueUseCase,
  RestInLeagueUseCase,
  ListYourLeaguesUseCase,
  PredictLeagueDayUseCase,
  RecordLeagueReminderUseCase,
  ReportLeagueDilemmaUseCase,
  LikeLeagueDilemmaUseCase,
  TakeOutOfLeagueUseCase,
} from '@thelever-app/game';
import {
  AnswerLeagueDayRequestDto,
  AnswerLeagueDayResponseDto,
  FoundLeagueRequestDto,
  FoundLeagueResponseDto,
  ChangeLeagueProfileRequestDto,
  JoinLeagueRequestDto,
  LeagueDto,
  LeaguePreviewDto,
  LeagueQueryDto,
  ReportLeagueDilemmaRequestDto,
  LikeLeagueDilemmaRequestDto,
  PredictLeagueDayRequestDto,
  TakeOutOfLeagueRequestDto,
  YourLeaguesResponseDto,
} from '@thelever-app/protocol';
import type { OfferDailyReminderUseCase } from '@thelever-app/dilemmas';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/** The use cases of the leagues the routes call. */
export interface LeagueUseCases {
  readonly foundLeague: FoundLeagueUseCase;
  readonly joinLeague: JoinLeagueUseCase;
  readonly getLeague: GetLeagueUseCase;
  readonly getLeaguePreview: GetLeaguePreviewUseCase;
  readonly answerLeagueDay: AnswerLeagueDayUseCase;
  readonly predictLeagueDay: PredictLeagueDayUseCase;
  readonly restInLeague: RestInLeagueUseCase;
  readonly leaveLeague: LeaveLeagueUseCase;
  readonly changeLeagueProfile: ChangeLeagueProfileUseCase;
  readonly takeOutOfLeague: TakeOutOfLeagueUseCase;
  readonly bringBackToLeague: BringBackToLeagueUseCase;
  readonly listYourLeagues: ListYourLeaguesUseCase;
  readonly recordLeagueReminder: RecordLeagueReminderUseCase;
  readonly reportLeagueDilemma: ReportLeagueDilemmaUseCase;
  readonly likeLeagueDilemma: LikeLeagueDilemmaUseCase;
}

/** POST /leagues: whoever calls founds a league, its first member. */
export class FoundLeagueEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues';
  readonly authenticated = true;
  /** A league lasts: nobody founds many. */
  readonly perIdentityPerMinute = 5;
  readonly #foundLeague: FoundLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(foundLeague: FoundLeagueUseCase, runCommand: RunCommand) {
    this.#foundLeague = foundLeague;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(FoundLeagueRequestDto, req.body);
    const { leagueId } = await this.#runCommand(() =>
      this.#foundLeague.execute({ identity: identityOf(res), ...body }),
    );
    res.status(201).json(FoundLeagueResponseDto.parse({ leagueId }));
  }
}

/** GET /leagues: the leagues of whoever calls, for the home. */
export class ListYourLeaguesEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/leagues';
  readonly authenticated = true;
  readonly #listYourLeagues: ListYourLeaguesUseCase;
  readonly #runCommand: RunCommand;

  /** In a transaction, as it closes the days that are due. */
  constructor(listYourLeagues: ListYourLeaguesUseCase, runCommand: RunCommand) {
    this.#listYourLeagues = listYourLeagues;
    this.#runCommand = runCommand;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const leagues = await this.#runCommand(() =>
      this.#listYourLeagues.execute({ identity: identityOf(res) }),
    );
    res.status(200).json(
      YourLeaguesResponseDto.parse({
        leagues: leagues.map(
          ({ leagueId, name, dailyDilemmas, today, endsAt, revealReady, week, resting }) => ({
            leagueId,
            name,
            dailyDilemmas,
            today,
            endsAt: endsAt?.toISOString() ?? null,
            revealReady,
            week,
            resting,
          }),
        ),
      }),
    );
  }
}

/** GET /leagues/:leagueId/preview: what whoever opens the link of a league sees before joining it. */
export class LeaguePreviewEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/leagues/:leagueId/preview';
  readonly authenticated = true;
  readonly #getLeaguePreview: GetLeaguePreviewUseCase;

  constructor(getLeaguePreview: GetLeaguePreviewUseCase) {
    this.#getLeaguePreview = getLeaguePreview;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const preview = await this.#getLeaguePreview.execute({
      leagueId: String(req.params.leagueId),
      identity: identityOf(res),
    });
    res.status(200).json(LeaguePreviewDto.parse(preview));
  }
}

/**
 * GET /leagues/:leagueId?language=…: what a member sees of the league. It closes the days that
 * are due, so it runs as a command.
 */
export class GetLeagueEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/leagues/:leagueId';
  readonly authenticated = true;
  readonly #getLeague: GetLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(getLeague: GetLeagueUseCase, runCommand: RunCommand) {
    this.#getLeague = getLeague;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { language } = parseBody(LeagueQueryDto, req.query);
    const view = await this.#runCommand(() =>
      this.#getLeague.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        language,
      }),
    );
    res.status(200).json(
      LeagueDto.parse({
        ...view,
        today: view.today.map((today) => ({ ...today, endsAt: today.endsAt.toISOString() })),
        serverTime: new Date().toISOString(),
      }),
    );
  }
}

/** POST /leagues/:leagueId/members: whoever opens the link joins with a nickname of their own. */
export class JoinLeagueEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/members';
  readonly authenticated = true;
  readonly #joinLeague: JoinLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(joinLeague: JoinLeagueUseCase, runCommand: RunCommand) {
    this.#joinLeague = joinLeague;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(JoinLeagueRequestDto, req.body);
    await this.#runCommand(() =>
      this.#joinLeague.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        ...body,
      }),
    );
    res.status(204).end();
  }
}

/**
 * POST /leagues/:leagueId/answers: a member answers a daily dilemma of the league, once; it says
 * whether to offer the daily reminder, when the device brings its time zone and language.
 */
export class AnswerLeagueDayEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/answers';
  readonly authenticated = true;
  readonly #answerLeagueDay: AnswerLeagueDayUseCase;
  readonly #offerDailyReminder: OfferDailyReminderUseCase;
  readonly #runCommand: RunCommand;

  constructor(
    answerLeagueDay: AnswerLeagueDayUseCase,
    offerDailyReminder: OfferDailyReminderUseCase,
    runCommand: RunCommand,
  ) {
    this.#answerLeagueDay = answerLeagueDay;
    this.#offerDailyReminder = offerDailyReminder;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { timeZone, language, ...answer } = parseBody(AnswerLeagueDayRequestDto, req.body);
    const identity = identityOf(res);
    const { offerReminder } = await this.#runCommand(async () => {
      await this.#answerLeagueDay.execute({
        leagueId: String(req.params.leagueId),
        identity,
        ...answer,
      });
      // The vote of the day is given now, here or before: the reminder is offered once anyway.
      return timeZone === undefined || language === undefined
        ? { offerReminder: false }
        : this.#offerDailyReminder.execute({ identity, timeZone, language });
    });
    res.status(200).json(AnswerLeagueDayResponseDto.parse({ offerReminder }));
  }
}

/**
 * POST /leagues/:leagueId/predictions: a member who answered a daily dilemma of the day predicts
 * those who play and they had not predicted, as who joined after.
 */
export class PredictLeagueDayEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/predictions';
  readonly authenticated = true;
  readonly #predictLeagueDay: PredictLeagueDayUseCase;
  readonly #runCommand: RunCommand;

  constructor(predictLeagueDay: PredictLeagueDayUseCase, runCommand: RunCommand) {
    this.#predictLeagueDay = predictLeagueDay;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(PredictLeagueDayRequestDto, req.body);
    await this.#runCommand(() =>
      this.#predictLeagueDay.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        ...body,
      }),
    );
    res.status(204).end();
  }
}

/** POST /leagues/:leagueId/rest: whoever calls rests in the league until they answer. */
export class RestInLeagueEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/rest';
  readonly authenticated = true;
  readonly #restInLeague: RestInLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(restInLeague: RestInLeagueUseCase, runCommand: RunCommand) {
    this.#restInLeague = restInLeague;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#restInLeague.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
      }),
    );
    res.status(204).end();
  }
}

/** DELETE /leagues/:leagueId/members/me: whoever calls leaves the league. */
export class LeaveLeagueEndpoint implements HttpEndpoint {
  readonly method = 'delete';
  readonly path = '/leagues/:leagueId/members/me';
  readonly authenticated = true;
  readonly #leaveLeague: LeaveLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(leaveLeague: LeaveLeagueUseCase, runCommand: RunCommand) {
    this.#leaveLeague = leaveLeague;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#leaveLeague.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
      }),
    );
    res.status(204).end();
  }
}

/** PATCH /leagues/:leagueId/members/me: whoever calls changes the nickname and the avatar the league sees. */
export class ChangeLeagueProfileEndpoint implements HttpEndpoint {
  readonly method = 'patch';
  readonly path = '/leagues/:leagueId/members/me';
  readonly authenticated = true;
  readonly #changeLeagueProfile: ChangeLeagueProfileUseCase;
  readonly #runCommand: RunCommand;

  constructor(changeLeagueProfile: ChangeLeagueProfileUseCase, runCommand: RunCommand) {
    this.#changeLeagueProfile = changeLeagueProfile;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(ChangeLeagueProfileRequestDto, req.body);
    await this.#runCommand(() =>
      this.#changeLeagueProfile.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        ...body,
      }),
    );
    res.status(204).end();
  }
}

/** POST /leagues/:leagueId/reminders: a member told the league who is missing today. */
export class RemindLeagueEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/reminders';
  readonly authenticated = true;
  readonly #recordLeagueReminder: RecordLeagueReminderUseCase;

  constructor(recordLeagueReminder: RecordLeagueReminderUseCase) {
    this.#recordLeagueReminder = recordLeagueReminder;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#recordLeagueReminder.execute({
      leagueId: String(req.params.leagueId),
      identity: identityOf(res),
    });
    res.status(204).end();
  }
}

/** POST /leagues/:leagueId/reports: a member reports today’s dilemma of the league, once. */
export class ReportLeagueDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/reports';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 10;
  readonly #reportLeagueDilemma: ReportLeagueDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(reportLeagueDilemma: ReportLeagueDilemmaUseCase, runCommand: RunCommand) {
    this.#reportLeagueDilemma = reportLeagueDilemma;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { ambience, reason, comment, language } = parseBody(
      ReportLeagueDilemmaRequestDto,
      req.body,
    );
    await this.#runCommand(() =>
      this.#reportLeagueDilemma.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        ambience,
        reason,
        comment: comment ?? null,
        language,
      }),
    );
    res.status(204).end();
  }
}

/** PUT /leagues/:leagueId/likes: a member likes the dilemma of the reveal of a day, or takes it back. */
export class LikeLeagueDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/leagues/:leagueId/likes';
  readonly authenticated = true;
  readonly #likeLeagueDilemma: LikeLeagueDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(likeLeagueDilemma: LikeLeagueDilemmaUseCase, runCommand: RunCommand) {
    this.#likeLeagueDilemma = likeLeagueDilemma;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { day, ambience, liked } = parseBody(LikeLeagueDilemmaRequestDto, req.body);
    await this.#runCommand(() =>
      this.#likeLeagueDilemma.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        day,
        ambience,
        liked,
      }),
    );
    res.status(204).end();
  }
}

/** POST /leagues/:leagueId/taken-out: the founder takes a member out. */
export class TakeOutOfLeagueEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/leagues/:leagueId/taken-out';
  readonly authenticated = true;
  readonly #takeOut: TakeOutOfLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(takeOut: TakeOutOfLeagueUseCase, runCommand: RunCommand) {
    this.#takeOut = takeOut;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { memberId } = parseBody(TakeOutOfLeagueRequestDto, req.body);
    await this.#runCommand(() =>
      this.#takeOut.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        memberId,
      }),
    );
    res.status(204).end();
  }
}

/** DELETE /leagues/:leagueId/taken-out/:memberId: the founder brings a member back. */
export class BringBackToLeagueEndpoint implements HttpEndpoint {
  readonly method = 'delete';
  readonly path = '/leagues/:leagueId/taken-out/:memberId';
  readonly authenticated = true;
  readonly #bringBack: BringBackToLeagueUseCase;
  readonly #runCommand: RunCommand;

  constructor(bringBack: BringBackToLeagueUseCase, runCommand: RunCommand) {
    this.#bringBack = bringBack;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#bringBack.execute({
        leagueId: String(req.params.leagueId),
        identity: identityOf(res),
        memberId: String(req.params.memberId),
      }),
    );
    res.status(204).end();
  }
}
