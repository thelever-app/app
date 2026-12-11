import type { CopyConsent } from '@thelever-app/consent/published';
import type { ConsentsToCopy, DataThatFollowsTheAccount } from '@thelever-app/identity';

/** What each context publishes to pass to an account what a device had in it. */
interface MergeIdentity {
  execute(input: { from: string; into: string }): Promise<void>;
}

/** What a context keeps of a device, which follows the account the device signs in to. */
export function followsTheAccount(merge: MergeIdentity): DataThatFollowsTheAccount {
  return { merge: (device, account) => merge.execute({ from: device, into: account }) };
}

/** The consents of an identity in Consent, which another one gets a copy of. */
export function consentsToCopy(copy: CopyConsent): ConsentsToCopy {
  return { copy: (from, to) => copy.execute({ from, to }) };
}
