import type { GoOnTomorrowUseCase } from '@thelever-app/game';
import { GoOnTomorrowRequestDto, GoOnTomorrowResponseDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import type { KeyedLock } from '../../concurrency/keyed-lock.ts';
import { identityOf } from '../../http/authentication.ts';
import type { HttpEndpoint } from '../../http/http-endpoint.ts';
import { parseBody } from '../../http/parse-body.ts';
import type { RunCommand } from '../run-command.ts';

/**
 * POST /rooms/:roomId/game-for-tomorrow: a player of a game that has ended sends the group a game
 * to go on tomorrow, or gets the one another player sent first. It holds the room as the commands
 * of its sockets do, so two who send it at once send one.
 */
export class GoOnTomorrowEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/rooms/:roomId/game-for-tomorrow';
  readonly authenticated = true;
  /** One per room, and the few who try again; far more is a script. */
  readonly perIdentityPerMinute = 5;
  readonly #goOnTomorrow: GoOnTomorrowUseCase;
  readonly #roomLock: KeyedLock;
  readonly #runCommand: RunCommand;

  constructor(goOnTomorrow: GoOnTomorrowUseCase, roomLock: KeyedLock, runCommand: RunCommand) {
    this.#goOnTomorrow = goOnTomorrow;
    this.#roomLock = roomLock;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { deadlineText } = parseBody(GoOnTomorrowRequestDto, req.body);
    const roomId = String(req.params.roomId);
    const release = await this.#roomLock.acquire(roomId);
    try {
      const { sentGameId, deadlineAt, senderNickname } = await this.#runCommand(() =>
        this.#goOnTomorrow.execute({ roomId, identity: identityOf(res), deadlineText }),
      );
      res.status(200).json(
        GoOnTomorrowResponseDto.parse({
          sentGameId,
          deadlineAt: deadlineAt.toISOString(),
          senderNickname,
        }),
      );
    } finally {
      release();
    }
  }
}
