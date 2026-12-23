import {
  type CancelPublicationUseCase,
  type CorrectTranslationUseCase,
  type DeleteDilemmaUseCase,
  DilemmaRejectedByFilterError,
  type DiscardDilemmaChangesUseCase,
  type GetCreatorBlockUseCase,
  type GetMyDilemmaUseCase,
  type ListMyDilemmasUseCase,
  type MakeDilemmaPrivateUseCase,
  type PreviewDilemmaUseCase,
  type PublishDilemmaUseCase,
  type SaveDilemmaUseCase,
} from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import {
  CorrectTranslationRequestDto,
  CorrectTranslationResponseDto,
  FilterReasonDto,
  LanguageDto,
  MyDilemmaQueryDto,
  MyDilemmaResponseDto,
  MyDilemmasQueryDto,
  MyDilemmasResponseDto,
  PreviewDilemmaRequestDto,
  PreviewDilemmaResponseDto,
  PublishDilemmaRequestDto,
  PublishDilemmaResponseDto,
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

interface RejectedByTheFilter {
  readonly result: 'rejected';
  readonly reasons: FilterReasonDto[];
}

/** What the command answers, or that the filter rejected it, with its reasons: nothing was kept. */
async function unlessRejected<T>(command: () => Promise<T>): Promise<T | RejectedByTheFilter> {
  try {
    return await command();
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
    const body = await unlessRejected(async () => ({
      result: 'saved' as const,
      ...(await this.#save.execute({
        identity,
        text,
        options: options.map(({ text: option }) => ({ text: option })),
        readerLanguage: language,
        underEighteen,
      })),
    }));
    res.status(body.result === 'saved' ? 201 : 200).json(SaveDilemmaResponseDto.parse(body));
  }
}

/**
 * PUT /my-dilemmas/:dilemmaId: a player saves changes of one of their dilemmas. A public one goes
 * back to the exploration.
 */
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
    const body = await unlessRejected(async () => ({
      result: 'saved' as const,
      ...(await this.#save.execute({
        identity,
        dilemmaId: String(req.params.dilemmaId),
        text,
        options: options.map(({ id, text: option }) => ({
          ...(id !== undefined && { id }),
          text: option,
        })),
        readerLanguage: language,
        underEighteen,
      })),
    }));
    res.status(200).json(SaveDilemmaResponseDto.parse(body));
  }
}

/**
 * GET /my-dilemmas?language=…: the dilemmas of the player, those that need them first, and why the
 * curation team blocked them from creating more, if it did.
 */
export class ListMyDilemmasEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/my-dilemmas';
  readonly authenticated = true;
  readonly #list: ListMyDilemmasUseCase;
  readonly #getBlock: GetCreatorBlockUseCase;

  constructor(list: ListMyDilemmasUseCase, getBlock: GetCreatorBlockUseCase) {
    this.#list = list;
    this.#getBlock = getBlock;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    const { language } = parseBody(MyDilemmasQueryDto, req.query);
    const dilemmas = await this.#list.execute({ identity });
    const block = await this.#getBlock.execute(identity);
    res.status(200).json(
      MyDilemmasResponseDto.parse({
        dilemmas,
        blocked: block && {
          facts: block.facts[language],
          rule: block.rule,
          decidedAt: block.decidedAt.toISOString(),
        },
      }),
    );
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
 * DELETE /my-dilemmas/:dilemmaId: a player deletes one of their dilemmas, private or public, and the rounds of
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

/**
 * POST /my-dilemmas/:dilemmaId/publish: a player publishes a private dilemma in the catalog. The
 * automatic filter reviews it and its translations, so it counts as a save.
 */
export class PublishDilemmaEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/my-dilemmas/:dilemmaId/publish';
  readonly authenticated = true;
  readonly perIdentityPerMinute = REVIEWS_PER_MINUTE;
  readonly #publish: PublishDilemmaUseCase;
  readonly #seals: SealProvider;

  /** The use case keeps what it publishes in a transaction of its own, after the filter answers. */
  constructor(publish: PublishDilemmaUseCase, seals: SealProvider) {
    this.#publish = publish;
    this.#seals = seals;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    const { language } = parseBody(PublishDilemmaRequestDto, req.body);
    const { underEighteen } = await this.#seals.sealFor(identity);
    const body = await unlessRejected(async () => ({
      result: 'published' as const,
      ...(await this.#publish.execute({
        identity,
        dilemmaId: String(req.params.dilemmaId),
        readerLanguage: language,
        underEighteen,
      })),
    }));
    res.status(200).json(PublishDilemmaResponseDto.parse(body));
  }
}

/**
 * POST /my-dilemmas/:dilemmaId/cancel-publication: a player no longer wants a dilemma that waits
 * for the curation team published: it stays private.
 */
export class CancelPublicationEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/my-dilemmas/:dilemmaId/cancel-publication';
  readonly authenticated = true;
  readonly #cancel: CancelPublicationUseCase;
  readonly #runCommand: RunCommand;

  constructor(cancel: CancelPublicationUseCase, runCommand: RunCommand) {
    this.#cancel = cancel;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    await this.#runCommand(() =>
      this.#cancel.execute({ identity, dilemmaId: String(req.params.dilemmaId) }),
    );
    res.status(204).end();
  }
}

/**
 * POST /my-dilemmas/:dilemmaId/make-private: a player takes a public dilemma out of the catalog. It
 * keeps its likes, and the rounds of the open rooms that had it are left empty.
 */
export class MakeDilemmaPrivateEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/my-dilemmas/:dilemmaId/make-private';
  readonly authenticated = true;
  readonly #makePrivate: MakeDilemmaPrivateUseCase;

  /** The use case keeps what it changes in a transaction of its own. */
  constructor(makePrivate: MakeDilemmaPrivateUseCase) {
    this.#makePrivate = makePrivate;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    await this.#makePrivate.execute({ identity, dilemmaId: String(req.params.dilemmaId) });
    res.status(204).end();
  }
}

/**
 * PUT /my-dilemmas/:dilemmaId/translations/:language: a player reviews an automatic translation of
 * a private dilemma. The automatic filter reviews what they correct, so it counts as a save.
 */
export class CorrectTranslationEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/my-dilemmas/:dilemmaId/translations/:language';
  readonly authenticated = true;
  readonly perIdentityPerMinute = REVIEWS_PER_MINUTE;
  readonly #correct: CorrectTranslationUseCase;

  constructor(correct: CorrectTranslationUseCase) {
    this.#correct = correct;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = accountOf(res);
    const language = parseBody(LanguageDto, req.params.language);
    const body = parseBody(CorrectTranslationRequestDto, req.body);
    const answer = await unlessRejected(async () => {
      await this.#correct.execute({
        identity,
        dilemmaId: String(req.params.dilemmaId),
        language,
        text: body.text,
        options: body.options,
        readerLanguage: body.language,
      });
      return { result: 'saved' as const };
    });
    res.status(200).json(CorrectTranslationResponseDto.parse(answer));
  }
}
