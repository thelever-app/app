/**
 * Generates the id of the link of a sent game: the only key to it, so it must not be guessed. At
 * least 128 random bits (RNF-23).
 */
export interface LinkIdGenerator {
  generate(): string;
}
