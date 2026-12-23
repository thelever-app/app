import type { BlockedCreators } from '../../application/ports/blocked-creators.port.ts';
import type { Rejection } from '../../domain/entities/dilemma.ts';

export class InMemoryBlockedCreators implements BlockedCreators {
  readonly #blocked = new Map<string, Rejection>();

  async find(identity: string): Promise<Rejection | undefined> {
    return this.#blocked.get(identity);
  }

  async block(identity: string, reasons: Rejection): Promise<void> {
    this.#blocked.set(identity, reasons);
  }

  async unblock(identity: string): Promise<void> {
    this.#blocked.delete(identity);
  }
}
