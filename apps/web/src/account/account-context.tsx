import type { HistoryEntryDto } from '@thelever-app/protocol';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { historyEntries } from '../history/device-history.ts';
import type { HistorySync } from '../history/history-sync.ts';
import type { AccountSession } from '../identity/firebase-account.ts';

/** The account of the device, and the history it keeps. */
export interface Account {
  /** The email of the account the device is signed in to; none while it is anonymous. */
  readonly email: string | undefined;
  readonly session: AccountSession;
  /** The games the device keeps, the latest first. */
  readonly history: readonly HistoryEntryDto[];
  /** Each time the device signs in or out it grows by one, for what the identity has to be read again. */
  readonly identity: number;
  /** A game ended: the device keeps it and, with an account, the account too. */
  keep(entry: HistoryEntryDto): void;
  /** The device signed in or out: the email, the history and what the identity has are read again. */
  changed(): void;
}

const AccountContext = createContext<Account | undefined>(undefined);

interface AccountProviderProps {
  readonly session: AccountSession;
  readonly sync: HistorySync;
  /** The history of the device, read again after it changes. */
  readonly entries?: () => HistoryEntryDto[];
  readonly children: ReactNode;
}

/**
 * Gives every screen below the account of the device. With an account, on opening the app and
 * after signing in, the account gets what the device had and the device the history of the account.
 */
export function AccountProvider({
  session,
  sync,
  entries = historyEntries,
  children,
}: AccountProviderProps) {
  const [email, setEmail] = useState<string>();
  const [history, setHistory] = useState(entries);
  const [identity, setIdentity] = useState(0);
  const readHistory = useCallback(() => setHistory(entries()), [entries]);

  useEffect(() => {
    let active = true;
    session
      .email()
      .then(async (signedIn) => {
        if (!active) return;
        setEmail(signedIn);
        // Signing out forgot the history of the account; signing in brings it below.
        readHistory();
        if (signedIn === undefined) return;
        // What the device had waits for the next opening; the history of the account does not.
        await session.finishSigningIn().catch(() => undefined);
        await sync.withAccount();
        if (active) readHistory();
      })
      // Without the server the device goes on with what it has: the next opening tries again.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [session, sync, identity, readHistory]);

  const keep = useCallback(
    (entry: HistoryEntryDto) => {
      const kept = sync.keep(entry, { signedIn: email !== undefined });
      readHistory();
      void kept.then(readHistory);
    },
    [sync, email, readHistory],
  );
  const changed = useCallback(() => setIdentity((before) => before + 1), []);

  const account = useMemo(
    () => ({ email, session, history, identity, keep, changed }),
    [email, session, history, identity, keep, changed],
  );
  return <AccountContext value={account}>{children}</AccountContext>;
}

/** The account of the device; only below AccountProvider. */
export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) throw new Error('useAccount needs an AccountProvider above it');
  return account;
}
