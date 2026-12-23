import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import type { CastDailyVoteUseCase, GetDailyDilemmasUseCase } from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import {
  CastDailyVoteRequestDto,
  CastDailyVoteResponseDto,
  DailyDilemmasQueryDto,
  DailyDilemmasResponseDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { recordFact } from '../analytics/record-fact.ts';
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
 * POST /daily-dilemmas/votes: the device votes a daily dilemma alone, with its prediction of the
 * world; it answers with the daily dilemmas of the day, the one voted with its result, and whether
 * to offer the daily reminder. The product analytics counts that it voted alone, and the ambience.
 */
export class CastDailyVoteEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/daily-dilemmas/votes';
  readonly authenticated = true;
  readonly #castDailyVote: CastDailyVoteUseCase;
  readonly #getDailyDilemmas: GetDailyDilemmasUseCase;
  readonly #seals: SealProvider;
  readonly #runCommand: RunCommand;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;

  constructor(
    castDailyVote: CastDailyVoteUseCase,
    getDailyDilemmas: GetDailyDilemmasUseCase,
    seals: SealProvider,
    runCommand: RunCommand,
    recordAnalyticsEvent: RecordAnalyticsEvent,
  ) {
    this.#castDailyVote = castDailyVote;
    this.#getDailyDilemmas = getDailyDilemmas;
    this.#seals = seals;
    this.#runCommand = runCommand;
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(CastDailyVoteRequestDto, req.body);
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const { offerReminder } = await this.#runCommand(() =>
      this.#castDailyVote.execute({ identity, ...body, underEighteen }),
    );
    instruments().dailyVotes.add(1, { ambience: body.ambience });
    await recordFact(this.#recordAnalyticsEvent, this.#runCommand, {
      identity,
      fact: { kind: 'daily-voted-alone', ambience: body.ambience },
    });
    const dilemmas = await this.#getDailyDilemmas.execute({
      identity,
      day: body.day,
      language: body.language,
      underEighteen,
    });
    res.status(201).json(CastDailyVoteResponseDto.parse({ dilemmas, offerReminder }));
  }
}
