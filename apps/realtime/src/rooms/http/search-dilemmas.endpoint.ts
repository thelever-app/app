import type { SearchDilemmasUseCase } from '@thelever-app/game';
import { SearchDilemmasQueryDto, SearchDilemmasResponseDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../../http/authentication.ts';
import type { HttpEndpoint } from '../../http/http-endpoint.ts';
import { parseBody } from '../../http/parse-body.ts';

/**
 * GET /rooms/:roomId/dilemmas: the dilemmas of the catalog that suit the room, twenty at a time,
 * for a player of the room to pick or add one, the best matches of what they typed first. Only whoever asks sees the answer, so it is not a message of the room.
 */
export class SearchDilemmasEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/rooms/:roomId/dilemmas';
  readonly authenticated = true;
  readonly #searchDilemmas: SearchDilemmasUseCase;

  constructor(searchDilemmas: SearchDilemmasUseCase) {
    this.#searchDilemmas = searchDilemmas;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { category, q, after, mine } = parseBody(SearchDilemmasQueryDto, req.query);
    const page = await this.#searchDilemmas.execute({
      roomId: String(req.params.roomId),
      identity: identityOf(res),
      ...(category && { category }),
      ...(q && { text: q }),
      ...(after && { after }),
      mine: mine === 'true',
    });
    // What the lobby shows: the picker marks those for adults and the compromising ones.
    res.status(200).json(
      SearchDilemmasResponseDto.parse({
        dilemmas: page.dilemmas.map(
          ({ dilemmaId, text, minimumAge, compromising, category, tags, optionCount }) => ({
            dilemmaId,
            text,
            minimumAge,
            compromising,
            category,
            tags,
            optionCount,
          }),
        ),
        ...(page.next !== undefined && { next: page.next }),
      }),
    );
  }
}
