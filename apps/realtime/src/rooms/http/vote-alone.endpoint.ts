import type { VoteAloneUseCase } from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import { VoteAloneQueryDto, VoteAloneRequestDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../../http/authentication.ts';
import type { HttpEndpoint } from '../../http/http-endpoint.ts';
import { parseBody } from '../../http/parse-body.ts';

/**
 * POST /dilemmas/:publicId/vote: the caller votes alone the dilemma a link of the public web led
 * to, for its world result: once per version, already-voted the second time. With `for=catalog`,
 * one the catalog shows, as its preview: the seal tells whether the caller is under 18.
 */
export class VoteAloneEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/dilemmas/:publicId/vote';
  readonly authenticated = true;
  readonly #voteAlone: VoteAloneUseCase;
  readonly #sealProvider: SealProvider;

  constructor(voteAlone: VoteAloneUseCase, sealProvider: SealProvider) {
    this.#voteAlone = voteAlone;
    this.#sealProvider = sealProvider;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { optionId } = parseBody(VoteAloneRequestDto, req.body);
    const fromCatalog = parseBody(VoteAloneQueryDto, req.query).for === 'catalog';
    const identity = identityOf(res);
    await this.#voteAlone.execute({
      identity,
      publicId: String(req.params.publicId),
      optionId,
      ...(fromCatalog && {
        fromCatalog: { underEighteen: (await this.#sealProvider.sealFor(identity)).underEighteen },
      }),
    });
    res.status(204).end();
  }
}
