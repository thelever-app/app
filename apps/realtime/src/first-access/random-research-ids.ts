import { randomUUID } from 'node:crypto';
import type { ResearchIds } from '@thelever-app/consent';

/** Research ids drawn at random, which say nothing of the identity they are given to. */
export class RandomResearchIds implements ResearchIds {
  next(): string {
    return randomUUID();
  }
}
