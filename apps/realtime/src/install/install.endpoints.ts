import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import { InstallOfferRequestDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * POST /install/offered: the device offered the player to install TheLever there, which product
 * analytics counts, unless they object to it.
 */
export class InstallOfferedEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/install/offered';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 5;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;
  readonly #runCommand: RunCommand;

  constructor(recordAnalyticsEvent: RecordAnalyticsEvent, runCommand: RunCommand) {
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { moment } = parseBody(InstallOfferRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'install-offered', moment } }),
    );
    res.status(204).end();
  }
}

/**
 * POST /install/accepted: the player installed TheLever from that offer, which product analytics
 * counts, unless they object to it.
 */
export class InstallAcceptedEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/install/accepted';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 5;
  readonly #recordAnalyticsEvent: RecordAnalyticsEvent;
  readonly #runCommand: RunCommand;

  constructor(recordAnalyticsEvent: RecordAnalyticsEvent, runCommand: RunCommand) {
    this.#recordAnalyticsEvent = recordAnalyticsEvent;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { moment } = parseBody(InstallOfferRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() =>
      this.#recordAnalyticsEvent.execute({ identity, fact: { kind: 'install-accepted', moment } }),
    );
    res.status(204).end();
  }
}
