import type { Contributor } from '../../domain/contributor.ts';

/** Who may enter the dataset, which the contexts that keep the consents and the ages know. */
export interface Contributors {
  /** What the gate asks of that identity, about something they did that day (UTC). */
  find(identity: string, playedOn: string): Promise<Contributor>;
}
