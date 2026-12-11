import type {
  MergeDeviceIntoAccountUseCase,
  SendSignInLinkUseCase,
  SignOutUseCase,
} from '@thelever-app/identity';
import {
  MergeDeviceRequestDto,
  SendSignInLinkRequestDto,
  SIGN_IN_LINK_PATH,
  SignOutRequestDto,
} from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { hasAccount, identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { InvalidBodyError, parseBody } from '../http/parse-body.ts';
import { AccountRequiredError, AnonymousRequiredError } from '../identity/account-errors.ts';
import type { TokenVerifier } from '../identity/token-verifier.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/** How many times a minute an identity signs in or out: far more than anyone does. */
const ACCOUNT_CALLS_PER_MINUTE = 10;
/**
 * How many links to sign in a device asks for a minute: one, another if it did not arrive, and one
 * more with the email written better. Each is an email from the mailbox, which sends a limited
 * number a day.
 */
const SIGN_IN_LINKS_PER_MINUTE = 3;

/**
 * POST /account/sign-in-link, with the token of the device: the email gets the link to sign in to
 * its account, new or not, in the language of the app. The link opens the page of the link of the
 * web, at the origin the web asked from, and nowhere else: a code of an account in the address of
 * another page would reach whatever that page loads.
 */
export class SendSignInLinkEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/account/sign-in-link';
  readonly authenticated = true;
  readonly perIdentityPerMinute = SIGN_IN_LINKS_PER_MINUTE;
  readonly #send: SendSignInLinkUseCase;
  readonly #webOrigins: ReadonlySet<string>;

  constructor(send: SendSignInLinkUseCase, webOrigins: readonly string[]) {
    this.#send = send;
    this.#webOrigins = new Set(webOrigins);
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { email, language, linkUrl } = parseBody(SendSignInLinkRequestDto, req.body);
    if (!this.#opensTheApp(new URL(linkUrl))) throw new InvalidBodyError();
    await this.#send.execute({ email, language, continueUrl: linkUrl });
    res.status(204).end();
  }

  #opensTheApp({ origin, pathname, search, hash }: URL): boolean {
    return (
      this.#webOrigins.has(origin) && pathname === SIGN_IN_LINK_PATH && search === '' && hash === ''
    );
  }
}

/**
 * POST /account/merge, with the token of the account: the device that signed in to it, with the
 * token it had before, passes it what it had. Only an anonymous device merges into an account.
 */
export class MergeDeviceEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/account/merge';
  readonly authenticated = true;
  readonly perIdentityPerMinute = ACCOUNT_CALLS_PER_MINUTE;
  readonly #merge: MergeDeviceIntoAccountUseCase;
  readonly #tokenVerifier: TokenVerifier;

  constructor(merge: MergeDeviceIntoAccountUseCase, tokenVerifier: TokenVerifier) {
    this.#merge = merge;
    this.#tokenVerifier = tokenVerifier;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { deviceToken } = parseBody(MergeDeviceRequestDto, req.body);
    if (!hasAccount(res)) throw new AccountRequiredError();
    const device = await this.#tokenVerifier.verify(deviceToken);
    if (device.hasAccount) throw new AnonymousRequiredError();
    await this.#merge.execute({ device: device.identity, account: identityOf(res) });
    res.status(204).end();
  }
}

/**
 * POST /account/sign-out, with the token of the new anonymous identity of the device: it goes on
 * with the first access of the account it signed out of, whose token it took before signing out.
 */
export class SignOutEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/account/sign-out';
  readonly authenticated = true;
  readonly perIdentityPerMinute = ACCOUNT_CALLS_PER_MINUTE;
  readonly #signOut: SignOutUseCase;
  readonly #tokenVerifier: TokenVerifier;
  readonly #runCommand: RunCommand;

  constructor(signOut: SignOutUseCase, tokenVerifier: TokenVerifier, runCommand: RunCommand) {
    this.#signOut = signOut;
    this.#tokenVerifier = tokenVerifier;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const { accountToken } = parseBody(SignOutRequestDto, req.body);
    if (hasAccount(res)) throw new AnonymousRequiredError();
    const account = await this.#tokenVerifier.verify(accountToken);
    if (!account.hasAccount) throw new AccountRequiredError();
    await this.#runCommand(() =>
      this.#signOut.execute({ account: account.identity, device: identityOf(res) }),
    );
    res.status(204).end();
  }
}
