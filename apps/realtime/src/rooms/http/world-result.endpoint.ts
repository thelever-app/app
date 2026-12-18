import type { GetWorldResultUseCase } from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import { WorldResultQueryDto, WorldResultResponseDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../../http/authentication.ts';
import type { HttpEndpoint } from '../../http/http-endpoint.ts';
import { parseBody } from '../../http/parse-body.ts';

/**
 * GET /dilemmas/:publicId/world-result: how the world voted the dilemma, as published once a day,
 * for the option the device voted and its prediction, which it sends and nobody keeps. With
 * `for=catalog`, of one voted alone from the catalog: the seal tells whether the caller is under 18.
 */
export class WorldResultEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/dilemmas/:publicId/world-result';
  readonly authenticated = true;
  readonly #getWorldResult: GetWorldResultUseCase;
  readonly #sealProvider: SealProvider;

  constructor(getWorldResult: GetWorldResultUseCase, sealProvider: SealProvider) {
    this.#getWorldResult = getWorldResult;
    this.#sealProvider = sealProvider;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { option, prediction, for: purpose } = parseBody(WorldResultQueryDto, req.query);
    const result = await this.#getWorldResult.execute({
      publicId: String(req.params.publicId),
      optionId: option,
      prediction,
      ...(purpose === 'catalog' && {
        fromCatalog: {
          underEighteen: (await this.#sealProvider.sealFor(identityOf(res))).underEighteen,
        },
      }),
    });
    res.status(200).json(WorldResultResponseDto.parse(result));
  }
}
