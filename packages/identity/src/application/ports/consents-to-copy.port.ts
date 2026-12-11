/**
 * The consents of an identity, which another one gets a copy of while the first keeps its own: the
 * new identity of a device that signs out gets those of the account, and an account that has not
 * declared its age gets those of the device that signs in to it.
 */
export interface ConsentsToCopy {
  copy(from: string, to: string): Promise<void>;
}
