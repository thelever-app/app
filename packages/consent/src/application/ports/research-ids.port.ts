/** Gives each research consent its research id: random, and never derived from the identity. */
export interface ResearchIds {
  next(): string;
}
