/** What time it is: each feedback is kept with it. */
export interface Clock {
  now(): Date;
}
