/**
 * The links that sign in to the account of an email, as the authentication provider generates
 * them: opened at the address of the app given, the device signs in to it, new or not.
 */
export interface SignInLinks {
  generate(email: string, continueUrl: string): Promise<string>;
}
