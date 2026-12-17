import {
  type DeleteDilemmaUseCase,
  DilemmaRejectedByFilterError,
  type DiscardDilemmaChangesUseCase,
  type GetMyDilemmaUseCase,
  type ListMyDilemmasUseCase,
  type PreviewDilemmaUseCase,
  type SaveDilemmaUseCase,
} from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import {
  FilterReasonDto,
  MyDilemmaQueryDto,
  MyDilemmaResponseDto,
  MyDilemmasResponseDto,
  PreviewDilemmaRequestDto,
  PreviewDilemmaResponseDto,
  SaveDilemmaRequestDto,
  SaveDilemmaResponseDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { accountOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * How many previews and saves a minute each player may ask for: each one asks the automatic filter,
 * and a save asks the translator too, which cost.
 */
const REVIEWS_PER_MINUTE = 10;

/**
 * POST /my-dilemmas/preview: the automatic filter reviews and classifies what a player wrote, before
 * they save it. Only with an account.
 */
export class PreviewDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/my-dilemmas/preview';
  readonly authenticated = true;
  readonly perIdentityPerMinute = REVIEWS_PER_MINUTE;
  readonly #preview: PreviewDilemmaUseCase;
  readonly #seals: SealProvider;

  constructor(preview: PreviewDilemmaUseCase, seals: SealProvider) {
    this.#preview = preview;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    const { text, options, language } = parseBody(PreviewDilemmaRequestDto, req.body);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const output = await this.#preview.execute({
      identity,
      text,
      options,
      readerLanguage: language,
      underEighteen,
    });
    res.status(200).json(
      PreviewDilemmaResponseDto.parse({
        verdict: output.verdict,
        reasons: output.reasons.map((reason) => FilterReasonDto.parse(reason)),
        classification: output.classification,
        // A correction that could not be saved, longer than the limits, is not offered.
        corrected:
          output.corrected &&
          SaveDilemmaRequestDto.safeParse({
            text: output.corrected.text,
            options: output.corrected.options.map((option) => ({ text: option })),
            language,
          }).success
            ? output.corrected
            : null,
        adultsOnlyForAMinor: output.adultsOnlyForAMinor,
      }),
    );
  }
}

/** What saving answers: saved, or rejected by the filter with its reasons, and not saved. */
async function saved(
  save: () => Promise<Awaited<ReturnType<SaveDilemmaUseCase['execute']>>>,
): Promise<SaveDilemmaResponseDto> {
  try {
    return { result: 'saved', ...(await save()) };
  } catch (error) {
    if (!(error instanceof DilemmaRejectedByFilterError)) throw error;
    return {
      result: 'rejected',
      reasons: error.reasons.map((reason) => FilterReasonDto.parse(reason)),
    };
  }
}

/** POST /my-dilemmas: a player saves a new private dilemma from the preview. */
export class CreateDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/my-dilemmas';
  readonly authenticated = true;
  readonly perIdentityPerMinute = REVIEWS_PER_MINUTE;
  readonly #save: SaveDilemmaUseCase;
  readonly #seals: SealProvider;

  /** The use case keeps what it saves in a transaction of its own, after the filter answers. */
  constructor(save: SaveDilemmaUseCase, seals: SealProvider) {
    this.#save = save;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    const { text, options, language } = parseBody(SaveDilemmaRequestDto, req.body);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const body = await saved(() =>
      this.#save.execute({
        identity,
        text,
        options: options.map(({ text: option }) => ({ text: option })),
        readerLanguage: language,
        underEighteen,
      }),
    );
    res.status(body.result === 'saved' ? 201 : 200).json(SaveDilemmaResponseDto.parse(body));
  }
}

/** PUT /my-dilemmas/:dilemmaId: a player saves changes of one of their private dilemmas. */
export class EditDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/my-dilemmas/:dilemmaId';
  readonly authenticated = true;
  readonly perIdentityPerMinute = REVIEWS_PER_MINUTE;
  readonly #save: SaveDilemmaUseCase;
  readonly #seals: SealProvider;

  /** The use case keeps what it saves in a transaction of its own, after the filter answers. */
  constructor(save: SaveDilemmaUseCase, seals: SealProvider) {
    this.#save = save;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    const { text, options, language } = parseBody(SaveDilemmaRequestDto, req.body);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const body = await saved(() =>
      this.#save.execute({
        identity,
        dilemmaId: String(req.params.dilemmaId),
        text,
        options: options.map(({ id, text: option }) => ({
          ...(id !== undefined && { id }),
          text: option,
        })),
        readerLanguage: language,
        underEighteen,
      }),
    );
    res.status(200).json(SaveDilemmaResponseDto.parse(body));
  }
}

/** GET /my-dilemmas: the private dilemmas of the player, those that need them first. */
export class ListMyDilemmasEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/my-dilemmas';
  readonly authenticated = true;
  readonly #list: ListMyDilemmasUseCase;

  constructor(list: ListMyDilemmasUseCase) {
    this.#list = list;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const dilemmas = await this.#list.execute({ identity: accountOf(res) });
    res.status(200).json(MyDilemmasResponseDto.parse({ dilemmas }));
  }
}

/** GET /my-dilemmas/:dilemmaId?language=…: one of their dilemmas, with how it is doing. */
export class GetMyDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/my-dilemmas/:dilemmaId';
  readonly authenticated = true;
  readonly #get: GetMyDilemmaUseCase;

  constructor(get: GetMyDilemmaUseCase) {
    this.#get = get;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { language } = parseBody(MyDilemmaQueryDto, req.query);
    const dilemma = await this.#get.execute({
      identity: accountOf(res),
      dilemmaId: String(req.params.dilemmaId),
      readerLanguage: language,
    });
    res.status(200).json(
      MyDilemmaResponseDto.parse({
        ...dilemma,
        rejection: dilemma.rejection && {
          ...dilemma.rejection,
          decidedAt: dilemma.rejection.decidedAt.toISOString(),
        },
      }),
    );
  }
}

/** POST /my-dilemmas/:dilemmaId/discard-changes: a player discards the changes in review. */
export class DiscardDilemmaChangesEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/my-dilemmas/:dilemmaId/discard-changes';
  readonly authenticated = true;
  readonly #discard: DiscardDilemmaChangesUseCase;
  readonly #runCommand: RunCommand;

  constructor(discard: DiscardDilemmaChangesUseCase, runCommand: RunCommand) {
    this.#discard = discard;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    await this.#runCommand(() =>
      this.#discard.execute({ identity, dilemmaId: String(req.params.dilemmaId) }),
    );
    res.status(204).end();
  }
}

/**
 * DELETE /my-dilemmas/:dilemmaId: a player deletes one of their private dilemmas, and the rounds of
 * the open rooms that had it are left empty.
 */
export class DeleteDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'delete';
  readonly path = '/my-dilemmas/:dilemmaId';
  readonly authenticated = true;
  readonly #delete: DeleteDilemmaUseCase;
  readonly #runCommand: RunCommand;

  constructor(remove: DeleteDilemmaUseCase, runCommand: RunCommand) {
    this.#delete = remove;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    await this.#runCommand(() =>
      this.#delete.execute({ identity, dilemmaId: String(req.params.dilemmaId) }),
    );
    res.status(204).end();
  }
}
