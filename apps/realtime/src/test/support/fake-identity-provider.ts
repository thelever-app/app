import type { PersonalDataStore } from '@thelever-app/identity';

/** The users of the authentication provider, as the tests see them: who was deleted. */
export class FakeIdentityProvider implements PersonalDataStore {
  readonly section = 'identity';
  readonly erased: string[] = [];

  async export(): Promise<unknown> {
    return undefined;
  }

  async erase(identity: string): Promise<void> {
    this.erased.push(identity);
  }
}
