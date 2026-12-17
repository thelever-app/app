import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import type { GiveFeedback } from '@thelever-app/feedback/published';
import { FeedbackOfferedRequestDto, GiveFeedbackRequestDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/** POST /feedback: the player tells the team what they think, whether or not they object to analytics. */
export class GiveFeedbackEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/feedback';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 5;
  readonly #giveFeedback: GiveFeedback;
  readonly #runCommand: RunCommand;

  constructor(giveFeedback: GiveFeedback, runCommand: RunCommand) {
    this.#giveFeedback = giveFeedback;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(GiveFeedbackRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() => this.#giveFeedback.execute({ identity, ...body }));
    res.status(204).end();
  }
}

/**
 * POST /feedback/offered: the device asked the player for feedback, which product analytics
 * counts, unless they object to it.
 */
export class FeedbackOfferedEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/feedback/offered';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 5;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;
  readonly #runCommand: RunCommand;

  constructor(recordAnalyticsEvent: RecordAnalyticsEvent, runCommand: RunCommand) {
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { moment } = parseBody(FeedbackOfferedRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'feedback-offered', moment } }),
    );
    res.status(204).end();
  }
}
