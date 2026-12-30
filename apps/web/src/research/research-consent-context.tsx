import type { FirstAccessResponseDto, ResearchStatusDto } from '@thelever-app/protocol';
import { createContext, type ReactNode, useContext, useMemo } from 'react';

interface ResearchConsentContextValue {
  /** What the person answered to the research question; none for who is under 18. */
  readonly research: ResearchStatusDto | null;
  /** Where the first access is, once the room server keeps an answer or that the reminder showed. */
  readonly onChanged: (status: FirstAccessResponseDto) => void;
}

const ResearchConsentContext = createContext<ResearchConsentContextValue>({
  research: null,
  onChanged: () => undefined,
});

/** Gives every screen past the first access what the person answered to the research question. */
export function ResearchConsentProvider({
  research,
  onChanged,
  children,
}: ResearchConsentContextValue & { readonly children: ReactNode }) {
  const value = useMemo(() => ({ research, onChanged }), [research, onChanged]);
  return <ResearchConsentContext value={value}>{children}</ResearchConsentContext>;
}

/**
 * What the person answered to the research question; below no provider, as who is under 18, who
 * is not asked. The room server decides it again on its own.
 */
export function useResearchConsent(): ResearchConsentContextValue {
  return useContext(ResearchConsentContext);
}
