import type {
  ForgottenPlayersUseCase,
  GetHistoryUseCase,
  HistoryEntry,
  KeepHistoryUseCase,
} from '@thelever-app/game';
import {
  ForgottenPlayersRequestDto,
  ForgottenPlayersResponseDto,
  HistoryResponseDto,
  HistoryUploadRequestDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { hasAccount, identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import { AccountRequiredError } from '../identity/account-errors.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/** How many times a minute a device calls the history: it uploads it in parts when it signs in. */
const HISTORY_CALLS_PER_MINUTE = 30;

/** The identity of the caller, who must have an account. */
function accountOf(res: Response): string {
  if (!hasAccount(res)) throw new AccountRequiredError();
  return identityOf(res);
}

/**
 * POST /history: the account keeps the games of the history the device kept, each once. Its
 * format is checked, not where it came from: it only changes the history of the account itself.
 */
export class UploadHistoryEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/history';
  readonly authenticated = true;
  readonly perIdentityPerMinute = HISTORY_CALLS_PER_MINUTE;
  /** The most entries an upload carries, with the longest texts. */
  readonly bodyLimit = '1mb';
  readonly #keepHistory: KeepHistoryUseCase;
  readonly #runCommand: RunCommand;

  constructor(keepHistory: KeepHistoryUseCase, runCommand: RunCommand) {
    this.#keepHistory = keepHistory;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { entries } = parseBody(HistoryUploadRequestDto, req.body);
    const identity = accountOf(res);
    await this.#runCommand(() =>
      this.#keepHistory.execute({
        identity,
        entries: entries.map((entry) => ({ ...entry, playedAt: new Date(entry.playedAt) })),
      }),
    );
    res.status(204).end();
  }
}

/** GET /history: the history of the account, the latest game first. */
export class GetHistoryEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/history';
  readonly authenticated = true;
  readonly perIdentityPerMinute = HISTORY_CALLS_PER_MINUTE;
  readonly #getHistory: GetHistoryUseCase;

  constructor(getHistory: GetHistoryUseCase) {
    this.#getHistory = getHistory;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const entries = await this.#getHistory.execute(accountOf(res));
    res.json(HistoryResponseDto.parse({ entries: entries.map(dtoOf) }));
  }
}

/**
 * POST /history/forgotten-players: which players of the history a device keeps deleted their
 * data, so it shows them as «Jugador» too. Any device asks, with an account or without.
 */
export class ForgottenPlayersEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/history/forgotten-players';
  readonly authenticated = true;
  readonly perIdentityPerMinute = HISTORY_CALLS_PER_MINUTE;
  readonly #forgottenPlayers: ForgottenPlayersUseCase;

  constructor(forgottenPlayers: ForgottenPlayersUseCase) {
    this.#forgottenPlayers = forgottenPlayers;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { playerIds } = parseBody(ForgottenPlayersRequestDto, req.body);
    const forgotten = await this.#forgottenPlayers.execute(playerIds);
    res.json(ForgottenPlayersResponseDto.parse({ forgotten }));
  }
}

/** The entry as the protocol carries it, which the response checks. */
function dtoOf(entry: HistoryEntry) {
  return { ...entry, playedAt: entry.playedAt.toISOString() };
}
