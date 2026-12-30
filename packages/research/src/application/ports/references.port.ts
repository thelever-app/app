/** Gives each game of the dataset its reference: random, and never derived from anything of the app. */
export interface References {
  next(): string;
}
