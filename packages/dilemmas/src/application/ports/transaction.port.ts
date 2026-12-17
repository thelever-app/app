/** Keeps all of what the work changes, or nothing of it: in a database, in one transaction. */
export type Transaction = <T>(work: () => Promise<T>) => Promise<T>;
