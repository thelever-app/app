import { AgeAlreadyDeclaredError } from '../errors/age-already-declared.error.ts';
import { BlockedCountryError } from '../errors/blocked-country.error.ts';
import { MonthOfBirthNeededError } from '../errors/month-of-birth-needed.error.ts';
import { ADULT_AGE, DeclaredAgeVO, needsMonthOfBirth } from '../vos/declared-age.vo.ts';
import { minimumAgeIn, type Region, regionOf } from '../vos/region.vo.ts';
import type { RequestCodeVO } from '../vos/request-code.vo.ts';

export interface FirstAccessSnapshot {
  readonly identity: string;
  readonly region: Region;
  readonly birthYear: number | null;
  /** Only of who may be under 18. */
  readonly birthMonth: number | null;
  readonly lastOpenedAt: Date;
  /** The code for requests by email, in capitals and without groups. */
  readonly requestCode: string;
}

/**
 * Where the first access of an identity is: stopped in a blocked country, waiting for the age,
 * stopped for good under the minimum age of the region, or past it. The terms and the game
 * consent come after, in Consent.
 */
export type FirstAccessStep = 'blocked-country' | 'age' | 'under-minimum-age' | 'done';

/**
 * The first access of whoever uses the app with an identity: the region of their device, never
 * its address; the age they declared, once and for good; and when they last opened the app, which
 * the deletion after 24 months without opening it counts from; and the code with which a request
 * by email is known to be theirs, made with it and never changed.
 */
export class FirstAccess {
  readonly #identity: string;
  #region: Region;
  #age: DeclaredAgeVO | undefined;
  #lastOpenedAt: Date;
  readonly #requestCode: string;

  private constructor(
    identity: string,
    region: Region,
    age: DeclaredAgeVO | undefined,
    lastOpenedAt: Date,
    requestCode: string,
  ) {
    this.#identity = identity;
    this.#region = region;
    this.#age = age;
    this.#lastOpenedAt = lastOpenedAt;
    this.#requestCode = requestCode;
  }

  /**
   * The first time the app opens with this identity, in the country its address is in, with a
   * code for requests by email that no other identity has.
   */
  static begin({
    identity,
    country,
    now,
    requestCode,
  }: {
    readonly identity: string;
    readonly country: string | undefined;
    readonly now: Date;
    readonly requestCode: RequestCodeVO;
  }): FirstAccess {
    return new FirstAccess(identity, regionOf(country), undefined, now, requestCode.value);
  }

  /**
   * A device that signs out of an account goes on with a new identity and the first access of
   * the account, its region and the age declared with it, under a request code of its own.
   */
  static continuing(
    account: FirstAccess,
    {
      identity,
      now,
      requestCode,
    }: {
      readonly identity: string;
      readonly now: Date;
      readonly requestCode: RequestCodeVO;
    },
  ): FirstAccess {
    return new FirstAccess(identity, account.#region, account.#age, now, requestCode.value);
  }

  static fromSnapshot(snapshot: FirstAccessSnapshot): FirstAccess {
    const { identity, region, birthYear, birthMonth, lastOpenedAt, requestCode } = snapshot;
    const age =
      birthYear === null ? undefined : new DeclaredAgeVO(birthYear, birthMonth, lastOpenedAt);
    return new FirstAccess(identity, region, age, lastOpenedAt, requestCode);
  }

  get identity(): string {
    return this.#identity;
  }

  /** In capitals and without groups, as it is kept. */
  get requestCode(): string {
    return this.#requestCode;
  }

  get region(): Region {
    return this.#region;
  }

  /**
   * Someone opens the app again, in the country its address is in now. Whether they are in the
   * EEA or in the rest of the world stays as the first time; a blocked country is where they are:
   * opening it in one stops them, and opening it again elsewhere takes the region of there.
   */
  open(now: Date, country: string | undefined): void {
    this.#lastOpenedAt = now;
    const region = regionOf(country);
    if (region === 'blocked' || this.#region === 'blocked') this.#region = region;
  }

  /**
   * The year of birth, and the month only of who may be under 18, where it is asked for; a month
   * given by an adult is not kept. Under the minimum age the first access stops there until they
   * reach it.
   */
  declareAge(birthYear: number, birthMonth: number | undefined, now: Date): void {
    if (this.#age) throw new AgeAlreadyDeclaredError(this.#identity);
    if (this.#region === 'blocked') throw new BlockedCountryError(this.#identity);
    const monthNeeded = needsMonthOfBirth(birthYear, now);
    if (monthNeeded && birthMonth === undefined) throw new MonthOfBirthNeededError(birthYear);
    this.#age = new DeclaredAgeVO(birthYear, monthNeeded ? (birthMonth ?? null) : null, now);
  }

  step(now: Date): FirstAccessStep {
    if (this.#region === 'blocked') return 'blocked-country';
    if (!this.#age) return 'age';
    return this.#age.isAtLeast(minimumAgeIn(this.#region), now) ? 'done' : 'under-minimum-age';
  }

  /** Who has not declared the age yet counts as under 18, which is what protects them. */
  isUnderEighteen(now: Date): boolean {
    return !this.#age?.isAtLeast(ADULT_AGE, now);
  }

  toSnapshot(): FirstAccessSnapshot {
    return {
      identity: this.#identity,
      region: this.#region,
      birthYear: this.#age?.birthYear ?? null,
      birthMonth: this.#age?.birthMonth ?? null,
      lastOpenedAt: this.#lastOpenedAt,
      requestCode: this.#requestCode,
    };
  }
}
