/**
 * The data of a context that follow the holder to their account: when a device with data of its
 * own signs in to an account, they move from the identity of the device to that of the account.
 * Where both had the same thing, what the account had stays, and what the device had goes as it
 * goes when its holder deletes their data. Doing it twice does what doing it once did.
 */
export interface DataThatFollowsTheAccount {
  merge(device: string, account: string): Promise<void>;
}
