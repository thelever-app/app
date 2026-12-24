import { AdultsOnlyLeagueError } from '../errors/adults-only-league.error.ts';
import { AlreadyInTheLeagueError } from '../errors/already-in-the-league.error.ts';
import { CannotTakeOutTheFounderError } from '../errors/cannot-take-out-the-founder.error.ts';
import { InvalidLeagueNameError } from '../errors/invalid-league-name.error.ts';
import { LeagueFullError } from '../errors/league-full.error.ts';
import { NicknameInTheLeagueError } from '../errors/nickname-in-the-league.error.ts';
import { NotInTheLeagueError } from '../errors/not-in-the-league.error.ts';
import { NotTheFounderError } from '../errors/not-the-founder.error.ts';
import { InvalidRoomSettingError } from '../errors/invalid-room-setting.error.ts';
import { TakenOutOfTheLeagueError } from '../errors/taken-out-of-the-league.error.ts';
import { InvalidTimeZoneError } from '../errors/invalid-time-zone.error.ts';
import { addDays, dayOf, isTimeZone } from '../services/calendar.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { IdVO } from '../vos/id.vo.ts';
import { NicknameVO } from '../vos/nickname.vo.ts';
import { MAXIMUM_PLAYERS } from './room.ts';

/** The ambience of a daily dilemma a league may play (glossary, «Liga»). */
export type LeagueAmbience = 'classic' | 'spicy';

export const LEAGUE_AMBIENCES: readonly LeagueAmbience[] = ['classic', 'spicy'];

/** The longest name a league takes. */
export const MAXIMUM_LEAGUE_NAME_LENGTH = 40;

/** As many as a room. */
export const MAXIMUM_LEAGUE_MEMBERS = MAXIMUM_PLAYERS;

/** Days without answering after which a member is inactive (glossary, «Miembro inactivo»). */
export const INACTIVE_AFTER_DAYS = 7;

export interface LeagueMember {
  readonly id: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  /** Who uses the device that joined with it. It never travels to the others. */
  readonly identity: string;
  readonly joinedAt: Date;
  /** The last day the member answered in the league, if any. */
  readonly lastAnsweredOn: string | null;
  /** Whether they rest: the league does not wait for them until they answer (glossary, «Descansar»). */
  readonly resting: boolean;
}

export interface LeagueSnapshot {
  readonly id: string;
  readonly name: string;
  /** The daily dilemmas it plays, by their ambience: at least one, classic first. */
  readonly dailyDilemmas: readonly LeagueAmbience[];
  /** Where its days change, at midnight, for every member: IANA names it. */
  readonly timeZone: string;
  readonly founderId: string;
  readonly foundedAt: Date;
  readonly version: number;
  /** In the order they joined, those taken out included. */
  readonly members: readonly (LeagueMember & { readonly takenOut: boolean })[];
}

interface MemberState {
  readonly id: string;
  nickname: NicknameVO;
  avatar: AvatarVO;
  identity: IdVO;
  readonly joinedAt: Date;
  lastAnsweredOn: string | null;
  resting: boolean;
  takenOut: boolean;
}

interface Joining {
  readonly memberId: string;
  readonly identity: string;
  readonly nickname: string;
  readonly avatar: AvatarVO;
  readonly underEighteen: boolean;
}

/**
 * A group of friends that lasts and plays together every day the daily dilemmas chosen when it was
 * founded, the classic one, the spicy one or both (glossary, «Liga»). Anyone with its link joins with a nickname of their own; the founder may take
 * a member out and bring them back, and the role passes on when the founder leaves.
 */
export class League {
  readonly #id: IdVO;
  readonly #name: string;
  readonly #dailyDilemmas: readonly LeagueAmbience[];
  readonly #timeZone: string;
  readonly #foundedAt: Date;
  #founderId: string;
  /** Goes up with every change, so two devices that change it at once do not overwrite each other. */
  #version: number;
  /** In the order they joined. */
  readonly #members = new Map<string, MemberState>();

  private constructor(
    id: string,
    name: string,
    dailyDilemmas: readonly LeagueAmbience[],
    timeZone: string,
    founderId: string,
    foundedAt: Date,
    version: number,
  ) {
    this.#id = new IdVO(id);
    this.#name = leagueNameOf(name);
    if (!isTimeZone(timeZone)) throw new InvalidTimeZoneError(timeZone);
    this.#dailyDilemmas = dailyDilemmasOf(dailyDilemmas);
    this.#timeZone = timeZone;
    this.#founderId = founderId;
    this.#foundedAt = new Date(foundedAt);
    this.#version = version;
  }

  /**
   * Whoever founds it is its first member and its founder. A league that plays the spicy dilemma is
   * for 18 or over.
   */
  static found({
    id,
    name,
    dailyDilemmas,
    timeZone,
    founder,
    at,
  }: {
    /** The id of the link: secret, as anyone who has it can join. */
    readonly id: string;
    readonly name: string;
    readonly dailyDilemmas: readonly LeagueAmbience[];
    /** The one of the device of whoever founds it. */
    readonly timeZone: string;
    readonly founder: Joining;
    readonly at: Date;
  }): League {
    const league = new League(id, name, dailyDilemmas, timeZone, founder.memberId, at, 0);
    league.#add(founder, at);
    league.#version = 1;
    return league;
  }

  static fromSnapshot(snapshot: LeagueSnapshot): League {
    const league = new League(
      snapshot.id,
      snapshot.name,
      snapshot.dailyDilemmas,
      snapshot.timeZone,
      snapshot.founderId,
      snapshot.foundedAt,
      snapshot.version,
    );
    for (const member of snapshot.members) {
      league.#members.set(member.id, {
        id: new IdVO(member.id).value,
        nickname: new NicknameVO(member.nickname),
        avatar: new AvatarVO(member.avatar.face, member.avatar.hair, member.avatar.color),
        identity: new IdVO(member.identity),
        joinedAt: new Date(member.joinedAt),
        lastAnsweredOn: member.lastAnsweredOn,
        resting: member.resting,
        takenOut: member.takenOut,
      });
    }
    return league;
  }

  get id(): string {
    return this.#id.value;
  }

  get name(): string {
    return this.#name;
  }

  get dailyDilemmas(): readonly LeagueAmbience[] {
    return [...this.#dailyDilemmas];
  }

  /** Whether it plays the daily dilemma of that ambience. */
  plays(ambience: LeagueAmbience): boolean {
    return this.#dailyDilemmas.includes(ambience);
  }

  get timeZone(): string {
    return this.#timeZone;
  }

  get founderId(): string {
    return this.#founderId;
  }

  get version(): number {
    return this.#version;
  }

  /** The members in the league, in the order they joined; not those taken out. */
  get members(): readonly LeagueMember[] {
    return [...this.#members.values()].filter(({ takenOut }) => !takenOut).map(memberOf);
  }

  /** Those the founder took out, who may be brought back. */
  get takenOut(): readonly LeagueMember[] {
    return [...this.#members.values()].filter(({ takenOut }) => takenOut).map(memberOf);
  }

  /** The member that device joined as, if it is in the league. */
  memberOf(identity: string): LeagueMember | null {
    const member = this.#byIdentity(identity);
    return member && !member.takenOut ? memberOf(member) : null;
  }

  /** Whether the founder took that device out. */
  wasTakenOut(identity: string): boolean {
    return this.#byIdentity(identity)?.takenOut ?? false;
  }

  /**
   * Anyone with the link joins with a nickname nobody in the league has, up to 50 members; from 18
   * if it plays the spicy dilemma. Whoever the founder took out does not come back this way.
   */
  join({ at, ...joining }: Joining & { readonly at: Date }): void {
    this.#add(joining, at);
    this.#version++;
  }

  /** The member leaves; if it was the founder, whoever has been in the league longest is. */
  leave(identity: string): LeagueMember {
    const member = this.#byIdentity(identity);
    if (!member || member.takenOut) throw new NotInTheLeagueError(identity);
    this.#members.delete(member.id);
    if (member.id === this.#founderId) {
      const next = [...this.#members.values()].find(({ takenOut }) => !takenOut);
      if (next) this.#founderId = next.id;
    }
    this.#version++;
    return memberOf(member);
  }

  /**
   * Forgets the member of that device, taken out or not, when its player deletes their data or
   * withdraws the game consent; the founder role passes on as when they leave. The member it was.
   */
  forget(identity: string): LeagueMember | null {
    const member = this.#byIdentity(identity);
    if (!member) return null;
    this.#members.delete(member.id);
    if (member.id === this.#founderId) {
      const next = [...this.#members.values()].find(({ takenOut }) => !takenOut);
      if (next) this.#founderId = next.id;
    }
    this.#version++;
    return memberOf(member);
  }

  /**
   * A device signs in to an account: its member is of the account. Where the account is already a
   * member, nothing changes and it answers false: the account wins, and the device leaves as
   * whoever deletes their data.
   */
  relink(from: string, into: string): boolean {
    const member = this.#byIdentity(from);
    if (!member || this.#byIdentity(into)) return false;
    member.identity = new IdVO(into);
    this.#version++;
    return true;
  }

  /**
   * The member changes their nickname and their avatar: any avatar, and a nickname no other member
   * has, taken out or not, as when joining.
   */
  changeProfile(
    identity: string,
    profile: { readonly nickname: string; readonly avatar: AvatarVO },
  ): void {
    const member = this.#byIdentity(identity);
    if (!member || member.takenOut) throw new NotInTheLeagueError(identity);
    const wanted = new NicknameVO(profile.nickname);
    const others = [...this.#members.values()].filter((other) => other !== member);
    if (others.some((other) => other.nickname.sameAs(wanted))) {
      throw new NicknameInTheLeagueError(wanted.value);
    }
    member.nickname = wanted;
    member.avatar = profile.avatar;
    this.#version++;
  }

  /** The founder takes a member out: they stop playing and cannot come back by the link. */
  takeOut(founderIdentity: string, memberId: string): void {
    const member = this.#managedBy(founderIdentity, memberId);
    if (member.id === this.#founderId) throw new CannotTakeOutTheFounderError(member.id);
    member.takenOut = true;
    this.#version++;
  }

  /** The founder brings back a member they took out, with the same nickname. */
  bringBack(founderIdentity: string, memberId: string): void {
    const member = this.#managedBy(founderIdentity, memberId);
    if (member.takenOut && this.members.length >= MAXIMUM_LEAGUE_MEMBERS) {
      throw new LeagueFullError(MAXIMUM_LEAGUE_MEMBERS);
    }
    member.takenOut = false;
    this.#version++;
  }

  /**
   * The member rests: they stay in the league with their points, and nobody waits for them nor
   * predicts them until they answer a dilemma (glossary, «Descansar»).
   */
  rest(identity: string): void {
    const member = this.#byIdentity(identity);
    if (!member || member.takenOut) throw new NotInTheLeagueError(identity);
    member.resting = true;
    this.#version++;
  }

  /** The member answered the dilemma of that day, and no longer rests. */
  recordAnswer(memberId: string, day: string): void {
    const member = this.#members.get(memberId);
    if (!member) throw new NotInTheLeagueError(memberId);
    if (member.lastAnsweredOn === null || member.lastAnsweredOn < day) member.lastAnsweredOn = day;
    member.resting = false;
    this.#version++;
  }

  /**
   * The members who play a daily dilemma of that day: not those taken out, nor those who have not
   * answered for 7 days, counting from the day they joined if they never did, nor those who joined
   * after that day, nor those who rest, unless they are among those who had answered that dilemma.
   */
  playingMemberIds(day: string, answeredMemberIds: readonly string[] = []): readonly string[] {
    return [...this.#members.values()]
      .filter(
        (member) =>
          !member.takenOut &&
          !isInactive(member, day, this.#timeZone) &&
          dayOf(member.joinedAt, this.#timeZone) <= day &&
          (!member.resting || answeredMemberIds.includes(member.id)),
      )
      .map(({ id }) => id);
  }

  /** Whether that member has not answered for 7 days (glossary, «Miembro inactivo»). */
  isInactive(memberId: string, day: string): boolean {
    const member = this.#members.get(memberId);
    if (!member) throw new NotInTheLeagueError(memberId);
    return isInactive(member, day, this.#timeZone);
  }

  /** The last day anyone answered, or the day it was founded if nobody has. */
  get lastActiveDay(): string {
    return [...this.#members.values()].reduce(
      (last, { lastAnsweredOn }) =>
        lastAnsweredOn !== null && lastAnsweredOn > last ? lastAnsweredOn : last,
      dayOf(this.#foundedAt, this.#timeZone),
    );
  }

  toSnapshot(): LeagueSnapshot {
    return {
      id: this.id,
      name: this.#name,
      dailyDilemmas: [...this.#dailyDilemmas],
      timeZone: this.#timeZone,
      founderId: this.#founderId,
      foundedAt: new Date(this.#foundedAt),
      version: this.#version,
      members: [...this.#members.values()].map((member) => ({
        ...memberOf(member),
        takenOut: member.takenOut,
      })),
    };
  }

  #add({ memberId, identity, nickname, avatar, underEighteen }: Joining, at: Date): void {
    if (this.plays('spicy') && underEighteen) throw new AdultsOnlyLeagueError(this.id);
    const existing = this.#byIdentity(identity);
    if (existing?.takenOut) throw new TakenOutOfTheLeagueError(this.id);
    if (existing) throw new AlreadyInTheLeagueError(this.id);
    const wanted = new NicknameVO(nickname);
    if ([...this.#members.values()].some((member) => member.nickname.sameAs(wanted))) {
      throw new NicknameInTheLeagueError(wanted.value);
    }
    if (this.members.length >= MAXIMUM_LEAGUE_MEMBERS) {
      throw new LeagueFullError(MAXIMUM_LEAGUE_MEMBERS);
    }
    this.#members.set(memberId, {
      id: new IdVO(memberId).value,
      nickname: wanted,
      avatar,
      identity: new IdVO(identity),
      joinedAt: new Date(at),
      lastAnsweredOn: null,
      resting: false,
      takenOut: false,
    });
  }

  #byIdentity(identity: string): MemberState | undefined {
    return [...this.#members.values()].find((member) => member.identity.value === identity);
  }

  #managedBy(founderIdentity: string, memberId: string): MemberState {
    const founder = this.#byIdentity(founderIdentity);
    if (!founder || founder.takenOut) throw new NotInTheLeagueError(founderIdentity);
    if (founder.id !== this.#founderId) throw new NotTheFounderError(founder.id);
    const member = this.#members.get(memberId);
    if (!member) throw new NotInTheLeagueError(memberId);
    return member;
  }
}

function memberOf(member: MemberState): LeagueMember {
  return {
    id: member.id,
    nickname: member.nickname.value,
    avatar: { face: member.avatar.face, hair: member.avatar.hair, color: member.avatar.color },
    identity: member.identity.value,
    joinedAt: new Date(member.joinedAt),
    lastAnsweredOn: member.lastAnsweredOn,
    resting: member.resting,
  };
}

function isInactive(member: MemberState, day: string, timeZone: string): boolean {
  const lastActive = member.lastAnsweredOn ?? dayOf(member.joinedAt, timeZone);
  return addDays(lastActive, INACTIVE_AFTER_DAYS) <= day;
}

/** Each daily dilemma once, classic first; at least one. */
function dailyDilemmasOf(chosen: readonly LeagueAmbience[]): readonly LeagueAmbience[] {
  if (chosen.some((ambience) => !LEAGUE_AMBIENCES.includes(ambience))) {
    throw new InvalidRoomSettingError('dailyDilemmas', chosen.join(','));
  }
  const dailyDilemmas = LEAGUE_AMBIENCES.filter((ambience) => chosen.includes(ambience));
  if (dailyDilemmas.length === 0) throw new InvalidRoomSettingError('dailyDilemmas', '');
  return dailyDilemmas;
}

/** The name of a league, without the spaces around it: 1 to 40 characters. */
function leagueNameOf(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0 || [...trimmed].length > MAXIMUM_LEAGUE_NAME_LENGTH) {
    throw new InvalidLeagueNameError(name);
  }
  return trimmed;
}
