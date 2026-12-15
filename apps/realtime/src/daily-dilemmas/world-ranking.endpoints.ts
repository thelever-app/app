import type {
  CanPredictTheWorldUseCase,
  ChooseWorldNicknameUseCase,
  GetWorldRankingUseCase,
  PredictTheWorldUseCase,
  ReportWorldNicknameUseCase,
} from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import {
  ChooseWorldNicknameRequestDto,
  PredictTheWorldRequestDto,
  ReportWorldNicknameRequestDto,
  WorldPredictionOfferQueryDto,
  WorldPredictionOfferResponseDto,
  WorldRankingQueryDto,
  WorldRankingResponseDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * GET /world-ranking?day=…&ambience=…: the world ranking of a daily dilemma in the week of the day
 * of the device, the spicy one only from 18.
 */
export class GetWorldRankingEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/world-ranking';
  readonly authenticated = true;
  readonly #getWorldRanking: GetWorldRankingUseCase;
  readonly #seals: SealProvider;

  constructor(getWorldRanking: GetWorldRankingUseCase, seals: SealProvider) {
    this.#getWorldRanking = getWorldRanking;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { day, ambience } = parseBody(WorldRankingQueryDto, req.query);
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const ranking = await this.#getWorldRanking.execute({ identity, day, ambience, underEighteen });
    res.status(200).json(WorldRankingResponseDto.parse(ranking));
  }
}

/** PUT /world-ranking/nickname: the device chooses its world nickname and avatar, or changes them. */
export class ChooseWorldNicknameEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/world-ranking/nickname';
  readonly authenticated = true;
  readonly #chooseWorldNickname: ChooseWorldNicknameUseCase;
  readonly #runCommand: RunCommand;

  constructor(chooseWorldNickname: ChooseWorldNicknameUseCase, runCommand: RunCommand) {
    this.#chooseWorldNickname = chooseWorldNickname;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { nickname, avatar } = parseBody(ChooseWorldNicknameRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() => this.#chooseWorldNickname.execute({ identity, nickname, avatar }));
    res.status(204).end();
  }
}

/** POST /world-ranking/reports: the device reports a world nickname to Moderation. */
export class ReportWorldNicknameEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/world-ranking/reports';
  readonly authenticated = true;
  readonly #reportWorldNickname: ReportWorldNicknameUseCase;
  readonly #runCommand: RunCommand;

  constructor(reportWorldNickname: ReportWorldNicknameUseCase, runCommand: RunCommand) {
    this.#reportWorldNickname = reportWorldNickname;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { nicknameId, reason, comment } = parseBody(ReportWorldNicknameRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#reportWorldNickname.execute({
        identity,
        nicknameId,
        reason,
        comment: comment ?? null,
      }),
    );
    res.status(204).end();
  }
}

/**
 * GET /daily-dilemmas/world-prediction?day=…&ambience=…: whether to offer whoever answered the
 * daily dilemma in a league to predict how the world will split it.
 */
export class WorldPredictionOfferEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/daily-dilemmas/world-prediction';
  readonly authenticated = true;
  readonly #canPredictTheWorld: CanPredictTheWorldUseCase;

  constructor(canPredictTheWorld: CanPredictTheWorldUseCase) {
    this.#canPredictTheWorld = canPredictTheWorld;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { day, ambience } = parseBody(WorldPredictionOfferQueryDto, req.query);
    const offered = await this.#canPredictTheWorld.execute({
      identity: identityOf(res),
      day,
      ambience,
    });
    res.status(200).json(WorldPredictionOfferResponseDto.parse({ offered }));
  }
}

/**
 * POST /daily-dilemmas/world-prediction: whoever answered the daily dilemma in a league predicts
 * how the world will split it, for its world points.
 */
export class PredictTheWorldEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/daily-dilemmas/world-prediction';
  readonly authenticated = true;
  readonly #predictTheWorld: PredictTheWorldUseCase;
  readonly #runCommand: RunCommand;

  constructor(predictTheWorld: PredictTheWorldUseCase, runCommand: RunCommand) {
    this.#predictTheWorld = predictTheWorld;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(PredictTheWorldRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() => this.#predictTheWorld.execute({ identity, ...body }));
    res.status(204).end();
  }
}
