import type { HistoryEntryDto } from '@thelever-app/protocol';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { AccountProvider } from '../../src/account/account-context.tsx';
import type { HistorySync } from '../../src/history/history-sync.ts';
import type { AccountSession } from '../../src/identity/firebase-account.ts';

/** An anonymous device that sends links and opens them as the test says; anything else fails it. */
export function fakeSession(overrides: Partial<AccountSession> = {}): AccountSession {
  const unexpected = (name: string) =>
    vi.fn(() => Promise.reject(new Error(`the test did not expect ${name}`)));
  return {
    email: vi.fn(async () => undefined),
    sendLink: unexpected('sendLink'),
    waitingEmail: vi.fn(() => undefined),
    openLink: unexpected('openLink'),
    finishSigningIn: vi.fn(async () => {}),
    signOut: unexpected('signOut'),
    finishSigningOut: vi.fn(async () => {}),
    ...overrides,
  };
}

/** A history that keeps nothing beyond what the test reads. */
export function fakeSync(overrides: Partial<HistorySync> = {}): HistorySync {
  return {
    keep: vi.fn(async () => {}),
    withAccount: vi.fn(async () => {}),
    ...overrides,
  };
}

export interface AccountOptions {
  readonly session?: AccountSession;
  readonly sync?: HistorySync;
  /** The games the device keeps; none by default. */
  readonly history?: readonly HistoryEntryDto[];
}

/** The account of the device the test gives, anonymous and without history by default. */
export function TestAccount({
  session,
  sync,
  history = [],
  children,
}: AccountOptions & { readonly children: ReactNode }) {
  return (
    <AccountProvider
      session={session ?? fakeSession()}
      sync={sync ?? fakeSync()}
      entries={() => [...history]}
    >
      {children}
    </AccountProvider>
  );
}
