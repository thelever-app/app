import { createContext, type ReactNode, useContext } from 'react';

const SelfPlayerIdContext = createContext<string | undefined>(undefined);

/**
 * Who uses the screen, for the screens a room shares with a sent game: a sent game has no room to
 * say it, so its screens say it here.
 */
export function SelfPlayerIdProvider({
  playerId,
  children,
}: {
  readonly playerId: string;
  readonly children: ReactNode;
}) {
  return <SelfPlayerIdContext value={playerId}>{children}</SelfPlayerIdContext>;
}

/** Who uses the screen, where a sent game says it; none inside a room. */
export function useProvidedSelfPlayerId(): string | undefined {
  return useContext(SelfPlayerIdContext);
}
