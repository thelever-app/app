import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import { TheLeverSharedRequestDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * POST /thelever-shares: the player chose to share TheLever with another group there, and how it
 * ended on the device, which product analytics counts, unless they object to it. Who it was sent
 * to never leaves the device.
 */
export class TheLeverSharedEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/thelever-shares';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 5;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;
  readonly #runCommand: RunCommand;

  constructor(recordAnalyticsEvent: RecordAnalyticsEvent, runCommand: RunCommand) {
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { moment, outcome } = parseBody(TheLeverSharedRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#recordAnalyticsEvent.execute({
        identity,
        fact: { kind: 'thelever-shared', moment, outcome },
      }),
    );
    res.status(204).end();
  }
}
