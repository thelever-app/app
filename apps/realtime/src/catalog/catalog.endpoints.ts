import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import type { ExploreCatalogUseCase, GetCatalogDilemmaUseCase } from '@thelever-app/dilemmas';
import type {
  LikeFromCatalogUseCase,
  ReportFromCatalogUseCase,
  SealProvider,
} from '@thelever-app/game';
import {
  CatalogDilemmaResponseDto,
  ExploreCatalogQueryDto,
  ExploreCatalogResponseDto,
  LikeFromCatalogRequestDto,
  ReportFromCatalogRequestDto,
  SearchCatalogRequestDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/** How many dilemmas each page of the catalog brings. */
const PAGE_SIZE = 20;

/**
 * GET /catalog?language=…: the public dilemmas a player explores, without an account. The seal of
 * whoever asks tells whether they are under 18, who never see a dilemma for adults.
 */
export class ExploreCatalogEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/catalog';
  readonly authenticated = true;
  readonly #explore: ExploreCatalogUseCase;
  readonly #seals: SealProvider;

  constructor(explore: ExploreCatalogUseCase, seals: SealProvider) {
    this.#explore = explore;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { language, order, q, categories, after } = parseBody(ExploreCatalogQueryDto, req.query);
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const page = await this.#explore.execute({
      identity,
      language,
      underEighteen,
      order: order ?? 'best',
      ...(q !== undefined && { text: q }),
      ...(categories !== undefined && { categories }),
      size: PAGE_SIZE,
      ...(after !== undefined && { after }),
    });
    res.status(200).json(ExploreCatalogResponseDto.parse(page));
  }
}

/**
 * POST /catalog/search: the dilemmas of the catalog with the filters of the player, without an
 * account. The seal of whoever asks tells whether they are under 18, who never get a dilemma for
 * adults, whatever they ask. The dilemmas they say they played are used here, and never kept.
 */
export class SearchCatalogEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/catalog/search';
  readonly authenticated = true;
  readonly #explore: ExploreCatalogUseCase;
  readonly #seals: SealProvider;

  constructor(explore: ExploreCatalogUseCase, seals: SealProvider) {
    this.#explore = explore;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { language, order, q, categories, content, playedDilemmaIds, after } = parseBody(
      SearchCatalogRequestDto,
      req.body,
    );
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const page = await this.#explore.execute({
      identity,
      language,
      underEighteen,
      order,
      ...(q !== undefined && { text: q }),
      ...(categories !== undefined && { categories }),
      ...(content !== undefined && { content }),
      ...(playedDilemmaIds !== undefined && { playedIds: playedDilemmaIds }),
      size: PAGE_SIZE,
      ...(after !== undefined && { after }),
    });
    res.status(200).json(ExploreCatalogResponseDto.parse(page));
  }
}

/**
 * POST /catalog/opened: the player opened the catalog, which product analytics counts, unless they
 * object to it. The device says it, once each time: every page, search and order asks for the
 * catalog again, and the home asks for it too.
 */
export class CatalogOpenedEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/catalog/opened';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 10;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;
  readonly #runCommand: RunCommand;

  constructor(recordAnalyticsEvent: RecordAnalyticsEvent, runCommand: RunCommand) {
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
    this.#runCommand = runCommand;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'catalog-opened' } }),
    );
    res.status(204).end();
  }
}

/** GET /catalog/:publicId: a public dilemma as its detail shows it, with how it is doing. */
export class CatalogDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/catalog/:publicId';
  readonly authenticated = true;
  readonly #get: GetCatalogDilemmaUseCase;
  readonly #seals: SealProvider;

  constructor(get: GetCatalogDilemmaUseCase, seals: SealProvider) {
    this.#get = get;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = identityOf(res);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const dilemma = await this.#get.execute({
      publicId: String(req.params.publicId),
      identity,
      underEighteen,
    });
    res.status(200).json(CatalogDilemmaResponseDto.parse(dilemma));
  }
}

/** PUT /catalog/:dilemmaId/like: the player likes a public dilemma from the catalog, or takes it back. */
export class LikeFromCatalogEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/catalog/:dilemmaId/like';
  readonly authenticated = true;
  readonly #like: LikeFromCatalogUseCase;
  readonly #runCommand: RunCommand;

  constructor(like: LikeFromCatalogUseCase, runCommand: RunCommand) {
    this.#like = like;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { liked } = parseBody(LikeFromCatalogRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#like.execute({ identity, dilemmaId: String(req.params.dilemmaId), liked }),
    );
    res.status(204).end();
  }
}

/** POST /catalog/:dilemmaId/reports: the player reports a public dilemma from its detail. */
export class ReportFromCatalogEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/catalog/:dilemmaId/reports';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 10;
  readonly #report: ReportFromCatalogUseCase;
  readonly #runCommand: RunCommand;

  constructor(report: ReportFromCatalogUseCase, runCommand: RunCommand) {
    this.#report = report;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { reason, comment, language } = parseBody(ReportFromCatalogRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#report.execute({
        identity,
        dilemmaId: String(req.params.dilemmaId),
        reason,
        comment: comment ?? null,
        language,
      }),
    );
    res.status(204).end();
  }
}
