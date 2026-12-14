import { InvalidPushSubscriptionError } from '../errors/invalid-push-subscription.error.ts';

/** How the browser of a device takes notices: where to send them and the keys to encrypt them. */
export interface PushSubscriptionSnapshot {
  readonly endpoint: string;
  readonly keys: { readonly p256dh: string; readonly auth: string };
}

export class PushSubscriptionVO {
  readonly endpoint: string;
  readonly keys: { readonly p256dh: string; readonly auth: string };

  constructor({ endpoint, keys }: PushSubscriptionSnapshot) {
    if (!endpoint.startsWith('https://') || keys.p256dh === '' || keys.auth === '') {
      throw new InvalidPushSubscriptionError();
    }
    this.endpoint = endpoint;
    this.keys = { p256dh: keys.p256dh, auth: keys.auth };
  }

  toSnapshot(): PushSubscriptionSnapshot {
    return { endpoint: this.endpoint, keys: { ...this.keys } };
  }
}
