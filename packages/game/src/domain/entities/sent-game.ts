import { AdultsOnlySentGameError } from '../errors/adults-only-sent-game.error.ts';
import { AlreadyAMemberError } from '../errors/already-a-member.error.ts';
import { AnswerIncompleteError } from '../errors/answer-incomplete.error.ts';
import { DilemmaAlreadyReportedError } from '../errors/dilemma-already-reported.error.ts';
import { DilemmaNotInGameError } from '../errors/dilemma-not-in-game.error.ts';
import { DilemmaNotReportedAsOffensiveError } from '../errors/dilemma-not-reported-as-offensive.error.ts';
import { DilemmaNotRevealedError } from '../errors/dilemma-not-revealed.error.ts';
import { DilemmaOutOfOrderError } from '../errors/dilemma-out-of-order.error.ts';
import { DilemmaSkippedError } from '../errors/dilemma-skipped.error.ts';
import { CannotStopWaitingError } from '../errors/cannot-stop-waiting.error.ts';
import { ClosesTheSentGameError } from '../errors/closes-the-sent-game.error.ts';
import { InvalidGameNameError } from '../errors/invalid-game-name.error.ts';
import { InvalidRoomSettingError } from '../errors/invalid-room-setting.error.ts';
import { NicknameInPlayError } from '../errors/nickname-in-play.error.ts';
import { NotTheSenderError } from '../errors/not-the-sender.error.ts';
import { SomeoneElseAnsweredError } from '../errors/someone-else-answered.error.ts';
import { NothingLeftToPlayError } from '../errors/nothing-left-to-play.error.ts';
import { SittingOutError } from '../errors/sitting-out.error.ts';
import { DilemmasMissingError } from '../errors/dilemmas-missing.error.ts';
import { DuplicateDilemmaError } from '../errors/duplicate-dilemma.error.ts';
import { DuplicateNicknameError } from '../errors/duplicate-nickname.error.ts';
import { InvalidDeadlineError } from '../errors/invalid-deadline.error.ts';
import { MemberClaimedError } from '../errors/member-claimed.error.ts';
import { MemberNotFoundError } from '../errors/member-not-found.error.ts';
import { NotEnoughPlayersError } from '../errors/not-enough-players.error.ts';
import { SentGameClosedError } from '../errors/sent-game-closed.error.ts';
import { SentGameNotClosedError } from '../errors/sent-game-not-closed.error.ts';
import { TooManyMembersError } from '../errors/too-many-members.error.ts';
import type { Randomness } from '../ports/randomness.port.ts';
import {
  checkedVote,
  dilemmaPoints,
  distributionPredictionFor,
  ensurePredictionsFit,
  isCompleteAnswer,
  optionOrderFor,
  resultsOf,
  revealDilemma,
  type DilemmaRevealed,
} from '../services/dilemma-rules.ts';
import type { GameResults } from '../services/game-results.ts';
import { mostDivisiveDilemma } from '../services/most-divisive-dilemma.ts';
import { mostUnanimousDilemma } from '../services/most-unanimous-dilemma.ts';
import { peopleInTheGap } from '../services/people-in-the-gap.ts';
import { pickOne } from '../services/random-choice.ts';
import { type PredictionsSpread, spreadPredictions } from '../services/spread-predictions.ts';
import type { AmbienceOrCustom } from '../vos/ambience.vo.ts';
import { AnswerVO, type AnswerProps, type Seal } from '../vos/answer.vo.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { DilemmaVO } from '../vos/dilemma.vo.ts';
import { IdVO } from '../vos/id.vo.ts';
import { goesBy } from '../services/tell-apart.ts';
import { genericNickname, NicknameVO } from '../vos/nickname.vo.ts';
import {
  PlaySettingsVO,
  type PlaySettingsSnapshot,
  type RoomVariant,
} from '../vos/room-settings.vo.ts';
import type { SentRoundSnapshot } from '../vos/round.vo.ts';
import type { AnswerDraft, DidNotVoteReason, DilemmaPlay, GameDilemma } from './game.ts';
import { MAXIMUM_PLAYERS, MINIMUM_PLAYERS, MINIMUM_PLAYERS_FOR_THE_GAP } from './room.ts';

/** How long a sent game gives its members to answer: 24 hours, 3 days or 1 week (glossary, «Plazo»). */
export const DEADLINES_IN_HOURS = [24, 72, 168] as const;
export type DeadlineHours = (typeof DEADLINES_IN_HOURS)[number];
export const DEFAULT_DEADLINE_HOURS: DeadlineHours = 72;

/**
 * How long the data of a sent game are kept once it closes. An hour short of a day, like those of a
 * room: the job that deletes them passes every hour, so none lasts more than a day.
 */
export const KEPT_AFTER_CLOSING_MS = 23 * 60 * 60 * 1000;

const MS_PER_HOUR = 60 * 60 * 1000;

/** A sent game has no lobby: none of its rounds is of the players. */
const SENT_GAME_ORIGINS = ['random', 'specific'] as const;

/** What closed a sent game: every member finished, or its deadline ended. */
/** Why it closed: everyone finished, its deadline ended, or the sender closed it. */
export type ClosedBy = 'everyone' | 'deadline' | 'sender';

/** The longest name a sent game takes. */
export const MAXIMUM_GAME_NAME_LENGTH = 40;

/** How many dilemmas a sent game plays from its ambience: fewer than a room, each one on their own. */
export const SENT_GAME_DILEMMAS = 5;

/** The most dilemmas a sent game plays, whatever the sender sets. */
export const MAXIMUM_SENT_GAME_DILEMMAS = 8;

/**
 * How many each member predicts (glossary, «Predicciones»): every other member, or 3 per dilemma,
 * spread across the game; only a nominal game predicts 3 per dilemma.
 */
export const SENT_GAME_PREDICTIONS = ['everyone', 'three-per-dilemma'] as const;
export type SentGamePredictions = (typeof SENT_GAME_PREDICTIONS)[number];

/** How many others each member predicts in each dilemma with «3 por dilema». */
export const PREDICTIONS_PER_DILEMMA = 3;

/** From how many members, the sender too, a nominal game predicts 3 per dilemma unless set otherwise. */
export const MEMBERS_TO_PREDICT_THREE_PER_DILEMMA = 7;

export interface SentGameSettings {
  /** The ambience the sender chose, or custom once they changed something. */
  readonly ambience: AmbienceOrCustom;
  readonly play: PlaySettingsSnapshot<SentRoundSnapshot>;
  readonly deadlineHours: DeadlineHours;
  /**
   * How the device of the sender says when it closes, in its language and on its clock, as its
   * message to the group says it: the preview of the link, which the server makes, says it too.
   */
  readonly deadlineText: string;
  /** The name the sender gave it, if any (glossary, «Nombre de la partida»). */
  readonly name: string | null;
  readonly predictions: SentGamePredictions;
}

/**
 * A member of a sent game: a nickname the sender wrote, with its avatar, and who claimed it, if
 * anyone has. The sender is a member too, claimed from the start.
 */
export interface SentGameMember {
  readonly id: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  /** Who uses the device that claimed it; null until someone does. It never travels to the others. */
  readonly identity: string | null;
}

export interface SentGameSnapshot {
  readonly id: string;
  readonly senderId: string;
  readonly settings: SentGameSettings;
  readonly dilemmas: readonly GameDilemma[];
  readonly createdAt: Date;
  readonly closedAt: Date | null;
  readonly closedBy: ClosedBy | null;
  readonly version: number;
  readonly peopleInTheGap: readonly { readonly dilemmaId: string; readonly memberId: string }[];
  readonly members: readonly (SentGameMember & {
    readonly optionOrders: readonly {
      readonly dilemmaId: string;
      readonly optionOrder: readonly string[];
    }[];
    readonly answers: readonly ({ readonly dilemmaId: string } & AnswerProps)[];
    /** The dilemmas the member reported, and whether as offensive, which lets them skip it. */
    readonly reports: readonly { readonly dilemmaId: string; readonly offensive: boolean }[];
    /** The dilemmas the member skipped after reporting them as offensive. */
    readonly skipped: readonly string[];
    /** Whether the member sits out: the group no longer waits for them. */
    readonly sittingOut: boolean;
    /** Whether they sit out because the sender stopped waiting for them. */
    readonly stoppedWaiting: boolean;
    /** Whose device the nickname is kept for, while nobody claims it; null for none. */
    readonly keptFor: string | null;
    /** The avatar the device chose on claiming the nickname, over the one it was sent with. */
    readonly chosenAvatar: {
      readonly face: string;
      readonly hair: string;
      readonly color: string;
    } | null;
  })[];
}

interface MemberState {
  readonly id: string;
  nickname: NicknameVO;
  /** The avatar the member was sent with. */
  readonly avatar: AvatarVO;
  /** The one the device chose on claiming the nickname, which it shows instead; none until then. */
  chosenAvatar: AvatarVO | null;
  identity: IdVO | null;
  /** Who the nickname is kept for until someone claims it (glossary, «Apodo reservado»). */
  keptFor: IdVO | null;
  readonly optionOrders: Map<string, readonly string[]>;
  readonly answers: Map<string, AnswerVO>;
  readonly reports: Map<string, boolean>;
  readonly skipped: Set<string>;
  sittingOut: boolean;
  /** The sender stopped waiting for them: they sit out until either of the two takes it back. */
  stoppedWaiting: boolean;
}

/** A member as the game is sent: claimed, kept for a device, or free. */
interface NewMember {
  readonly id: string;
  readonly nickname: NicknameVO;
  readonly avatar: AvatarVO;
  readonly identity: string | null;
  readonly keptFor: string | null;
}

/**
 * A game the sender sends to their group (glossary, «Partida enviada»): fixed members, no room, no
 * rounds in common. Each member claims their nickname on a device and answers the dilemmas in their
 * order, at their own pace, until it closes: when every member has finished or its deadline ends.
 * Then each one sees the reveal of each dilemma and the results, which it works out on reading.
 */
export class SentGame {
  readonly #id: IdVO;
  readonly #senderId: string;
  readonly #settings: SentGameSettings;
  readonly #dilemmas: readonly DilemmaVO[];
  readonly #createdAt: Date;
  #closedAt: Date | null = null;
  #closedBy: ClosedBy | null = null;
  /** Goes up with every change, so two devices that change it at once do not overwrite each other. */
  #version = 0;
  #peopleInTheGap = new Map<string, string>();
  #predictionsSpread: PredictionsSpread | undefined;
  /** In the order the sender wrote them, the sender first. */
  readonly #members = new Map<string, MemberState>();

  private constructor(
    id: string,
    senderId: string,
    settings: SentGameSettings,
    dilemmas: readonly GameDilemma[],
    createdAt: Date,
  ) {
    if (dilemmas.length === 0) throw new DilemmasMissingError();
    const ids = dilemmas.map(({ dilemmaId }) => dilemmaId);
    const repeated = ids.find((dilemmaId, index) => ids.indexOf(dilemmaId) !== index);
    if (repeated !== undefined) throw new DuplicateDilemmaError(repeated);
    if (!(DEADLINES_IN_HOURS as readonly unknown[]).includes(settings.deadlineHours)) {
      throw new InvalidDeadlineError(settings.deadlineHours);
    }

    this.#id = new IdVO(id);
    this.#senderId = senderId;
    this.#settings = {
      ambience: settings.ambience,
      play: new PlaySettingsVO(settings.play, SENT_GAME_ORIGINS).toSnapshot(),
      deadlineHours: settings.deadlineHours,
      deadlineText: settings.deadlineText,
      name: settings.name === null ? null : gameNameOf(settings.name),
      predictions: predictionsOf(settings),
    };
    this.#dilemmas = dilemmas.map(
      ({ dilemmaId, version, optionIds, hasGap, fixedOrder }) =>
        new DilemmaVO(dilemmaId, version, optionIds, hasGap, fixedOrder),
    );
    this.#createdAt = new Date(createdAt);
  }

  /**
   * The sender sends the game to the members they wrote, the sender first and claimed by their own
   * device. Each other member gets an avatar at random that no member has, which they may change on
   * claiming their nickname; each member gets the
   * options of each dilemma in an order of their own, and each dilemma with the gap its person.
   */
  static send(
    {
      id,
      sender,
      memberNicknames,
      settings,
      dilemmas,
      at,
      memberIds,
    }: {
      /** The id of the link: secret, as anyone who has it can claim a free nickname. */
      readonly id: string;
      readonly sender: {
        readonly nickname: string;
        readonly avatar: AvatarVO;
        readonly identity: string;
        readonly underEighteen: boolean;
      };
      /** The nicknames of the others, in the order the sender wrote them. */
      readonly memberNicknames: readonly string[];
      readonly settings: SentGameSettings;
      readonly dilemmas: readonly GameDilemma[];
      readonly at: Date;
      /** One id for each member, the sender first. */
      readonly memberIds: readonly string[];
    },
    randomness: Randomness,
  ): SentGame {
    const nicknames = SentGame.ensureCanBeSent({ sender, memberNicknames, settings });
    const worn: AvatarVO[] = [sender.avatar];
    const members = nicknames.map((nickname, index): NewMember => {
      const memberId = memberIds[index] as string;
      if (index === 0) {
        const { avatar, identity } = sender;
        return { id: memberId, nickname, avatar, identity, keptFor: null };
      }
      const avatar = pickOne(
        AvatarVO.all().filter((candidate) => !worn.some((taken) => taken.equals(candidate))),
        randomness,
      );
      worn.push(avatar);
      return { id: memberId, nickname, avatar, identity: null, keptFor: null };
    });
    return SentGame.#deal({ id, members, settings, dilemmas, at }, randomness);
  }

  /**
   * A player sends the game to those who played with them in a room, the sender first and claimed by
   * their own device: each member with the nickname and the avatar they had there, and their nickname
   * kept for the device they played with, which goes straight in. Nobody under 18 is among them in a
   * game for adults, which is up to the room.
   */
  static sendToRoom(
    {
      id,
      members,
      settings,
      dilemmas,
      at,
    }: {
      readonly id: string;
      /** The sender first, without two with the same nickname. */
      readonly members: readonly {
        readonly id: string;
        readonly identity: string;
        readonly nickname: string;
        readonly avatar: AvatarVO;
      }[];
      readonly settings: SentGameSettings;
      readonly dilemmas: readonly GameDilemma[];
      readonly at: Date;
    },
    randomness: Randomness,
  ): SentGame {
    const [sender, ...others] = members.map(({ nickname }) => nickname);
    const nicknames = SentGame.ensureCanBeSent({
      sender: { nickname: sender ?? '', underEighteen: false },
      memberNicknames: others,
      settings,
    });
    return SentGame.#deal(
      {
        id,
        members: members.map((member, index) => ({
          id: member.id,
          nickname: nicknames[index] as NicknameVO,
          avatar: member.avatar,
          identity: index === 0 ? member.identity : null,
          keptFor: index === 0 ? null : member.identity,
        })),
        settings,
        dilemmas,
        at,
      },
      randomness,
    );
  }

  /** Deals each member the options of each dilemma, and each dilemma with the gap its person. */
  static #deal(
    {
      id,
      members,
      settings,
      dilemmas,
      at,
    }: {
      readonly id: string;
      readonly members: readonly NewMember[];
      readonly settings: SentGameSettings;
      readonly dilemmas: readonly GameDilemma[];
      readonly at: Date;
    },
    randomness: Randomness,
  ): SentGame {
    const game = new SentGame(id, (members[0] as NewMember).id, settings, dilemmas, at);
    for (const { id: memberId, nickname, avatar, identity, keptFor } of members) {
      game.#members.set(memberId, {
        id: new IdVO(memberId).value,
        nickname,
        avatar,
        chosenAvatar: null,
        identity: identity === null ? null : new IdVO(identity),
        keptFor: keptFor === null ? null : new IdVO(keptFor),
        optionOrders: new Map(
          game.#dilemmas.map((dilemma) => [dilemma.dilemmaId, optionOrderFor(dilemma, randomness)]),
        ),
        answers: new Map(),
        reports: new Map(),
        skipped: new Set(),
        sittingOut: false,
        stoppedWaiting: false,
      });
    }
    game.#peopleInTheGap = peopleInTheGap(
      game.#dilemmas.filter(({ hasGap }) => hasGap).map(({ dilemmaId }) => dilemmaId),
      [...game.#members.keys()],
      randomness,
    );
    game.#version = 1;
    return game;
  }

  /**
   * What a game can be sent with: from 2 members, or 3 if anonymous, up to 50, the sender too,
   * without two with the same nickname, a deadline of 24 hours, 3 days or 1 week, 3 predictions per
   * dilemma only if nominal, and no dilemmas for adults if the sender is under 18. The nicknames, the sender first.
   */
  static ensureCanBeSent({
    sender,
    memberNicknames,
    settings,
  }: {
    readonly sender: { readonly nickname: string; readonly underEighteen: boolean };
    readonly memberNicknames: readonly string[];
    readonly settings: SentGameSettings;
  }): NicknameVO[] {
    if (!(DEADLINES_IN_HOURS as readonly unknown[]).includes(settings.deadlineHours)) {
      throw new InvalidDeadlineError(settings.deadlineHours);
    }
    if (settings.name !== null) gameNameOf(settings.name);
    predictionsOf(settings);
    if (settings.play.rounds.length > MAXIMUM_SENT_GAME_DILEMMAS) {
      throw new InvalidRoomSettingError('rounds', settings.play.rounds.length);
    }
    const { variant, adultsOnly } = new PlaySettingsVO(settings.play, SENT_GAME_ORIGINS);
    if (adultsOnly && sender.underEighteen) throw new AdultsOnlySentGameError('new');
    const nicknames = [sender.nickname, ...memberNicknames].map(
      (nickname) => new NicknameVO(nickname),
    );
    if (nicknames.length < MINIMUM_PLAYERS[variant]) {
      throw new NotEnoughPlayersError(MINIMUM_PLAYERS[variant]);
    }
    if (nicknames.length > MAXIMUM_PLAYERS) throw new TooManyMembersError(MAXIMUM_PLAYERS);
    nicknames.forEach((nickname, index) => {
      if (nicknames.slice(0, index).some((before) => before.sameAs(nickname))) {
        throw new DuplicateNicknameError(nickname.value);
      }
    });
    return nicknames;
  }

  /**
   * How many each member predicts unless the sender sets otherwise: everyone up to 6 members, 3 per
   * dilemma from 7 in a nominal game.
   */
  static defaultPredictions(variant: RoomVariant, members: number): SentGamePredictions {
    return variant === 'nominal' && members >= MEMBERS_TO_PREDICT_THREE_PER_DILEMMA
      ? 'three-per-dilemma'
      : 'everyone';
  }

  /** Whether a sent game of that many members plays the dilemmas with the gap. */
  static playsTheGap(variant: RoomVariant, members: number): boolean {
    return members >= MINIMUM_PLAYERS_FOR_THE_GAP[variant];
  }

  get id(): string {
    return this.#id.value;
  }

  get senderId(): string {
    return this.#senderId;
  }

  get settings(): SentGameSettings {
    return { ...this.#settings, play: { ...this.#settings.play } };
  }

  get variant(): RoomVariant {
    return this.#settings.play.variant;
  }

  get dilemmas(): readonly GameDilemma[] {
    return this.#dilemmas.map(({ dilemmaId, version, optionIds, hasGap, fixedOrder }) => ({
      dilemmaId,
      version,
      optionIds,
      hasGap,
      fixedOrder,
    }));
  }

  get createdAt(): Date {
    return new Date(this.#createdAt);
  }

  /** When its deadline ends: it closes then, if every member has not finished before. */
  get deadlineAt(): Date {
    return new Date(this.#createdAt.getTime() + this.#settings.deadlineHours * MS_PER_HOUR);
  }

  get version(): number {
    return this.#version;
  }

  /** In the order the sender wrote them, the sender first. */
  get members(): readonly SentGameMember[] {
    return [...this.#members.values()].map((member) => this.#memberOf(member));
  }

  /**
   * What it played of each dilemma once its closing is recorded, which reveals them all: the option
   * of each vote, by its position among the options of the dilemma; never who, and nobody reacts.
   */
  get dilemmaPlays(): readonly DilemmaPlay[] {
    if (this.#closedAt === null) return [];
    return this.#dilemmas.map((dilemma) => ({
      dilemmaId: dilemma.dilemmaId,
      version: dilemma.version,
      positions: [...this.#answersTo(dilemma.dilemmaId).values()].flatMap(({ vote }) => {
        const position = vote === null ? -1 : dilemma.optionIds.indexOf(vote);
        return position === -1 ? [] : [position];
      }),
      reactions: [],
    }));
  }

  /** Whether it is closed at that moment: once closed, or once its deadline has ended. */
  isClosedAt(at: Date): boolean {
    return this.#closedAt !== null || at.getTime() >= this.deadlineAt.getTime();
  }

  /** When it closed and why, once it has been recorded; null until then. */
  get closing(): { readonly at: Date; readonly by: ClosedBy } | null {
    if (!this.#closedAt || !this.#closedBy) return null;
    return { at: new Date(this.#closedAt), by: this.#closedBy };
  }

  /**
   * Records that the deadline closed it, once it has ended and if nothing closed it before. Whether
   * it recorded it.
   */
  closeIfDeadlineEnded(at: Date): boolean {
    if (this.#closedAt !== null || at.getTime() < this.deadlineAt.getTime()) return false;
    this.#closedAt = this.deadlineAt;
    this.#closedBy = 'deadline';
    this.#version += 1;
    return true;
  }

  /** Whether its data are due to be deleted: a day after it closed. */
  isDueForDeletionAt(at: Date): boolean {
    const closedAt = this.#closedAt ?? (this.isClosedAt(at) ? this.deadlineAt : null);
    return closedAt !== null && at.getTime() - closedAt.getTime() >= KEPT_AFTER_CLOSING_MS;
  }

  /** The member the device claimed; null if it claimed none. */
  memberOf(identity: string): SentGameMember | null {
    const member = [...this.#members.values()].find(
      (candidate) => candidate.identity?.value === identity,
    );
    return member ? this.#memberOf(member) : null;
  }

  /**
   * The member whose nickname is kept for the device, while nobody claimed it and the device claimed
   * none (glossary, «Apodo reservado»); null for none.
   */
  memberKeptFor(identity: string): SentGameMember | null {
    const member = this.#keptFor(identity);
    return member && !this.memberOf(identity) ? this.#memberOf(member) : null;
  }

  /**
   * The device claims a free nickname, also one kept for another device, and that member is theirs
   * from then on (glossary, «Elegir tu apodo»), with the avatar it chose or the one the member had;
   * also once it has closed, to see its result. Nobody under 18 claims one in a game with dilemmas
   * for adults.
   */
  claim(memberId: string, identity: string, underEighteen: boolean, avatar?: AvatarVO): void {
    if (this.#settings.play.adultsOnly && underEighteen) throw new AdultsOnlySentGameError(this.id);
    if (this.memberOf(identity)) throw new AlreadyAMemberError(this.id);
    const member = this.#stateOf(memberId);
    if (member.identity !== null) throw new MemberClaimedError(memberId);
    member.identity = new IdVO(identity);
    member.keptFor = null;
    this.#keepNothingFor(identity);
    if (avatar) member.chosenAvatar = avatar;
    this.#version += 1;
  }

  /** The members who have not finished yet, claimed or not, in their order. */
  get missingMemberIds(): readonly string[] {
    return [...this.#members.keys()].filter((memberId) => !this.hasFinished(memberId));
  }

  /** Whether the member has answered or skipped every dilemma, or sits out. */
  hasFinished(memberId: string): boolean {
    return this.#stateOf(memberId).sittingOut || this.nextPositionOf(memberId) === null;
  }

  /** Whether the sender stopped waiting for the member (glossary, «Dejar de esperar»). */
  hasStoppedWaitingFor(memberId: string): boolean {
    return this.#stateOf(memberId).stoppedWaiting;
  }

  /**
   * The sender stops waiting for a member still missing, while it is open (glossary, «Dejar de
   * esperar»): what they answered stays and what they did not counts as did not vote, unless they
   * play again. If nobody else was missing, it closes, and so only if the sender knows it does.
   */
  stopWaitingFor(
    senderId: string,
    memberId: string,
    at: Date,
    { closing = false }: { readonly closing?: boolean } = {},
  ): void {
    this.#ensureOpen(at);
    this.#ensureSender(senderId);
    if (memberId === this.#senderId || this.hasFinished(memberId)) {
      throw new CannotStopWaitingError(memberId);
    }
    if (!closing && this.missingMemberIds.length === 1) throw new ClosesTheSentGameError(memberId);
    const member = this.#stateOf(memberId);
    member.sittingOut = true;
    member.stoppedWaiting = true;
    this.#version += 1;
    this.#closeIfEveryoneFinished(at);
  }

  /**
   * The sender waits again for a member they stopped waiting for, while it is open. Nothing changes
   * for whoever plays, nor for whoever said they will not play, which only they take back.
   */
  waitAgainFor(senderId: string, memberId: string, at: Date): void {
    this.#ensureOpen(at);
    this.#ensureSender(senderId);
    const member = this.#stateOf(memberId);
    if (!member.stoppedWaiting) return;
    member.sittingOut = false;
    member.stoppedWaiting = false;
    this.#version += 1;
  }

  /** Whether the member may delete it at that moment, as `ensureCanBeDeletedBy` says. */
  canBeDeletedBy(memberId: string, at: Date): boolean {
    return memberId === this.#senderId && !this.isClosedAt(at) && !this.#someoneElseAnswered();
  }

  /**
   * Only the sender deletes it, for everyone, while it is open and nobody else has answered or
   * skipped a dilemma (glossary, «Eliminar la partida»); from then on, they may close it.
   */
  ensureCanBeDeletedBy(memberId: string, at: Date): void {
    this.#ensureOpen(at);
    this.#ensureSender(memberId);
    if (this.#someoneElseAnswered()) throw new SomeoneElseAnsweredError(this.id);
  }

  /**
   * The sender closes it now, for everyone, as if its deadline ended (glossary, «Cerrar ya»): what
   * is missing counts as did not vote, and everyone sees the result.
   */
  closeNow(senderId: string, at: Date): void {
    this.#ensureOpen(at);
    this.#ensureSender(senderId);
    this.#closedAt = new Date(at);
    this.#closedBy = 'sender';
    this.#version += 1;
  }

  /** Whether the member sits out (glossary, «No jugar»). */
  isSittingOut(memberId: string): boolean {
    return this.#stateOf(memberId).sittingOut;
  }

  /**
   * Whether the device may let go of the nickname of the member (glossary, «Soltar el apodo»): not
   * the sender's, chosen on sending, nor one played with, answering or skipping a dilemma.
   */
  canLetGoOfNickname(memberId: string): boolean {
    const member = this.#stateOf(memberId);
    return (
      memberId !== this.#senderId &&
      member.identity !== null &&
      !member.stoppedWaiting &&
      member.answers.size === 0 &&
      member.skipped.size === 0
    );
  }

  /**
   * The device lets go of a nickname that was not theirs, while it is open: it is free again, with the
   * avatar it was sent with, without the reports made with it, which Moderation already heard of.
   */
  letGoOfNickname(memberId: string, at: Date): void {
    this.#ensureOpen(at);
    if (!this.canLetGoOfNickname(memberId)) throw new NicknameInPlayError(memberId);
    const member = this.#stateOf(memberId);
    member.identity = null;
    member.chosenAvatar = null;
    member.reports.clear();
    member.sittingOut = false;
    this.#version += 1;
  }

  /**
   * The member will not play, while it is open and they have dilemmas left (glossary, «No jugar»):
   * the group no longer waits for them, and what they did not answer counts as did not vote once it
   * closes. If nobody else was missing, it closes.
   */
  sitOut(memberId: string, at: Date): void {
    this.#ensureOpen(at);
    if (this.dilemmasLeftOf(memberId) === 0) throw new NothingLeftToPlayError(memberId);
    const member = this.#stateOf(memberId);
    member.sittingOut = true;
    // Their own decision from now on: the sender cannot make the group wait for them again.
    member.stoppedWaiting = false;
    this.#version += 1;
    this.#closeIfEveryoneFinished(at);
  }

  /**
   * The member who sat out plays again where they left it, while it is open, and the group waits for
   * them again, also when it was the sender who stopped waiting.
   */
  playAgain(memberId: string, at: Date): void {
    this.#ensureOpen(at);
    const member = this.#stateOf(memberId);
    member.sittingOut = false;
    member.stoppedWaiting = false;
    this.#version += 1;
  }

  /** How many dilemmas the member has neither answered nor skipped. */
  dilemmasLeftOf(memberId: string): number {
    const member = this.#stateOf(memberId);
    return this.#dilemmas.filter(
      ({ dilemmaId }) => !member.answers.has(dilemmaId) && !member.skipped.has(dilemmaId),
    ).length;
  }

  /** The position of the first dilemma the member has neither answered nor skipped; null once finished. */
  nextPositionOf(memberId: string): number | null {
    const member = this.#stateOf(memberId);
    const position = this.#dilemmas.findIndex(
      ({ dilemmaId }) => !member.answers.has(dilemmaId) && !member.skipped.has(dilemmaId),
    );
    return position === -1 ? null : position;
  }

  /**
   * The member answers a dilemma, or changes their answer, until it closes: a complete answer, the
   * vote with the distribution prediction and Ready in an anonymous game and the vote with a
   * prediction for each other member in a nominal one; the person in the gap answers with the
   * predictions alone. They answer the dilemmas in their order, and may go back to any they answered.
   * No time is kept: there is no start in common to count it from. Once every member has finished,
   * it closes.
   */
  answer(memberId: string, dilemmaId: string, draft: AnswerDraft, seal: Seal, at: Date): void {
    this.#ensureOpen(at);
    const dilemma = this.#dilemmaOf(dilemmaId);
    const member = this.#stateOf(memberId);
    if (member.skipped.has(dilemmaId)) throw new DilemmaSkippedError(dilemmaId);
    if (member.sittingOut) throw new SittingOutError(memberId);
    const next = this.nextPositionOf(memberId);
    if (next !== null && this.#positionOf(dilemmaId) > next) {
      throw new DilemmaOutOfOrderError(dilemmaId);
    }

    const variant = this.variant;
    const playersToPredict = this.playersToPredictBy(memberId, dilemmaId);
    const votePredictions = draft.votePredictions ?? [];
    ensurePredictionsFit({ variant, dilemma, playersToPredict, votePredictions });
    const previous = member.answers.get(dilemmaId);
    const answer = new AnswerVO({
      vote: checkedVote(dilemma, this.#peopleInTheGap.get(dilemmaId) === memberId, draft.vote),
      votePredictions,
      distributionPrediction: distributionPredictionFor({
        variant,
        dilemma,
        optionOrder: this.optionOrderOf(memberId, dilemmaId),
        shares: draft.distributionPrediction,
        previous,
      }),
      ready: variant === 'anonymous' && draft.ready === true,
      optionOrder: this.optionOrderOf(memberId, dilemmaId),
      responseTimeMs: null,
      language: draft.language ?? previous?.language ?? null,
      seal,
    });
    if (!isCompleteAnswer({ variant, answer, playersToPredict })) {
      throw new AnswerIncompleteError(dilemmaId);
    }

    member.answers.set(dilemmaId, answer);
    this.#version += 1;
    this.#closeIfEveryoneFinished(at);
  }

  /**
   * The member reported a dilemma, once, also from the result: Moderation must hear of it while the
   * game is kept. Reported as offensive while the game is open, they may skip it.
   */
  recordReport(memberId: string, dilemmaId: string, offensive: boolean): void {
    this.#dilemmaOf(dilemmaId);
    const member = this.#stateOf(memberId);
    if (member.reports.has(dilemmaId)) throw new DilemmaAlreadyReportedError(dilemmaId);
    member.reports.set(dilemmaId, offensive);
    this.#version += 1;
  }

  /**
   * The member skips a dilemma they reported as offensive: it is recorded as "did not vote", for
   * good, and they go on with the next one.
   */
  skip(memberId: string, dilemmaId: string, at: Date): void {
    this.#ensureOpen(at);
    this.#dilemmaOf(dilemmaId);
    const member = this.#stateOf(memberId);
    if (member.skipped.has(dilemmaId)) return;
    if (member.sittingOut) throw new SittingOutError(memberId);
    if (member.reports.get(dilemmaId) !== true) {
      throw new DilemmaNotReportedAsOffensiveError(dilemmaId);
    }
    member.answers.delete(dilemmaId);
    member.skipped.add(dilemmaId);
    this.#version += 1;
    this.#closeIfEveryoneFinished(at);
  }

  /** The dilemmas the member reported, in the order of the dilemmas. */
  reportsOf(
    memberId: string,
  ): readonly { readonly dilemmaId: string; readonly offensive: boolean }[] {
    const { reports } = this.#stateOf(memberId);
    return this.#dilemmas.flatMap(({ dilemmaId }) => {
      const offensive = reports.get(dilemmaId);
      return offensive === undefined ? [] : [{ dilemmaId, offensive }];
    });
  }

  /** The options of the dilemma in the order the member sees them. */
  optionOrderOf(memberId: string, dilemmaId: string): readonly string[] {
    this.#dilemmaOf(dilemmaId);
    return [...(this.#stateOf(memberId).optionOrders.get(dilemmaId) as readonly string[])];
  }

  /**
   * The members whose vote the member predicts in the dilemma: in a nominal game, every other
   * member but the person in the gap, whom nobody predicts, also who has not opened the link yet,
   * or 3 of them spread across the game with «3 por dilema»; none in an anonymous one.
   */
  playersToPredictBy(memberId: string, dilemmaId: string): readonly string[] {
    this.#dilemmaOf(dilemmaId);
    this.#stateOf(memberId);
    if (this.variant === 'anonymous') return [];
    if (this.#settings.predictions === 'three-per-dilemma') {
      return this.#spread().of(memberId, dilemmaId);
    }
    const person = this.#peopleInTheGap.get(dilemmaId);
    return [...this.#members.keys()].filter((other) => other !== memberId && other !== person);
  }

  /** Whom each member predicts with «3 por dilema»: the members never change once sent. */
  #spread(): PredictionsSpread {
    this.#predictionsSpread ??= spreadPredictions({
      memberIds: [...this.#members.keys()],
      dilemmas: this.#dilemmas.map(({ dilemmaId }) => ({
        dilemmaId,
        personInTheGap: this.#peopleInTheGap.get(dilemmaId) ?? null,
      })),
      perDilemma: PREDICTIONS_PER_DILEMMA,
    });
    return this.#predictionsSpread;
  }

  /** The member whose nickname takes the gap of the dilemma, the same for everyone; null without a gap. */
  personInTheGap(dilemmaId: string): string | null {
    this.#dilemmaOf(dilemmaId);
    return this.#peopleInTheGap.get(dilemmaId) ?? null;
  }

  /** The answers of one member, in the order of the dilemmas. Who may see them is up to the caller. */
  answersOf(memberId: string): readonly ({ readonly dilemmaId: string } & AnswerProps)[] {
    const { answers } = this.#stateOf(memberId);
    return this.#dilemmas.flatMap(({ dilemmaId }) => {
      const answer = answers.get(dilemmaId);
      return answer ? [{ dilemmaId, ...answer.toProps() }] : [];
    });
  }

  /**
   * Once closed, the dilemmas recorded as "did not vote" for the member: those they skipped and,
   * but where they were the person in the gap, those they did not answer.
   */
  didNotVoteOf(
    memberId: string,
    at: Date,
  ): readonly { readonly dilemmaId: string; readonly reason: DidNotVoteReason }[] {
    this.#ensureClosed(at);
    const member = this.#stateOf(memberId);
    return this.#dilemmas.flatMap(
      ({ dilemmaId }): { readonly dilemmaId: string; readonly reason: DidNotVoteReason }[] => {
        if (member.skipped.has(dilemmaId)) return [{ dilemmaId, reason: 'reported' }];
        if (member.answers.has(dilemmaId) || this.#peopleInTheGap.get(dilemmaId) === memberId) {
          return [];
        }
        return [{ dilemmaId, reason: 'not-answered' }];
      },
    );
  }

  /** Once closed, what the reveal of the dilemma at that position shows, the same for every member. */
  revealOf(position: number, at: Date): DilemmaRevealed {
    this.#ensureClosed(at);
    const dilemma = this.#dilemmas[position];
    if (!dilemma) throw new DilemmaNotRevealedError(position);
    const person = this.#peopleInTheGap.get(dilemma.dilemmaId) ?? null;
    return revealDilemma({
      position,
      dilemma,
      variant: this.variant,
      personInTheGap: person,
      askedIds: [...this.#members.keys()].filter((memberId) => memberId !== person),
      answers: this.#answersTo(dilemma.dilemmaId),
      chosenBy: null,
    });
  }

  /** Once closed, what the predictions of the member scored in each dilemma; null for none made. */
  pointsOf(
    memberId: string,
    at: Date,
  ): readonly { readonly dilemmaId: string; readonly points: number | null }[] {
    this.#ensureClosed(at);
    this.#stateOf(memberId);
    return this.#dilemmas.flatMap((dilemma) => {
      const points = this.#pointsIn(dilemma);
      return points.has(memberId)
        ? [{ dilemmaId: dilemma.dilemmaId, points: points.get(memberId) ?? null }]
        : [];
    });
  }

  /**
   * Once closed, among every member: its titles, the ranking and, in a nominal game, who knows each
   * one best. Nobody reacts and no time is kept, so it has no Imán de reacciones nor El Rayo.
   */
  results(at: Date): GameResults {
    this.#ensureClosed(at);
    const points = new Map(
      this.#dilemmas.map((dilemma) => [dilemma.dilemmaId, this.#pointsIn(dilemma)]),
    );
    return resultsOf({
      variant: this.variant,
      averagePerPrediction: this.#settings.predictions === 'three-per-dilemma',
      players: [...this.#members.keys()].map((memberId) => ({
        playerId: memberId,
        points: [...points.values()].reduce(
          (total, scored) => total + (scored.get(memberId) ?? 0),
          0,
        ),
      })),
      dilemmas: this.#dilemmas.map(({ dilemmaId }) => ({
        dilemmaId,
        personInTheGap: this.#peopleInTheGap.get(dilemmaId) ?? null,
        answers: this.#answersTo(dilemmaId),
        points: points.get(dilemmaId) as Map<string, number | null>,
        voteReactions: [],
      })),
    });
  }

  /**
   * Once closed, for the card of the group and the screens of the group of an anonymous game: the
   * dilemma that divided it the most, of those with enough votes to show their distribution.
   */
  mostDivisiveDilemma(at: Date): string | null {
    return mostDivisiveDilemma(this.#distributions(at));
  }

  /** Once closed, the dilemma the group agreed on the most; null when it is the one that divided it the most. */
  mostUnanimousDilemma(at: Date): string | null {
    const unanimous = mostUnanimousDilemma(this.#distributions(at));
    return unanimous === this.mostDivisiveDilemma(at) ? null : unanimous;
  }

  /**
   * A device signs in to an account: the member it claimed, or whose nickname is kept for it, is of
   * the account. Where the account already claimed one, or has one kept and the device claimed none,
   * nothing changes and it answers false: the account wins, and the device leaves as whoever deletes
   * their data.
   */
  relink(from: string, into: string): boolean {
    if (this.memberOf(into)) return false;
    const claimed = [...this.#members.values()].find(({ identity }) => identity?.value === from);
    const kept = this.#keptFor(from);
    if (claimed) {
      claimed.identity = new IdVO(into);
      this.#keepNothingFor(into);
    } else if (kept && !this.#keptFor(into)) {
      kept.keptFor = new IdVO(into);
    } else {
      return false;
    }
    this.#version += 1;
    return true;
  }

  /**
   * The team withdrew the nickname of whoever is behind the device: the member they claimed, or kept
   * for them, takes the generic one if they go by it here, also with the number that tells them
   * apart. Whether it did.
   */
  withdrawNickname(identity: string, nickname: string): boolean {
    const member =
      [...this.#members.values()].find((candidate) => candidate.identity?.value === identity) ??
      this.#keptFor(identity);
    if (!member || !goesBy(member.nickname, new NicknameVO(nickname))) return false;
    member.nickname = this.#genericNicknameFor(member);
    this.#version += 1;
    return true;
  }

  /**
   * Whoever is behind the device withdrew the game consent or deleted their data: the member, claimed
   * or kept for them, is free again, as «Jugador N» like a forgotten player of a room, without their
   * answers, nor what the others predicted about them.
   */
  forget(identity: string): void {
    const member =
      [...this.#members.values()].find((candidate) => candidate.identity?.value === identity) ??
      this.#keptFor(identity);
    if (!member) return;
    this.#keepNothingFor(identity);
    member.identity = null;
    member.nickname = this.#genericNicknameFor(member);
    member.answers.clear();
    member.reports.clear();
    member.skipped.clear();
    // Forgetting whoever the sender stopped waiting for does not make the group wait for them again.
    member.sittingOut = member.stoppedWaiting;
    member.chosenAvatar = null;
    for (const other of this.#members.values()) {
      for (const [dilemmaId, answer] of other.answers) {
        other.answers.set(dilemmaId, answer.withoutPredictionsAbout(member.id));
      }
    }
    this.#version += 1;
  }

  toSnapshot(): SentGameSnapshot {
    return {
      id: this.id,
      senderId: this.#senderId,
      settings: this.settings,
      dilemmas: this.dilemmas,
      createdAt: this.createdAt,
      closedAt: this.#closedAt && new Date(this.#closedAt),
      closedBy: this.#closedBy,
      version: this.#version,
      peopleInTheGap: [...this.#peopleInTheGap].map(([dilemmaId, memberId]) => ({
        dilemmaId,
        memberId,
      })),
      members: [...this.#members.values()].map((member) => ({
        ...this.#memberOf(member),
        optionOrders: [...member.optionOrders].map(([dilemmaId, optionOrder]) => ({
          dilemmaId,
          optionOrder: [...optionOrder],
        })),
        answers: this.answersOf(member.id),
        reports: this.reportsOf(member.id),
        skipped: this.#dilemmas
          .map(({ dilemmaId }) => dilemmaId)
          .filter((dilemmaId) => member.skipped.has(dilemmaId)),
        avatar: { face: member.avatar.face, hair: member.avatar.hair, color: member.avatar.color },
        sittingOut: member.sittingOut,
        stoppedWaiting: member.stoppedWaiting,
        keptFor: member.keptFor?.value ?? null,
        chosenAvatar: member.chosenAvatar && {
          face: member.chosenAvatar.face,
          hair: member.chosenAvatar.hair,
          color: member.chosenAvatar.color,
        },
      })),
    };
  }

  static restore(snapshot: SentGameSnapshot): SentGame {
    const game = new SentGame(
      snapshot.id,
      snapshot.senderId,
      snapshot.settings,
      snapshot.dilemmas,
      snapshot.createdAt,
    );
    game.#closedAt = snapshot.closedAt && new Date(snapshot.closedAt);
    game.#closedBy = snapshot.closedBy;
    game.#version = snapshot.version;
    game.#peopleInTheGap = new Map(
      snapshot.peopleInTheGap.map(({ dilemmaId, memberId }) => [dilemmaId, memberId]),
    );
    for (const member of snapshot.members) {
      game.#members.set(member.id, {
        id: member.id,
        nickname: new NicknameVO(member.nickname),
        avatar: new AvatarVO(member.avatar.face, member.avatar.hair, member.avatar.color),
        chosenAvatar:
          member.chosenAvatar &&
          new AvatarVO(
            member.chosenAvatar.face,
            member.chosenAvatar.hair,
            member.chosenAvatar.color,
          ),
        identity: member.identity === null ? null : new IdVO(member.identity),
        keptFor: member.keptFor === null ? null : new IdVO(member.keptFor),
        optionOrders: new Map(
          member.optionOrders.map(({ dilemmaId, optionOrder }) => [dilemmaId, [...optionOrder]]),
        ),
        answers: new Map(
          member.answers.map(({ dilemmaId, ...props }) => [dilemmaId, new AnswerVO(props)]),
        ),
        reports: new Map(member.reports.map(({ dilemmaId, offensive }) => [dilemmaId, offensive])),
        skipped: new Set(member.skipped),
        sittingOut: member.sittingOut,
        stoppedWaiting: member.stoppedWaiting,
      });
    }
    return game;
  }

  #memberOf(member: MemberState): SentGameMember {
    return {
      id: member.id,
      nickname: member.nickname.value,
      avatar: shownAvatar(member),
      identity: member.identity?.value ?? null,
    };
  }

  /** The free member whose nickname is kept for that device. */
  #keptFor(identity: string): MemberState | undefined {
    return [...this.#members.values()].find(({ keptFor }) => keptFor?.value === identity);
  }

  #keepNothingFor(identity: string): void {
    const member = this.#keptFor(identity);
    if (member) member.keptFor = null;
  }

  #someoneElseAnswered(): boolean {
    return [...this.#members.values()].some(
      ({ id, answers, skipped }) => id !== this.#senderId && answers.size + skipped.size > 0,
    );
  }

  #ensureSender(memberId: string): void {
    if (memberId !== this.#senderId) throw new NotTheSenderError(memberId);
  }

  #closeIfEveryoneFinished(at: Date): void {
    if (this.missingMemberIds.length > 0) return;
    this.#closedAt = new Date(at);
    this.#closedBy = 'everyone';
    this.#version += 1;
  }

  /** «Jugador N», with the place of the member, or the next number no other member has. */
  #genericNicknameFor(member: MemberState): NicknameVO {
    const others = [...this.#members.values()].filter(({ id }) => id !== member.id);
    let number = [...this.#members.keys()].indexOf(member.id) + 1;
    let generic = new NicknameVO(genericNickname(this.#settings.play.dilemmaLanguage, number));
    while (others.some(({ nickname }) => nickname.sameAs(generic))) {
      number += 1;
      generic = new NicknameVO(genericNickname(this.#settings.play.dilemmaLanguage, number));
    }
    return generic;
  }

  #ensureOpen(at: Date): void {
    if (this.isClosedAt(at)) throw new SentGameClosedError(this.id);
  }

  #ensureClosed(at: Date): void {
    if (!this.isClosedAt(at)) throw new SentGameNotClosedError(this.id);
  }

  #stateOf(memberId: string): MemberState {
    const member = this.#members.get(memberId);
    if (!member) throw new MemberNotFoundError(memberId);
    return member;
  }

  #dilemmaOf(dilemmaId: string): DilemmaVO {
    const dilemma = this.#dilemmas.find((candidate) => candidate.dilemmaId === dilemmaId);
    if (!dilemma) throw new DilemmaNotInGameError(dilemmaId);
    return dilemma;
  }

  #positionOf(dilemmaId: string): number {
    return this.#dilemmas.findIndex((dilemma) => dilemma.dilemmaId === dilemmaId);
  }

  /** The answer of each member who answered the dilemma, in the order of the members. */
  #answersTo(dilemmaId: string): Map<string, AnswerVO> {
    return new Map(
      [...this.#members].flatMap(([memberId, member]) => {
        const answer = member.answers.get(dilemmaId);
        return answer ? [[memberId, answer] as const] : [];
      }),
    );
  }

  /** What each member scored in the dilemma: every member plays every dilemma fully. */
  #pointsIn(dilemma: DilemmaVO): Map<string, number | null> {
    return dilemmaPoints({
      variant: this.variant,
      dilemma,
      predictorIds: [...this.#members.keys()],
      answers: this.#answersTo(dilemma.dilemmaId),
    });
  }

  #distributions(at: Date) {
    return this.#dilemmas.map((_, position) => {
      const { dilemmaId, distribution } = this.revealOf(position, at);
      return { dilemmaId, distribution };
    });
  }
}

/** The avatar the others see of the member: the one their device chose, or the one sent. */
function shownAvatar(member: MemberState): {
  readonly face: string;
  readonly hair: string;
  readonly color: string;
} {
  const { face, hair, color } = member.chosenAvatar ?? member.avatar;
  return { face, hair, color };
}

/** The name of a sent game, without the spaces around it: 1 to 40 characters. */
function gameNameOf(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0 || [...trimmed].length > MAXIMUM_GAME_NAME_LENGTH) {
    throw new InvalidGameNameError(name);
  }
  return trimmed;
}

/** How many each member predicts, or InvalidRoomSettingError: 3 per dilemma only if nominal. */
function predictionsOf(settings: SentGameSettings): SentGamePredictions {
  if (!(SENT_GAME_PREDICTIONS as readonly unknown[]).includes(settings.predictions)) {
    throw new InvalidRoomSettingError('predictions', settings.predictions);
  }
  if (settings.predictions === 'three-per-dilemma' && settings.play.variant !== 'nominal') {
    throw new InvalidRoomSettingError('predictions', settings.predictions);
  }
  return settings.predictions;
}
