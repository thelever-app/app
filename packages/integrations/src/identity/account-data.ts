import type { CopyConsent } from '@thelever-app/consent/published';
import type { DataKeptOnSigningOut, DataThatFollowsTheAccount } from '@thelever-app/identity';

/** What each context publishes to pass to an account what a device had in it. */
interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/** What a context keeps of a device, which follows the account the device signs in to. */
export function followsTheAccount(merge: MergeIdentity): DataThatFollowsTheAccount {
  return { merge: (device, account) => merge.execute({ from: device, into: account }) };
}

/** What the account accepted, in Consent, which the device keeps on signing out. */
export function consentKeptOnSigningOut(copy: CopyConsent): DataKeptOnSigningOut {
  return { copy: (account, device) => copy.execute({ from: account, to: device }) };
}
