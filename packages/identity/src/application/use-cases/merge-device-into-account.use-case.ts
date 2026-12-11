import { Account } from '../../domain/entities/account.ts';
import { FirstAccess } from '../../domain/entities/first-access.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { Randomness } from '../../domain/ports/randomness.port.ts';
import { RequestCodeVO } from '../../domain/vos/request-code.vo.ts';
import { freeRequestCode } from '../free-request-code.ts';
import type { AccountRepository } from '../ports/account-repository.port.ts';
import type { DataKeptOnSigningOut } from '../ports/data-kept-on-signing-out.port.ts';
import type { DataThatFollowsTheAccount } from '../ports/data-that-follows-the-account.port.ts';
import type { FirstAccessRepository } from '../ports/first-access-repository.port.ts';
import type { PersonalDataStore } from '../ports/personal-data-store.port.ts';

export interface MergeDeviceIntoAccountInput {
  /** The identity the device had before signing in, from its verified token. */
  readonly device: string;
  /** The identity of the account it signed in to, from its verified token. */
  readonly account: string;
}

export interface MergeDeviceIntoAccountDependencies {
  readonly accounts: AccountRepository;
  readonly data: readonly DataThatFollowsTheAccount[];
  /** The users of the authentication provider: the device no longer signs in as its own. */
  readonly identityProvider: PersonalDataStore;
  readonly firstAccesses: FirstAccessRepository;
  /** The consents that go with a first access, which an account that had none gets a copy of. */
  readonly consents: readonly DataKeptOnSigningOut[];
  readonly clock: Clock;
  readonly randomness: Randomness;
  /** Runs the move as one command, so that it moves everything or nothing. */
  readonly runCommand?: <T>(command: () => Promise<T>) => Promise<T>;
}

/**
 * A device with data of its own signed in to an account: everything of the device that follows
 * the account moves to it, and the account keeps the identity of the device as one of its holder,
 * for what stayed under it. An account that has not declared its age, as a new one, goes on with
 * the first access of the device, the age and its consents, under a request code of its own. Then
 * the identity of the device is deleted from the authentication provider. Done again, after the
 * move, it only deletes the identity again.
 */
export class MergeDeviceIntoAccountUseCase {
  readonly #accounts: AccountRepository;
  readonly #data: readonly DataThatFollowsTheAccount[];
  readonly #identityProvider: PersonalDataStore;
  readonly #firstAccesses: FirstAccessRepository;
  readonly #consents: readonly DataKeptOnSigningOut[];
  readonly #clock: Clock;
  readonly #randomness: Randomness;
  readonly #runCommand: <T>(command: () => Promise<T>) => Promise<T>;

  constructor({
    accounts,
    data,
    identityProvider,
    firstAccesses,
    consents,
    clock,
    randomness,
    runCommand = (command) => command(),
  }: MergeDeviceIntoAccountDependencies) {
    this.#accounts = accounts;
    this.#data = data;
    this.#identityProvider = identityProvider;
    this.#firstAccesses = firstAccesses;
    this.#consents = consents;
    this.#clock = clock;
    this.#randomness = randomness;
    this.#runCommand = runCommand;
  }

  async execute({ device, account }: MergeDeviceIntoAccountInput): Promise<void> {
    if (device === account) return;
    const kept = await this.#accounts.findByIdentity(account);
    if (!kept?.hasMerged(device)) {
      await this.#runCommand(async () => {
        const merging = (await this.#accounts.findByIdentity(account)) ?? Account.open(account);
        await this.#giveTheFirstAccess(device, account);
        for (const data of this.#data) await data.merge(device, account);
        merging.merge(device, this.#clock.now());
        await this.#accounts.save(merging);
      });
    }
    await this.#identityProvider.erase(device);
  }

  async #giveTheFirstAccess(device: string, account: string): Promise<void> {
    const ofTheDevice = await this.#firstAccesses.findByIdentity(device);
    if (ofTheDevice?.toSnapshot().birthYear == null) return;
    const ofTheAccount = await this.#firstAccesses.findByIdentity(account);
    if (ofTheAccount && ofTheAccount.toSnapshot().birthYear !== null) return;
    const requestCode =
      (ofTheAccount && RequestCodeVO.parse(ofTheAccount.requestCode)) ??
      (await freeRequestCode(this.#firstAccesses, this.#randomness));
    await this.#firstAccesses.save(
      FirstAccess.continuing(ofTheDevice, {
        identity: account,
        now: this.#clock.now(),
        requestCode,
      }),
    );
    for (const consent of this.#consents) await consent.copy(device, account);
  }
}
