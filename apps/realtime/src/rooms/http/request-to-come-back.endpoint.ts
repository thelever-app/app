import type {
  CancelRequestToComeBackUseCase,
  CheckRequestToComeBackUseCase,
  RequestToComeBackUseCase,
} from '@thelever-app/game';
import { RequestToComeBackResponseDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import type { KeyedLock } from '../../concurrency/keyed-lock.ts';
import { identityOf } from '../../http/authentication.ts';
import type { HttpEndpoint, HttpMethod } from '../../http/http-endpoint.ts';
import type { RunCommand } from '../run-command.ts';

const PATH = '/rooms/:roomId/requests-to-come-back';

/** Holds the room like the commands of its sockets do, since each call may change it. */
async function inTheRoom<T>(
  roomLock: KeyedLock,
  runCommand: RunCommand,
  roomId: string,
  work: () => Promise<T>,
): Promise<T> {
  const release = await roomLock.acquire(roomId);
  try {
    return await runCommand(work);
  } finally {
    release();
  }
}

/** POST: whoever was expelled asks the host to let them back in, as the player they were. */
export class RequestToComeBackEndpoint implements HttpEndpoint {
  readonly method: HttpMethod = 'post';
  readonly path = PATH;
  readonly authenticated = true;
  /** One request, and the few who try again; far more is a script. */
  readonly perIdentityPerMinute = 20;
  readonly #request: RequestToComeBackUseCase;
  readonly #roomLock: KeyedLock;
  readonly #runCommand: RunCommand;

  constructor(request: RequestToComeBackUseCase, roomLock: KeyedLock, runCommand: RunCommand) {
    this.#request = request;
    this.#roomLock = roomLock;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const roomId = String(req.params.roomId);
    const status = await inTheRoom(this.#roomLock, this.#runCommand, roomId, () =>
      this.#request.execute({ roomId, identity: identityOf(res) }),
    );
    res.status(202).json(RequestToComeBackResponseDto.parse({ status, joinedLate: false }));
  }
}

/** GET: who waits asks how their request goes, every couple of seconds, which keeps it alive. */
export class CheckRequestToComeBackEndpoint implements HttpEndpoint {
  readonly method: HttpMethod = 'get';
  readonly path = PATH;
  readonly authenticated = true;
  /** Every 2 seconds while waiting, with room to spare. */
  readonly perIdentityPerMinute = 60;
  readonly #check: CheckRequestToComeBackUseCase;
  readonly #roomLock: KeyedLock;
  readonly #runCommand: RunCommand;

  constructor(check: CheckRequestToComeBackUseCase, roomLock: KeyedLock, runCommand: RunCommand) {
    this.#check = check;
    this.#roomLock = roomLock;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const roomId = String(req.params.roomId);
    const status = await inTheRoom(this.#roomLock, this.#runCommand, roomId, () =>
      this.#check.execute({ roomId, identity: identityOf(res) }),
    );
    res.status(200).json(RequestToComeBackResponseDto.parse(status));
  }
}

/** DELETE: who waits stops asking, from the screen or as they leave it. */
export class CancelRequestToComeBackEndpoint implements HttpEndpoint {
  readonly method: HttpMethod = 'delete';
  readonly path = PATH;
  readonly authenticated = true;
  readonly perIdentityPerMinute = 20;
  readonly #cancel: CancelRequestToComeBackUseCase;
  readonly #roomLock: KeyedLock;
  readonly #runCommand: RunCommand;

  constructor(cancel: CancelRequestToComeBackUseCase, roomLock: KeyedLock, runCommand: RunCommand) {
    this.#cancel = cancel;
    this.#roomLock = roomLock;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const roomId = String(req.params.roomId);
    await inTheRoom(this.#roomLock, this.#runCommand, roomId, () =>
      this.#cancel.execute({ roomId, identity: identityOf(res) }),
    );
    res.status(204).end();
  }
}
