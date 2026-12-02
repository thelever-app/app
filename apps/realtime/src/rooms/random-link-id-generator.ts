import { randomBytes } from 'node:crypto';
import type { LinkIdGenerator } from '@thelever-app/game';

/** How many random bytes the link of a sent game has: 128 bits (RNF-23). */
const LINK_ID_BYTES = 16;

/**
 * The id of the link of a sent game: 128 random bits, in 22 characters that travel in a URL as they
 * are. Nobody can guess the link of a game sent to another group.
 */
export class RandomLinkIdGenerator implements LinkIdGenerator {
  generate(): string {
    return randomBytes(LINK_ID_BYTES).toString('base64url');
  }
}
