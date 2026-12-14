import type {
  GetDailyReminderUseCase,
  RecordDailyReminderOpenedUseCase,
  TurnOffDailyReminderUseCase,
  TurnOnDailyReminderUseCase,
} from '@thelever-app/dilemmas';
import { DailyReminderResponseDto, TurnOnDailyReminderRequestDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * GET /daily-reminder: whether the daily reminder of the device is on, with the public key its
 * browser subscribes to the notices with; none where this server sends no notices.
 */
export class GetDailyReminderEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/daily-reminder';
  readonly authenticated = true;
  readonly #getDailyReminder: GetDailyReminderUseCase;
  readonly #publicKey: string | null;

  constructor(getDailyReminder: GetDailyReminderUseCase, publicKey: string | null) {
    this.#getDailyReminder = getDailyReminder;
    this.#publicKey = publicKey;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const { on } = await this.#getDailyReminder.execute({ identity: identityOf(res) });
    res.status(200).json(DailyReminderResponseDto.parse({ on, publicKey: this.#publicKey }));
  }
}

/** PUT /daily-reminder: the device turns the daily reminder on, with its browser, clock and language. */
export class TurnOnDailyReminderEndpoint implements HttpEndpoint {
  readonly method = 'put';
  readonly path = '/daily-reminder';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 10;
  readonly #turnOn: TurnOnDailyReminderUseCase;
  readonly #runCommand: RunCommand;

  constructor(turnOn: TurnOnDailyReminderUseCase, runCommand: RunCommand) {
    this.#turnOn = turnOn;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const body = parseBody(TurnOnDailyReminderRequestDto, req.body);
    const identity = identityOf(res);
    await this.#runCommand(() => this.#turnOn.execute({ identity, ...body }));
    res.status(204).end();
  }
}

/** DELETE /daily-reminder: the device turns the daily reminder off. */
export class TurnOffDailyReminderEndpoint implements HttpEndpoint {
  readonly method = 'delete';
  readonly path = '/daily-reminder';
  readonly authenticated = true;
  readonly #turnOff: TurnOffDailyReminderUseCase;
  readonly #runCommand: RunCommand;

  constructor(turnOff: TurnOffDailyReminderUseCase, runCommand: RunCommand) {
    this.#turnOff = turnOff;
    this.#runCommand = runCommand;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const identity = identityOf(res);
    await this.#runCommand(() => this.#turnOff.execute({ identity }));
    res.status(204).end();
  }
}

/** POST /daily-reminder/opened: a notice opened the app. */
export class RecordDailyReminderOpenedEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/daily-reminder/opened';
  readonly authenticated = true;
  readonly perIdentityPerMinute = 10;
  readonly #recordOpened: RecordDailyReminderOpenedUseCase;
  readonly #runCommand: RunCommand;

  constructor(recordOpened: RecordDailyReminderOpenedUseCase, runCommand: RunCommand) {
    this.#recordOpened = recordOpened;
    this.#runCommand = runCommand;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const identity = identityOf(res);
    await this.#runCommand(() => this.#recordOpened.execute({ identity }));
    res.status(204).end();
  }
}
