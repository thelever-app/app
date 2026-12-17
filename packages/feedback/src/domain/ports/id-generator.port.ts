/** Generates the ids of the feedback. The database stores them; it never creates them. */
export interface IdGenerator {
  generate(): string;
}
