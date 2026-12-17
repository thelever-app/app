/** The email of an account, which Identity keeps, for the decisions on what its owner created. */
export interface AccountEmails {
  /** Null when the identity has no account with an email, such as a device that never signed in. */
  emailOf(identity: string): Promise<string | null>;
}
