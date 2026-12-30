import type { Ages } from '@thelever-app/consent';
import type { GetFirstAccess } from '@thelever-app/identity/published';

/**
 * The age Consent asks about is the one declared in the first access of Identity. Who has not
 * declared it, or never opened the app, is taken for under 18.
 */
export class AgesInIdentity implements Ages {
  readonly #getFirstAccess: GetFirstAccess;

  constructor(getFirstAccess: GetFirstAccess) {
    this.#getFirstAccess = getFirstAccess;
  }

  async isUnderEighteen(identity: string): Promise<boolean> {
    return (await this.#getFirstAccess.execute(identity))?.underEighteen ?? true;
  }
}
