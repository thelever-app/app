import type {
  CastDailyVoteUseCase,
  GetDailyClassicDilemmaUseCase,
  GetDailyDilemmasUseCase,
} from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import {
  CastDailyVoteRequestDto,
  CastDailyVoteResponseDto,
  DailyClassicDilemmaQueryDto,
  DailyClassicDilemmaResponseDto,
  DailyDilemmasQueryDto,
  DailyDilemmasResponseDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';
import { instruments } from '../telemetry/instruments.ts';

/** GET /daily-dilemmas?day=…&language=…: the daily dilemmas of the day of the device that calls. */
export class GetDailyDilemmasEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/daily-dilemmas';
  readonly authenticated = true;
  readonly #getDailyDilemmas: GetDailyDilemmasUseCase;
  readonly #seals: SealProvider;

  constructor(getDailyDilemmas: GetDailyDilemmasUseCase, seals: SealProvider) {
    this.#getDailyDilemmas = getDailyDilemmas;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { day, language } = parseBody(DailyDilemmasQueryDto, req.query);
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const dilemmas = await this.#getDailyDilemmas.execute({
      identity,
      day,
      language,
      underEighteen,
    });
    res.status(200).json(DailyDilemmasResponseDto.parse({ dilemmas }));
  }
}

/**
 * GET /daily-dilemmas/classic?day=…&language=…: the classic daily dilemma of the day of a device, for
 * the widget other websites embed. It needs no token: it shows only what anyone may see before
 * playing, its text and its options.
 */
export class GetDailyClassicDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/daily-dilemmas/classic';
  readonly authenticated = false;
  readonly #getDailyClassicDilemma: GetDailyClassicDilemmaUseCase;

  constructor(getDailyClassicDilemma: GetDailyClassicDilemmaUseCase) {
    this.#getDailyClassicDilemma = getDailyClassicDilemma;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { day, language } = parseBody(DailyClassicDilemmaQueryDto, req.query);
    const dilemma = await this.#getDailyClassicDilemma.execute({ day, language });
    res.status(200).json(DailyClassicDilemmaResponseDto.parse({ dilemma }));
  }
}

/**
 * POST /daily-dilemmas/votes: the device votes a daily dilemma alone, with its prediction of the
 * world; it answers with the daily dilemmas of the day, the one voted with its result, and whether
 * to offer the daily reminder.
 */
export class CastDailyVoteEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/daily-dilemmas/votes';
  readonly authenticated = true;
  readonly #castDailyVote: CastDailyVoteUseCase;
  readonly #getDailyDilemmas: GetDailyDilemmasUseCase;
  readonly #seals: SealProvider;
  readonly #runCommand: RunCommand;

  constructor(
    castDailyVote: CastDailyVoteUseCase,
    getDailyDilemmas: GetDailyDilemmasUseCase,
    seals: SealProvider,
    runCommand: RunCommand,
  ) {
    this.#castDailyVote = castDailyVote;
    this.#getDailyDilemmas = getDailyDilemmas;
    this.#seals = seals;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(CastDailyVoteRequestDto, req.body);
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const { offerReminder } = await this.#runCommand(() =>
      this.#castDailyVote.execute({ identity, ...body, underEighteen }),
    );
    instruments().dailyVotes.add(1, { ambience: body.ambience });
    const dilemmas = await this.#getDailyDilemmas.execute({
      identity,
      day: body.day,
      language: body.language,
      underEighteen,
    });
    res.status(201).json(CastDailyVoteResponseDto.parse({ dilemmas, offerReminder }));
  }
}
