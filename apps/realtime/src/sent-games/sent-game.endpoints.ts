import type {
  CloseNowUseCase,
  LetGoOfNicknameUseCase,
  StopWaitingUseCase,
  WaitAgainUseCase,
  DeleteSentGameUseCase,
  ListYourSentGamesUseCase,
  PlayAgainUseCase,
  SitOutUseCase,
  AnswerSentDilemmaUseCase,
  ClaimNicknameUseCase,
  GetSentGameUseCase,
  LikeSentDilemmaUseCase,
  RecordSentGameShareUseCase,
  ReportSentDilemmaUseCase,
  SearchDilemmasToSendUseCase,
  GetSentGamePreviewUseCase,
  SendGameUseCase,
  SkipSentDilemmaUseCase,
} from '@thelever-app/game';
import { SentGameNotFoundError } from '@thelever-app/game';
import {
  AnswerSentDilemmaRequestDto,
  ClaimNicknameRequestDto,
  LikeSentDilemmaRequestDto,
  ReportSentDilemmaRequestDto,
  SendGameRequestDto,
  SendGameResponseDto,
  SentGameDto,
  SentGameQueryDto,
  SentGamePreviewResponseDto,
  SearchDilemmasResponseDto,
  SearchDilemmasToSendQueryDto,
  ShareSentGameRequestDto,
  SkipSentDilemmaRequestDto,
  YourSentGamesResponseDto,
  StopWaitingRequestDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';
import { instruments } from '../telemetry/instruments.ts';

/** The use cases of the sent games the routes call. */
export interface SentGameUseCases {
  readonly sendGame: SendGameUseCase;
  readonly getSentGame: GetSentGameUseCase;
  readonly claimNickname: ClaimNicknameUseCase;
  readonly answerSentDilemma: AnswerSentDilemmaUseCase;
  readonly reportSentDilemma: ReportSentDilemmaUseCase;
  readonly skipSentDilemma: SkipSentDilemmaUseCase;
  readonly likeSentDilemma: LikeSentDilemmaUseCase;
  readonly recordSentGameShare: RecordSentGameShareUseCase;
  readonly searchDilemmasToSend: SearchDilemmasToSendUseCase;
  readonly getSentGamePreview: GetSentGamePreviewUseCase;
  readonly listYourSentGames: ListYourSentGamesUseCase;
  readonly letGoOfNickname: LetGoOfNicknameUseCase;
  readonly sitOut: SitOutUseCase;
  readonly playAgain: PlayAgainUseCase;
  readonly stopWaiting: StopWaitingUseCase;
  readonly waitAgain: WaitAgainUseCase;
  readonly deleteSentGame: DeleteSentGameUseCase;
  readonly closeNow: CloseNowUseCase;
}

/** POST /sent-games: whoever calls sends a game to their group, with the members they wrote. */
export class SendGameEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games';
  readonly authenticated = true;
  /** A sender sends a game now and then; each one takes rows of the database for up to two days. */
  readonly perIdentityPerMinute = 5;
  readonly #sendGame: SendGameUseCase;
  readonly #runCommand: RunCommand;

  constructor(sendGame: SendGameUseCase, runCommand: RunCommand) {
    this.#sendGame = sendGame;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(SendGameRequestDto, req.body);
    const { sentGameId, deadlineAt } = await this.#runCommand(() =>
      this.#sendGame.execute({
        identity: identityOf(res),
        senderNickname: body.nickname,
        senderAvatar: body.avatar,
        memberNicknames: body.members,
        ambience: body.ambience,
        ...(body.settings && { settings: body.settings }),
        deadlineHours: body.deadlineHours,
        predictions: body.predictions,
        deadlineText: body.deadlineText,
        ...(body.name && { name: body.name }),
        dilemmaLanguage: body.dilemmaLanguage,
        playedDilemmaIds: body.playedDilemmaIds ?? [],
        fromAnother: body.fromAnother === true,
        ...(body.fromDilemma && { fromDilemma: body.fromDilemma }),
      }),
    );
    res
      .status(201)
      .json(SendGameResponseDto.parse({ sentGameId, deadlineAt: deadlineAt.toISOString() }));
  }
}

/** GET /sent-games/:sentGameId: what the device that calls sees of a sent game. */
export class GetSentGameEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/sent-games/:sentGameId';
  readonly authenticated = true;
  readonly #getSentGame: GetSentGameUseCase;

  constructor(getSentGame: GetSentGameUseCase) {
    this.#getSentGame = getSentGame;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { language } = parseBody(SentGameQueryDto, req.query);
    const view = await this.#getSentGame.execute({
      identity: identityOf(res),
      sentGameId: String(req.params.sentGameId),
      language,
    });
    res.status(200).json(
      SentGameDto.parse({
        ...view,
        deadlineAt: view.deadlineAt.toISOString(),
        deletedAt: view.deletedAt?.toISOString() ?? null,
        serverTime: new Date().toISOString(),
      }),
    );
  }
}

/** GET /sent-games: the sent games of whoever calls, as the home lists them. */
export class ListYourSentGamesEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/sent-games';
  readonly authenticated = true;
  readonly #listYourSentGames: ListYourSentGamesUseCase;

  constructor(listYourSentGames: ListYourSentGamesUseCase) {
    this.#listYourSentGames = listYourSentGames;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const games = await this.#listYourSentGames.execute({ identity: identityOf(res) });
    for (const { state } of games) instruments().sentGamesListed.add(1, { state });
    res.status(200).json(
      YourSentGamesResponseDto.parse({
        sentGames: games.map((game) => ({ ...game, deadlineAt: game.deadlineAt.toISOString() })),
        serverTime: new Date().toISOString(),
      }),
    );
  }
}

/**
 * GET /sent-games/:sentGameId/preview: who sent the game, for the first access of a device that
 * arrives from its link to say who invites it. It does not wait for the first access, which it
 * comes before, and tells nothing of the members nor the dilemmas.
 */
export class SentGamePreviewEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/sent-games/:sentGameId/preview';
  readonly authenticated = true;
  readonly #preview: GetSentGamePreviewUseCase;

  constructor(preview: GetSentGamePreviewUseCase) {
    this.#preview = preview;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const sentGameId = String(req.params.sentGameId);
    const preview = await this.#preview.execute(sentGameId);
    if (!preview) throw new SentGameNotFoundError(sentGameId);
    res.status(200).json(
      SentGamePreviewResponseDto.parse({
        sender: { nickname: preview.senderNickname, avatar: preview.senderAvatar },
      }),
    );
  }
}

/** POST /sent-games/:sentGameId/members/:memberId/claim: the device claims that free nickname, with its avatar. */
export class ClaimNicknameEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/members/:memberId/claim';
  readonly authenticated = true;
  readonly #claimNickname: ClaimNicknameUseCase;
  readonly #runCommand: RunCommand;

  constructor(claimNickname: ClaimNicknameUseCase, runCommand: RunCommand) {
    this.#claimNickname = claimNickname;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { avatar } = parseBody(ClaimNicknameRequestDto, req.body ?? {});
    await this.#runCommand(() =>
      this.#claimNickname.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        memberId: String(req.params.memberId),
        ...(avatar && { avatar }),
      }),
    );
    res.status(204).end();
  }
}

/** PUT /sent-games/:sentGameId/answers/:dilemmaId: a member answers a dilemma, or changes the answer. */
export class AnswerSentDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/sent-games/:sentGameId/answers/:dilemmaId';
  readonly authenticated = true;
  readonly #answerSentDilemma: AnswerSentDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(answerSentDilemma: AnswerSentDilemmaUseCase, runCommand: RunCommand) {
    this.#answerSentDilemma = answerSentDilemma;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { vote, votePredictions, distributionPrediction, ready, language } = parseBody(
      AnswerSentDilemmaRequestDto,
      req.body,
    );
    await this.#runCommand(() =>
      this.#answerSentDilemma.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        dilemmaId: String(req.params.dilemmaId),
        answer: {
          vote,
          ...(votePredictions && { votePredictions }),
          ...(distributionPrediction && { distributionPrediction }),
          ...(ready !== undefined && { ready }),
          language,
        },
      }),
    );
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/reports: a member reports a dilemma to Moderation. */
export class ReportSentDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/reports';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 10;
  readonly #reportSentDilemma: ReportSentDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(reportSentDilemma: ReportSentDilemmaUseCase, runCommand: RunCommand) {
    this.#reportSentDilemma = reportSentDilemma;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { dilemmaId, reason, comment, language } = parseBody(
      ReportSentDilemmaRequestDto,
      req.body,
    );
    await this.#runCommand(() =>
      this.#reportSentDilemma.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        dilemmaId,
        reason,
        comment: comment ?? null,
        language,
      }),
    );
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/skips: a member skips a dilemma they reported as offensive. */
export class SkipSentDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/skips';
  readonly authenticated = true;
  readonly #skipSentDilemma: SkipSentDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(skipSentDilemma: SkipSentDilemmaUseCase, runCommand: RunCommand) {
    this.#skipSentDilemma = skipSentDilemma;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { dilemmaId } = parseBody(SkipSentDilemmaRequestDto, req.body);
    await this.#runCommand(() =>
      this.#skipSentDilemma.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        dilemmaId,
      }),
    );
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/let-go: the device lets go of a nickname it has not played with. */
export class LetGoOfNicknameEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/let-go';
  readonly authenticated = true;
  readonly #letGoOfNickname: LetGoOfNicknameUseCase;
  readonly #runCommand: RunCommand;

  constructor(letGoOfNickname: LetGoOfNicknameUseCase, runCommand: RunCommand) {
    this.#letGoOfNickname = letGoOfNickname;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#letGoOfNickname.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
      }),
    );
    instruments().sentGames.add(1, { fact: 'let-go' });
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/sit-out: the member will not play; the group stops waiting for them. */
export class SitOutEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/sit-out';
  readonly authenticated = true;
  readonly #sitOut: SitOutUseCase;
  readonly #runCommand: RunCommand;

  constructor(sitOut: SitOutUseCase, runCommand: RunCommand) {
    this.#sitOut = sitOut;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#sitOut.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
      }),
    );
    instruments().sentGames.add(1, { fact: 'sat-out' });
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/play-again: the member who sat out plays again. */
export class PlayAgainEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/play-again';
  readonly authenticated = true;
  readonly #playAgain: PlayAgainUseCase;
  readonly #runCommand: RunCommand;

  constructor(playAgain: PlayAgainUseCase, runCommand: RunCommand) {
    this.#playAgain = playAgain;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#playAgain.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
      }),
    );
    instruments().sentGames.add(1, { fact: 'played-again' });
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/members/:memberId/stop-waiting: the sender stops waiting for a member still missing. */
export class StopWaitingEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/members/:memberId/stop-waiting';
  readonly authenticated = true;
  readonly #stopWaiting: StopWaitingUseCase;
  readonly #runCommand: RunCommand;

  constructor(stopWaiting: StopWaitingUseCase, runCommand: RunCommand) {
    this.#stopWaiting = stopWaiting;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { closing } = parseBody(StopWaitingRequestDto, req.body);
    await this.#runCommand(() =>
      this.#stopWaiting.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        memberId: String(req.params.memberId),
        closing,
      }),
    );
    instruments().sentGames.add(1, { fact: 'stopped-waiting' });
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/members/:memberId/wait-again: the sender waits for that member again. */
export class WaitAgainEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/members/:memberId/wait-again';
  readonly authenticated = true;
  readonly #waitAgain: WaitAgainUseCase;
  readonly #runCommand: RunCommand;

  constructor(waitAgain: WaitAgainUseCase, runCommand: RunCommand) {
    this.#waitAgain = waitAgain;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#waitAgain.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        memberId: String(req.params.memberId),
      }),
    );
    instruments().sentGames.add(1, { fact: 'waited-again' });
    res.status(204).end();
  }
}

/** DELETE /sent-games/:sentGameId: the sender deletes the game while nobody else has answered. */
export class DeleteSentGameEndpoint implements HttpEndpoint {
  readonly method = 'delete';
  readonly path = '/sent-games/:sentGameId';
  readonly authenticated = true;
  readonly #deleteSentGame: DeleteSentGameUseCase;
  readonly #runCommand: RunCommand;

  constructor(deleteSentGame: DeleteSentGameUseCase, runCommand: RunCommand) {
    this.#deleteSentGame = deleteSentGame;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#deleteSentGame.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
      }),
    );
    instruments().sentGames.add(1, { fact: 'deleted' });
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/close: the sender closes the game now, for everyone. */
export class CloseNowEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/close';
  readonly authenticated = true;
  readonly #closeNow: CloseNowUseCase;
  readonly #runCommand: RunCommand;

  constructor(closeNow: CloseNowUseCase, runCommand: RunCommand) {
    this.#closeNow = closeNow;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    await this.#runCommand(() =>
      this.#closeNow.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
      }),
    );
    res.status(204).end();
  }
}

/** PUT /sent-games/:sentGameId/likes/:position: likes the dilemma of a reveal, or takes it back. */
export class LikeSentDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/sent-games/:sentGameId/likes/:position';
  readonly authenticated = true;
  readonly #likeSentDilemma: LikeSentDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(likeSentDilemma: LikeSentDilemmaUseCase, runCommand: RunCommand) {
    this.#likeSentDilemma = likeSentDilemma;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { liked } = parseBody(LikeSentDilemmaRequestDto, req.body);
    const position = Number(req.params.position);
    await this.#runCommand(() =>
      this.#likeSentDilemma.execute({
        identity: identityOf(res),
        sentGameId: String(req.params.sentGameId),
        position: Number.isInteger(position) && position >= 0 ? position : -1,
        liked,
      }),
    );
    res.status(204).end();
  }
}

/** POST /sent-games/:sentGameId/shares: a member shared a reminder, or that the result is ready. */
export class ShareSentGameEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/sent-games/:sentGameId/shares';
  readonly authenticated = true;
  readonly #recordSentGameShare: RecordSentGameShareUseCase;

  constructor(recordSentGameShare: RecordSentGameShareUseCase) {
    this.#recordSentGameShare = recordSentGameShare;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { what } = parseBody(ShareSentGameRequestDto, req.body);
    await this.#recordSentGameShare.execute({
      identity: identityOf(res),
      sentGameId: String(req.params.sentGameId),
      what,
    });
    res.status(204).end();
  }
}

/**
 * GET /dilemmas-to-send: the dilemmas of the catalog that suit the game the sender sets up, to choose
 * the dilemma of a specific round, twenty at a time.
 */
export class SearchDilemmasToSendEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/dilemmas-to-send';
  readonly authenticated = true;
  readonly #search: SearchDilemmasToSendUseCase;

  constructor(search: SearchDilemmasToSendUseCase) {
    this.#search = search;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { language, adultsOnly, compromising, category, q, after } = parseBody(
      SearchDilemmasToSendQueryDto,
      req.query,
    );
    const page = await this.#search.execute({
      identity: identityOf(res),
      language,
      adultsOnly: adultsOnly === 'true',
      compromisingDilemmas: compromising === 'true',
      ...(category && { category }),
      ...(q && { text: q }),
      ...(after && { after }),
    });
    res.status(200).json(
      SearchDilemmasResponseDto.parse({
        dilemmas: page.dilemmas.map(
          ({
            dilemmaId,
            text,
            minimumAge,
            compromising: isCompromising,
            category: of,
            tags,
            optionCount,
          }) => ({
            dilemmaId,
            text,
            minimumAge,
            compromising: isCompromising,
            category: of,
            tags,
            optionCount,
          }),
        ),
        ...(page.next !== undefined && { next: page.next }),
      }),
    );
  }
}
