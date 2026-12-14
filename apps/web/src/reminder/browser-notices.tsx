import type { PushSubscriptionDto } from '@thelever-app/protocol';
import { createContext, useContext, type ReactNode } from 'react';
import { isInstalled, isIos } from '../install/install-offer.tsx';

/** The worker that shows the notices of the daily reminder, served from the root of the web. */
const SERVICE_WORKER = '/sw.js';

/**
 * Whether this browser can take the notices of the daily reminder: an iPhone only from the app on
 * its home screen, and some browsers never.
 */
export type NoticesHere = 'available' | 'not-on-the-home-screen' | 'unavailable';

/** How the browser takes the notices of TheLever. */
export interface BrowserNotices {
  readonly here: () => NoticesHere;
  /** Asks the player to allow the notices, if the browser has not asked yet; what they answered. */
  readonly ask: () => Promise<NotificationPermission>;
  /** Subscribes the browser to the notices sent with that key of the room server. */
  readonly subscribe: (publicKey: string) => Promise<PushSubscriptionDto>;
}

/** The browser of the device. */
export const browserNotices: BrowserNotices = {
  here: () => {
    if (isIos() && !isInstalled()) return 'not-on-the-home-screen';
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
      ? 'available'
      : 'unavailable';
  },
  ask: () => Notification.requestPermission(),
  subscribe: async (publicKey) => {
    await navigator.serviceWorker.register(SERVICE_WORKER);
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription =
      (await pushManager.getSubscription()) ??
      (await pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: bytesOf(publicKey),
      }));
    const { endpoint, keys } = subscription.toJSON();
    if (!endpoint || !keys?.p256dh || !keys.auth) {
      throw new Error('The browser gave a subscription without its keys');
    }
    return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
  },
};

/** The key as the room server gives it, in base64url, as the bytes the browser takes. */
function bytesOf(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const BrowserNoticesContext = createContext<BrowserNotices>(browserNotices);

/** Gives the screens below another browser than the one of the device, for the tests. */
export function BrowserNoticesProvider({
  notices,
  children,
}: {
  readonly notices: BrowserNotices;
  readonly children: ReactNode;
}) {
  return <BrowserNoticesContext value={notices}>{children}</BrowserNoticesContext>;
}

export function useBrowserNotices(): BrowserNotices {
  return useContext(BrowserNoticesContext);
}
