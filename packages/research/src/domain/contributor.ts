/** What the consent gate asks of a player of a game before anything of theirs gets in. */
export interface Contributor {
  /** Their research consent as it stands now, with the id their records carry; null without it. */
  readonly researchConsent: { readonly researchId: string; readonly version: number } | null;
  /** Whether they were 18 or over the day they played. */
  readonly adultWhenPlaying: boolean;
}

/** Why the consent gate leaves something out. */
export type LeftOutReason = 'no-consent' | 'under-eighteen' | 'nobody-behind' | 'about-outside';
