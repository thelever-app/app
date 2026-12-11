import { FirstAccess } from '../../domain/entities/first-access.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { RequestCodeVO } from '../../domain/vos/request-code.vo.ts';
import { FirstAccessNotBegunError } from '../errors/first-access-not-begun.error.ts';
import { freeRequestCode } from '../free-request-code.ts';
import type { ConsentsToCopy } from '../ports/consents-to-copy.port.ts';
import type { FirstAccessRepository } from '../ports/first-access-repository.port.ts';

export interface SignOutInput {
  /** The identity of the account the device signed out of, from its verified token. */
  readonly account: string;
  /** The new identity of the device, from its verified token. */
  readonly device: string;
}

export interface SignOutDependencies {
  readonly firstAccesses: FirstAccessRepository;
  readonly consents: readonly ConsentsToCopy[];
  readonly clock: Clock;
  readonly randomness: Randomness;
}

/**
 * A device signed out of an account and goes on with a new identity: it keeps the first access
 * of the account, with a request code of its own, and a copy of its consents. Everything else
 * stays in the account.
 */
export class SignOutUseCase {
  readonly #firstAccesses: FirstAccessRepository;
  readonly #consents: readonly ConsentsToCopy[];
  readonly #clock: Clock;
  readonly #randomness: Randomness;

  constructor({ firstAccesses, consents, clock, randomness }: SignOutDependencies) {
    this.#firstAccesses = firstAccesses;
    this.#consents = consents;
    this.#clock = clock;
    this.#randomness = randomness;
  }

  async execute({ account, device }: SignOutInput): Promise<void> {
    const ofTheAccount = await this.#firstAccesses.findByIdentity(account);
    if (!ofTheAccount) throw new FirstAccessNotBegunError(account);
    const opened = await this.#firstAccesses.findByIdentity(device);
    const requestCode =
      (opened && RequestCodeVO.parse(opened.requestCode)) ??
      (await freeRequestCode(this.#firstAccesses, this.#randomness));
    await this.#firstAccesses.save(
      FirstAccess.continuing(ofTheAccount, {
        identity: device,
        now: this.#clock.now(),
        requestCode,
      }),
    );
    for (const consent of this.#consents) await consent.copy(account, device);
  }
}
