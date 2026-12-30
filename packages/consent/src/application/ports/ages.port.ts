/** What Consent needs to know of the age of an identity, which another context keeps. */
export interface Ages {
  /** Whether it is under 18 today; also while it has not declared its age. */
  isUnderEighteen(identity: string): Promise<boolean>;
}
