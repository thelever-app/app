import type { ErrorCodeDto, HttpErrorDto } from '@thelever-app/protocol';
import type { ErrorRequestHandler } from 'express';
import { InvalidBodyError } from './parse-body.ts';

/** The status each code is answered with; any other code a client causes is a conflict. */
const STATUS: Partial<Record<ErrorCodeDto, number>> = {
  'invalid-message': 400,
  'nickname-missing': 400,
  'duplicate-dilemma': 400,
  'invalid-token': 401,
  'invalid-app-check': 401,
  'invalid-access-code': 403,
  'invalid-avatar': 400,
  'invalid-room-setting': 400,
  'invalid-page': 400,
  'player-not-in-room': 403,
  'room-not-found': 404,
  'room-code-not-found': 404,
  'dilemma-not-found': 404,
  'dilemma-only-for-adults': 403,
  'option-not-in-dilemma': 400,
  'first-access-required': 403,
  'blocked-country': 403,
  'adults-only-room': 403,
  'minor-in-room': 403,
  'invalid-declared-age': 400,
  'month-of-birth-needed': 422,
  'invalid-notice': 400,
  'too-many-notices': 429,
  'too-many-requests': 429,
  'moderation-notice-not-found': 404,
  'player-expelled': 403,
  'not-expelled': 403,
  'sent-game-not-found': 404,
  'member-not-found': 404,
  'adults-only-sent-game': 403,
  'not-a-member': 403,
  'duplicate-nickname': 400,
  'too-many-members': 400,
  'invalid-deadline': 400,
};

/** Whether Express could not read the body as JSON. */
function isUnreadableBody(error: unknown): boolean {
  return (error as { type?: unknown } | null)?.type === 'entity.parse.failed';
}

/**
 * Answers every error a client can cause with its stable code, the same one the sockets send.
 * `codeOf` tells which errors those are; the rest is a fault of the server and goes on to Express.
 */
export function httpErrorHandler(
  codeOf: (error: unknown) => ErrorCodeDto | undefined,
): ErrorRequestHandler {
  return (error, _req, res, next) => {
    const code =
      error instanceof InvalidBodyError || isUnreadableBody(error)
        ? 'invalid-message'
        : codeOf(error);
    if (!code) {
      next(error);
      return;
    }
    const body: HttpErrorDto = { code };
    res.status(STATUS[code] ?? 409).json(body);
  };
}
