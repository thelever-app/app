import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import type { VoteAloneUseCase } from '@thelever-app/dilemmas';
import type { SealProvider } from '@thelever-app/game';
import { VoteAloneQueryDto, VoteAloneRequestDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { recordFact } from '../../analytics/record-fact.ts';
import type { ContributeVote } from '../../research/contribute-vote.ts';
import { identityOf } from '../../http/authentication.ts';
import type { HttpEndpoint } from '../../http/http-endpoint.ts';
import { parseBody } from '../../http/parse-body.ts';
import type { RunCommand } from '../run-command.ts';

/**
 * POST /dilemmas/:publicId/vote: the caller votes alone the dilemma a link of the public web led
 * to, for its world result: once per version, already-voted the second time. With `for=catalog`,
 * one the catalog shows, as its preview: the seal tells whether the caller is under 18, and the
 * product analytics counts that they voted alone in the catalog. Without it, the analytics counts
 * that they voted a dilemma alone from its link or its page of the public web. Either way the vote
 * goes to the consent gate of the research dataset.
 */
export class VoteAloneEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/dilemmas/:publicId/vote';
  readonly authenticated = true;
  readonly #voteAlone: VoteAloneUseCase;
  readonly #sealProvider: SealProvider;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;
  readonly #contributeVote: ContributeVote;
  readonly #runCommand: RunCommand;

  constructor(
    voteAlone: VoteAloneUseCase,
    sealProvider: SealProvider,
    recordAnalyticsEvent: RecordAnalyticsEvent,
    contributeVote: ContributeVote,
    runCommand: RunCommand,
  ) {
    this.#voteAlone = voteAlone;
    this.#sealProvider = sealProvider;
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
    this.#contributeVote = contributeVote;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { optionId } = parseBody(VoteAloneRequestDto, req.body);
    const fromCatalog = parseBody(VoteAloneQueryDto, req.query).for === 'catalog';
    const identity = identityOf(res);
    const vote = await this.#voteAlone.execute({
      identity,
      publicId: String(req.params.publicId),
      optionId,
      ...(fromCatalog && {
        fromCatalog: { underEighteen: (await this.#sealProvider.sealFor(identity)).underEighteen },
      }),
    });
    await recordFact(this.#recordAnalyticsEvent, this.#runCommand, {
      identity,
      fact: { kind: fromCatalog ? 'catalog-voted-alone' : 'dilemma-voted-alone' },
    });
    await this.#contributeVote({
      ...vote,
      identity,
      votedFrom: fromCatalog ? 'catalog' : 'link',
      worldPrediction: null,
    });
    res.status(204).end();
  }
}
