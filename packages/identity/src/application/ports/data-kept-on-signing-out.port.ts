/**
 * The data of a context that the device keeps when it signs out of an account: the new identity
 * of the device gets a copy of what the account had, and the account keeps its own.
 */
export interface DataKeptOnSigningOut {
  copy(account: string, device: string): Promise<void>;
}
