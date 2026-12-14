// The part of web-push 4 the app uses: the package ships no types of its own.
declare module 'web-push' {
  export interface PushSubscription {
    readonly endpoint: string;
    readonly keys: { readonly p256dh: string; readonly auth: string };
  }

  export interface VapidDetails {
    readonly subject: string;
    readonly publicKey: string;
    readonly privateKey: string;
  }

  export interface RequestOptions {
    readonly vapidDetails?: VapidDetails;
    /** How long, in seconds, the push service keeps the notice for a device that is offline. */
    readonly TTL?: number;
    readonly urgency?: 'very-low' | 'low' | 'normal' | 'high';
    /** The notices with the same topic replace each other while they wait. */
    readonly topic?: string;
    readonly timeout?: number;
  }

  export interface SendResult {
    readonly statusCode: number;
    readonly body: string;
    readonly headers: Record<string, string>;
  }

  export class WebPushError extends Error {
    readonly statusCode: number;
    readonly body: string;
    readonly endpoint: string;
  }

  export function sendNotification(
    subscription: PushSubscription,
    payload?: string | Buffer | null,
    options?: RequestOptions,
  ): Promise<SendResult>;

  export function generateVAPIDKeys(): { readonly publicKey: string; readonly privateKey: string };
}
