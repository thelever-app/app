import type { LinkIdGenerator } from '../../domain/ports/link-id-generator.port.ts';

/** Link ids that can be predicted in a test: the prefix and a counter. Never for real links. */
export class SequentialLinkIdGenerator implements LinkIdGenerator {
  readonly #prefix: string;
  #next = 1;

  constructor(prefix = 'TestSentGame') {
    this.#prefix = prefix;
  }

  generate(): string {
    const id = `${this.#prefix}${this.#next}`;
    this.#next += 1;
    return id;
  }
}
