import { DilemmaAlreadyPlayedError } from '../errors/dilemma-already-played.error.ts';
import { DilemmaNotSuitableError } from '../errors/dilemma-not-suitable.error.ts';
import { DuplicateDilemmaError } from '../errors/duplicate-dilemma.error.ts';
import { GameInProgressError } from '../errors/game-in-progress.error.ts';
import { HostCannotBeExpelledError } from '../errors/host-cannot-be-expelled.error.ts';
import { HostMissingError } from '../errors/host-missing.error.ts';
import { NicknameAndAvatarTakenError } from '../errors/nickname-and-avatar-taken.error.ts';
import { NotEnoughPlayersError } from '../errors/not-enough-players.error.ts';
import { NotChooserError } from '../errors/not-chooser.error.ts';
import { NotHostError } from '../errors/not-host.error.ts';
import { NotExpelledError } from '../errors/not-expelled.error.ts';
import { PlayerExpelledError } from '../errors/player-expelled.error.ts';
import { RequestToComeBackNotFoundError } from '../errors/request-to-come-back-not-found.error.ts';
import { RequestsToComeBackChangedEvent } from '../events/requests-to-come-back-changed.event.ts';
import { PlayerNotInRoomError } from '../errors/player-not-in-room.error.ts';
import { RoomClosedError } from '../errors/room-closed.error.ts';
import { AdultsOnlyRoomError } from '../errors/adults-only-room.error.ts';
import { InvalidRoomSettingError } from '../errors/invalid-room-setting.error.ts';
import { MinorInRoomError } from '../errors/minor-in-room.error.ts';
import { RoomFullError } from '../errors/room-full.error.ts';
import { RandomRoundError } from '../errors/random-round.error.ts';
import { RoundOfAnotherPlayerError } from '../errors/round-of-another-player.error.ts';
import { RoundNotFoundError } from '../errors/round-not-found.error.ts';
import { RoundTakenError } from '../errors/round-taken.error.ts';
import { ConnectionChangedEvent } from '../events/connection-changed.event.ts';
import type { DomainEvent } from '../events/domain-event.ts';
import { GameForTomorrowSentEvent } from '../events/game-for-tomorrow-sent.event.ts';
import { HostChangedEvent } from '../events/host-changed.event.ts';
import { PlayerLeftEvent } from '../events/player-left.event.ts';
import { LobbyChangedEvent, type LobbyChange } from '../events/lobby-changed.event.ts';
import type { IdGenerator } from '../ports/id-generator.port.ts';
import type { Randomness } from '../ports/randomness.port.ts';
import { pickOne } from '../services/random-choice.ts';
import { tellApart } from '../services/tell-apart.ts';
import { AMBIENCES, type Ambience, keptForANewRoom, settingsOf } from '../vos/ambience.vo.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { IdVO } from '../vos/id.vo.ts';
import { genericNickname, NicknameVO } from '../vos/nickname.vo.ts';
import { RoomCodeVO } from '../vos/room-code.vo.ts';
import {
  RoomSettingsVO,
  type RoomSettingsSnapshot,
  type RoomVariant,
} from '../vos/room-settings.vo.ts';
import type { Category } from '../vos/category.vo.ts';
import {
  ANY_CONTENT,
  randomRound,
  type LobbyDilemma,
  type RoundContent,
  type RoundSnapshot,
} from '../vos/round.vo.ts';
import { Player, type PlayerSnapshot } from './player.ts';

/**
 * The fewest players a game starts with. With two in an anonymous room, the distribution of the
 * votes in the reveal would tell each one what the other voted.
 */
export const MINIMUM_PLAYERS: Readonly<Record<RoomVariant, number>> = { nominal: 2, anonymous: 3 };

/**
 * The fewest players a game plays the dilemmas with the gap with: with fewer, the person in the gap
 * would predict one or two players, and in an anonymous room the distribution of the others would
 * give their votes away.
 */
export const MINIMUM_PLAYERS_FOR_THE_GAP: Readonly<Record<RoomVariant, number>> = {
  nominal: 3,
  anonymous: 4,
};
export const MAXIMUM_PLAYERS = 50;

/** How long a room stays open with no player connected (glossary, «Cerrar la sala»). */
export const CLOSES_WITH_NOBODY_CONNECTED_AFTER_MS = 15 * 60 * 1000;

/**
 * How long the game data of a room are kept once it closes. An hour short of a day, because the
 * job that deletes them passes every hour: so none lasts more than a day.
 */
export const ROOM_KEPT_AFTER_CLOSING_MS = 23 * 60 * 60 * 1000;

export type { LobbyDilemma } from '../vos/round.vo.ts';

/**
 * The dilemma a player put in the lobby in a specific or a new round. Who put it stays in the room
 * until the reveal.
 */
export interface ChosenDilemma extends LobbyDilemma {
  readonly roundId: number;
  /**
   * Null once the player who chose it was expelled: the dilemma stays in its round, so that nobody
   * learns who chose it by seeing the round empty again.
   */
  readonly playerId: string | null;
}

/** A round as a player sets it; one without an id is a new one. */
export type RoundChange =
  | {
      readonly id?: number;
      readonly origin: 'random';
      readonly categories: readonly Category[] | null;
      /** Any content unless given. */
      readonly content?: RoundContent;
    }
  | { readonly id?: number; readonly origin: 'specific' }
  | { readonly id?: number; readonly origin: 'new' };

/**
 * What the host may change, one by one: everything but the rounds, which any player changes, and
 * the language, which nobody changes. An ambience sets its configuration up, with its rounds.
 */
export interface RoomSettingsChanges extends Partial<
  Omit<RoomSettingsSnapshot, 'rounds' | 'dilemmaLanguage'>
> {
  readonly ambience?: Ambience;
}

export interface RoomSnapshot {
  readonly id: string;
  readonly code: string;
  readonly hostId: string;
  readonly settings: RoomSettingsSnapshot;
  readonly players: readonly PlayerSnapshot[];
  readonly version: number;
  /** Every open connection of each connected player. */
  readonly connections: readonly { readonly playerId: string; readonly connectionId: string }[];
  /** Who was expelled from the game the lobby is getting ready, and their requests to come back. */
  readonly expelled: readonly ExpelledSnapshot[];
  /** The dilemmas the players put in the specific and the new rounds. */
  readonly chosenDilemmas: readonly ChosenDilemma[];
  readonly currentGameId: string | null;
  /** The host who lost the role while disconnected, and gets it back on connecting again. */
  readonly absentHostId: string | null;
  /** Who left the game in progress on purpose. */
  readonly leftPlayerIds: readonly string[];
  /**
   * The dilemmas of every game the room played before the one in progress or getting ready, and
   * those of its game for tomorrow.
   */
  readonly playedDilemmaIds: readonly string[];
  /** Who has played a game of the room before the one in progress or getting ready. */
  readonly pastPlayers: readonly PastPlayerSnapshot[];
  /** The sent game a player sent the group to go on tomorrow, if any. */
  readonly gameForTomorrowId: string | null;
  /** When the latest of its connections closed; until any closes, when it was created. */
  readonly lastConnectedAt: Date;
  /** When every player had left; the room closes too after a while with nobody connected. */
  readonly closedAt: Date | null;
}

/** Who played a game of the room, as they were in it, whether they are still there or not. */
export interface PastPlayerSnapshot {
  readonly identity: string;
  /** Every player they were in the room: another each time they left and came back in. */
  readonly playerIds: readonly string[];
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  readonly underEighteen: boolean;
  /** Whether they were expelled since they played, so nobody sends them the game for tomorrow. */
  readonly expelled: boolean;
}

/** A member of the game for tomorrow: a player of the room, with a nickname nobody else has. */
export interface MemberForTomorrow {
  readonly identity: string;
  readonly nickname: string;
  readonly avatar: AvatarVO;
}

interface PastPlayer {
  readonly playerIds: ReadonlySet<string>;
  nickname: string;
  readonly avatar: AvatarVO;
  readonly underEighteen: boolean;
  expelled: boolean;
}

/** How long a request to come back lasts without its player asking about it. */
export const REQUEST_TO_COME_BACK_LASTS_MS = 15_000;

/** A player expelled from the game the lobby gets ready: who they were, and what they asked. */
export interface ExpelledSnapshot {
  readonly identity: string;
  /** The player they were, which names their request to come back. */
  readonly playerId: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
  /** The host did not let them back in: they may not ask again in this game. */
  readonly refused: boolean;
  /** While they wait to be let back in: when they asked, and when they last asked about it. */
  readonly request: { readonly requestedAt: Date; readonly seenAt: Date } | null;
}

/** Someone expelled waiting for the host to let them back in, as the host sees them. */
export interface RequestToComeBack {
  readonly playerId: string;
  readonly nickname: string;
  readonly avatar: AvatarVO;
}

/** Where a request to come back is for whoever asked: waiting, let in, refused or not there. */
export type RequestToComeBackStatus = 'waiting' | 'let-in' | 'refused' | 'none';

interface Expelled {
  readonly playerId: string;
  nickname: string;
  readonly avatar: AvatarVO;
  refused: boolean;
  request: { readonly requestedAt: Date; seenAt: Date } | null;
}

export interface CreateRoomProps {
  /** The ambience the room starts with, which sets up its configuration. */
  readonly ambience: string;
  readonly hostNickname: string;
  readonly hostIdentity: string;
  readonly hostAvatar: AvatarVO;
  /** The language of the device of the host, which the dilemmas use until the host changes it. */
  readonly dilemmaLanguage: string;
  /** Unique among the rooms, closed ones too until they are deleted, which the room cannot know. */
  readonly code: string;
  /** Which also counts as the last moment someone was connected: the host has not connected yet. */
  readonly createdAt: Date;
  /** A dilemma of the general catalog the host puts in the first round, specific, if the room suits it. */
  readonly firstRoundDilemma?: LobbyDilemma;
  /** The dilemmas the device of the host says they played. */
  readonly hostPlayedDilemmaIds?: readonly string[];
  /** Whether the host is under 18, by the age they declared. */
  readonly hostUnderEighteen: boolean;
}

export class Room {
  readonly #id: IdVO;
  readonly #code: RoomCodeVO;
  #hostId: string;
  #absentHostId: string | null = null;
  #settings: RoomSettingsVO;
  /** In the order they joined, which decides who takes over as host. */
  readonly #players: Player[];
  /** Goes up with every change the players of the room see, apart from the version of the game. */
  #version = 0;
  /** The ids of the open connections of each player; a player without any is disconnected. */
  readonly #connections = new Map<string, Set<string>>();
  /** By identity, in the order they were expelled. */
  readonly #expelled = new Map<string, Expelled>();
  #chosenDilemmas: ChosenDilemma[] = [];
  #currentGameId: IdVO | null = null;
  readonly #leftPlayerIds = new Set<string>();
  readonly #playedDilemmaIds = new Set<string>();
  /** By identity, in the order they were first in a game that ended or stopped. */
  readonly #pastPlayers = new Map<string, PastPlayer>();
  #gameForTomorrowId: IdVO | null = null;
  #lastConnectedAt: Date;
  #closedAt: Date | null = null;
  #events: DomainEvent[] = [];

  private constructor(
    snapshot: {
      readonly id: string;
      readonly code: string;
      readonly settings: RoomSettingsSnapshot;
      readonly lastConnectedAt: Date;
    },
    host: Player,
    players: readonly Player[],
  ) {
    this.#id = new IdVO(snapshot.id);
    this.#code = new RoomCodeVO(snapshot.code);
    this.#settings = new RoomSettingsVO(snapshot.settings);
    this.#hostId = host.id;
    this.#players = [...players];
    this.#lastConnectedAt = new Date(snapshot.lastConnectedAt);
  }

  /**
   * The room is born with its host, who is its first player, and the configuration of its ambience
   * in the language of the host, and with that dilemma in its first round if it is given one that
   * suits it. A host under 18 creates no room of an ambience for adults.
   */
  static create(props: CreateRoomProps, idGenerator: IdGenerator): Room {
    const ambience = ambienceCalled(props.ambience);
    const id = idGenerator.generate();
    const settings = settingsOf(ambience, keptForANewRoom(props.dilemmaLanguage)).toSnapshot();
    if (props.hostUnderEighteen && settings.adultsOnly) throw new MinorInRoomError(id);
    const host = Player.create(
      {
        nickname: props.hostNickname,
        identity: props.hostIdentity,
        avatar: props.hostAvatar,
        playedDilemmaIds: props.hostPlayedDilemmaIds ?? [],
        underEighteen: props.hostUnderEighteen,
      },
      idGenerator,
    );
    const { code, createdAt } = props;
    const lastConnectedAt = createdAt;
    const room = new Room({ id, code, settings, lastConnectedAt }, host, [host]);
    if (props.firstRoundDilemma) {
      const dilemma = lobbyDilemmaOf(props.firstRoundDilemma);
      if (!room.#suits(dilemma)) throw new DilemmaNotSuitableError(dilemma.dilemmaId);
      const [first, ...rest] = room.#settings.rounds;
      room.#settings = room.#settings.with({
        rounds: [{ id: first!.id, origin: 'specific' }, ...rest],
      });
      room.#chosenDilemmas = [{ ...dilemma, roundId: first!.id, playerId: host.id }];
    }
    return room;
  }

  get id(): string {
    return this.#id.value;
  }

  get code(): string {
    return this.#code.value;
  }

  get host(): Player {
    return this.#player(this.#hostId);
  }

  get settings(): RoomSettingsVO {
    return this.#settings;
  }

  get players(): readonly Player[] {
    return [...this.#players];
  }

  get version(): number {
    return this.#version;
  }

  get chosenDilemmas(): readonly ChosenDilemma[] {
    return this.#chosenDilemmas.map((chosen) => ({ ...chosen }));
  }

  /** The ids of the dilemmas the players put in its rounds. */
  get roundDilemmaIds(): readonly string[] {
    return this.#chosenDilemmas.map(({ dilemmaId }) => dilemmaId);
  }

  get currentGameId(): string | null {
    return this.#currentGameId?.value ?? null;
  }

  /**
   * The dilemmas of the games the room played before, and of its game for tomorrow, which no other
   * game of the room repeats.
   */
  get playedDilemmaIds(): readonly string[] {
    return [...this.#playedDilemmaIds];
  }

  /**
   * Whether the room still lets anyone in at that moment. It closes when every player has left, or
   * after a while with no player connected; while anyone is connected, it stays open even if
   * nobody does anything. Once closed, it never opens again: it lets nobody join or connect.
   */
  isOpenAt(now: Date): boolean {
    const closesAt = this.closesAt;
    return closesAt === null || (this.#closedAt === null && now < closesAt);
  }

  /**
   * When it closed, or closes if nobody connects before then; null while anyone is connected, as
   * nothing closes it meanwhile.
   */
  get closesAt(): Date | null {
    if (this.#closedAt) return new Date(this.#closedAt);
    if (this.#connections.size > 0) return null;
    return new Date(this.#lastConnectedAt.getTime() + CLOSES_WITH_NOBODY_CONNECTED_AFTER_MS);
  }

  /** Whether its game data have been kept as long as they are once it closes. */
  isDueForDeletionAt(now: Date): boolean {
    const closesAt = this.closesAt;
    return closesAt !== null && now.getTime() >= closesAt.getTime() + ROOM_KEPT_AFTER_CLOSING_MS;
  }

  /**
   * Who is behind a player of any game of the room, whether they are still in it or not; null once
   * nobody is, and for a player it no longer keeps.
   */
  whoWas(playerId: string): { readonly identity: string; readonly underEighteen: boolean } | null {
    const player = this.#players.find(({ id }) => id === playerId);
    if (player) {
      const { identity, underEighteen, forgotten } = player;
      return forgotten ? null : { identity, underEighteen };
    }
    for (const [identity, { playerIds, underEighteen }] of this.#pastPlayers) {
      if (playerIds.has(playerId)) return { identity, underEighteen };
    }
    return null;
  }

  /** Without a game in progress, the room is in the lobby. */
  get isInLobby(): boolean {
    return this.#currentGameId === null;
  }

  /**
   * A new player joins with the avatar they chose and the dilemmas their device says they played.
   * Whoever is already in the room gets their player back, with what their device says now, so
   * joining twice changes nothing else. Nobody joins a closed room, not even who was in it, and
   * nobody under 18 joins a room for adults.
   */
  join(
    {
      nickname,
      identity,
      avatar,
      playedDilemmaIds = [],
      underEighteen,
    }: {
      readonly nickname: string;
      readonly identity: string;
      readonly avatar: AvatarVO;
      readonly playedDilemmaIds?: readonly string[];
      readonly underEighteen: boolean;
    },
    idGenerator: IdGenerator,
    at: Date,
  ): Player {
    this.#ensureOpenAt(at);
    const existing = this.playerWith(identity);
    if (existing) {
      existing.havePlayed(playedDilemmaIds);
      // Who left the game on purpose comes back as a player, never as the host.
      if (this.#leftPlayerIds.delete(existing.id)) {
        this.#version += 1;
        this.#events.push(new PlayerLeftEvent(this.id, existing.id, false, this.#version));
      }
      return existing;
    }
    if (this.#expelled.has(identity)) throw new PlayerExpelledError(this.id);
    if (this.#players.length >= MAXIMUM_PLAYERS) throw new RoomFullError(this.id);
    if (underEighteen && this.#settings.adultsOnly) throw new AdultsOnlyRoomError(this.id);

    this.#ensureNobodyLooksTheSame(new NicknameVO(nickname), avatar);

    const player = Player.create(
      { nickname, identity, avatar, playedDilemmaIds, underEighteen },
      idGenerator,
    );
    this.#players.push(player);
    this.#changeLobby('player-joined');
    return player;
  }

  hasPlayer(playerId: string): boolean {
    return this.#players.some((player) => player.id === playerId);
  }

  /** The player of the room behind that identity, if any. */
  playerWith(identity: string): Player | undefined {
    return this.#players.find((player) => player.identity === identity);
  }

  /** At random, an avatar nobody in the room has, for whoever is about to join. */
  suggestAvatar(randomness: Randomness): AvatarVO {
    const free = AvatarVO.all().filter((avatar) => !this.#isWorn(avatar));
    return pickOne(free, randomness);
  }

  /**
   * In the lobby, the player changes their nickname and their avatar at once: to any, as when they
   * joined, but nobody may have both the nickname and the avatar of another player.
   */
  changeProfile(playerId: string, nickname: NicknameVO, avatar: AvatarVO): void {
    if (!this.isInLobby) throw new GameInProgressError(this.id);
    const player = this.#player(playerId);
    if (player.nickname === nickname.value && player.avatar.equals(avatar)) return;
    this.#ensureNobodyLooksTheSame(nickname, avatar, playerId);

    player.rename(nickname);
    player.wear(avatar);
    this.#changeLobby('profile-changed');
  }

  /**
   * The team withdrew the nickname of the player behind that identity: if they go by it here, they
   * take the generic nickname of the room, with their number in it, at any moment of the room.
   * Who was expelled by it would come back with it: they take the next generic one. Whether they
   * did.
   */
  withdrawNickname(identity: string, nickname: string): boolean {
    const past = this.#withdrawFromPastPlayers(identity, nickname);
    return this.#withdrawFromTheRoom(identity, nickname) || past;
  }

  /** Who played and left would go by it in the game for tomorrow. */
  #withdrawFromPastPlayers(identity: string, nickname: string): boolean {
    const past = this.#pastPlayers.get(identity);
    if (!past || !new NicknameVO(past.nickname).sameAs(new NicknameVO(nickname))) return false;
    // Numbered after who is in the room, each of those gone with a number of their own.
    const gone = [...this.#pastPlayers.keys()].filter(
      (id) => id === identity || !this.playerWith(id),
    );
    const number = this.#players.length + gone.indexOf(identity) + 1;
    past.nickname = genericNickname(this.#settings.dilemmaLanguage, number);
    this.#version += 1;
    return true;
  }

  #withdrawFromTheRoom(identity: string, nickname: string): boolean {
    const expelled = this.#expelled.get(identity);
    if (expelled && new NicknameVO(expelled.nickname).sameAs(new NicknameVO(nickname))) {
      expelled.nickname = genericNickname(this.#settings.dilemmaLanguage, this.#players.length + 1);
      if (expelled.request) this.#changeRequestsToComeBack();
      else this.#version += 1;
      return true;
    }
    const index = this.#players.findIndex((player) => player.identity === identity);
    const player = this.#players[index];
    if (!player || !new NicknameVO(player.nickname).sameAs(new NicknameVO(nickname))) return false;
    this.#renameGeneric(index);
    this.#changeLobby('nickname-withdrawn');
    return true;
  }

  /**
   * A device signs in to an account: its player, or that it was expelled, is of the account. Where
   * the account already is, nothing changes and it answers false: the account wins, and the device
   * leaves as whoever deletes their data.
   */
  relink(from: string, into: string): boolean {
    if (this.playerWith(into) || this.#expelled.has(into)) return false;
    const player = this.playerWith(from);
    const past = this.#pastPlayers.get(from);
    if (past) {
      this.#pastPlayers.delete(from);
      const already = this.#pastPlayers.get(into);
      this.#pastPlayers.set(into, {
        ...(already ?? past),
        playerIds: new Set([...(already?.playerIds ?? []), ...past.playerIds]),
      });
    }
    if (player) {
      player.relink(into);
    } else if (this.#expelled.has(from)) {
      const expelled = [...this.#expelled];
      this.#expelled.clear();
      for (const [identity, entry] of expelled) {
        this.#expelled.set(identity === from ? into : identity, entry);
      }
    } else if (!past) {
      return false;
    }
    this.#version += 1;
    return true;
  }

  /**
   * Whoever is behind the player of that identity withdrew the game consent or deleted their data,
   * once they left the room: in it they stay, for the others, under the generic nickname of the
   * room and tied to nobody, and the room forgets it expelled them and that they played before.
   */
  forget(identity: string): void {
    const wasPast = this.#pastPlayers.delete(identity);
    const wasExpelled = this.#expelled.delete(identity);
    const index = this.#players.findIndex((player) => player.identity === identity);
    const player = this.#players[index];
    if (!player) {
      if (wasExpelled || wasPast) this.#version += 1;
      return;
    }
    this.#renameGeneric(index);
    player.forget();
    this.#version += 1;
  }

  /** «Jugador N», with their number in the room, or the next one free if someone looks the same. */
  #renameGeneric(index: number): void {
    const player = this.#players[index] as Player;
    let number = index + 1;
    let generic = new NicknameVO(genericNickname(this.#settings.dilemmaLanguage, number));
    // Someone who wrote «Jugador 3» with the same avatar keeps it: the next number is free.
    while (this.#looksLikeAnother(generic, player.avatar, player.id)) {
      number += 1;
      generic = new NicknameVO(genericNickname(this.#settings.dilemmaLanguage, number));
    }
    player.rename(generic);
  }

  /**
   * Only the host, and only in the lobby. Making the room nominal turns compromising dilemmas off,
   * and they stay off; what the room no longer allows goes back to any in the content of each
   * random round, and a dilemma it no longer suits leaves its round random from every category.
   * An ambience sets its configuration up: its rounds, but for those with a dilemma that suits it,
   * which stay where they are.
   */
  changeSettings(playerId: string, changes: RoomSettingsChanges): void {
    this.#ensureHostInLobby(playerId);
    const { ambience, ...rest } = changes;
    const preset =
      ambience &&
      settingsOf(ambience, {
        dilemmaLanguage: this.#settings.dilemmaLanguage,
        timePerDilemmaSeconds: this.#settings.timePerDilemmaSeconds,
        newDilemmas: this.#settings.newDilemmas,
      });
    const variant = rest.variant ?? preset?.variant ?? this.#settings.variant;
    const adultsOnly = rest.adultsOnly ?? preset?.adultsOnly ?? this.#settings.adultsOnly;
    const compromisingDilemmas =
      variant === 'anonymous' &&
      (rest.compromisingDilemmas ??
        preset?.compromisingDilemmas ??
        this.#settings.compromisingDilemmas);
    if (adultsOnly && !this.#settings.adultsOnly) this.#ensureNobodyUnderEighteen();
    const allowed = this.#settings.with({
      ...rest,
      variant,
      adultsOnly,
      compromisingDilemmas,
      rounds: this.#settings.rounds.map((round) =>
        round.origin === 'random'
          ? { ...round, content: allowedContent(round.content, adultsOnly, compromisingDilemmas) }
          : round,
      ),
    });
    const kept = this.#chosenDilemmas.filter((chosen) => this.#suits(chosen, allowed));
    const keptRoundIds = kept.map(({ roundId }) => roundId);
    const current = allowed.rounds;
    const rounds = preset
      ? withRoundsOf(preset.rounds, current, keptRoundIds)
      : current.map((round) =>
          round.origin !== 'random' &&
          this.#chosenDilemmas.some(({ roundId }) => roundId === round.id) &&
          !keptRoundIds.includes(round.id)
            ? randomRound(round.id)
            : round,
        );

    this.#settings = allowed.with({ rounds });
    this.#chosenDilemmas = kept;
    this.#changeLobby('settings-changed');
  }

  /**
   * Any player, in the lobby, sets the rounds whole, in order; a new one takes the next id. The
   * content of a random round is what the room allows. Nobody but the host removes a round with the
   * dilemma another player put, or changes where its dilemma comes from; the dilemma of a round
   * that is removed or changes where its dilemma comes from leaves with it.
   */
  changeRounds(playerId: string, changes: readonly RoundChange[]): void {
    this.#player(playerId);
    if (!this.isInLobby) throw new GameInProgressError(this.id);
    const current = this.#settings.rounds;
    let nextId = Math.max(0, ...current.map(({ id }) => id), ...changes.map(({ id }) => id ?? 0));
    const rounds = changes.map((change): RoundSnapshot => {
      const id = change.id ?? (nextId += 1);
      if (change.origin !== 'random') return { id, origin: change.origin };
      return {
        id,
        origin: 'random',
        categories: change.categories,
        content: allowedContent(
          change.content ?? ANY_CONTENT,
          this.#settings.adultsOnly,
          this.#settings.compromisingDilemmas,
        ),
      };
    });
    const kept = this.#chosenDilemmas.filter((chosen) => {
      const before = current.find(({ id }) => id === chosen.roundId);
      const after = rounds.find(({ id }) => id === chosen.roundId);
      if (after && after.origin === before?.origin) return true;
      if (chosen.playerId !== playerId && playerId !== this.#hostId) {
        throw new RoundOfAnotherPlayerError(playerId, chosen.roundId);
      }
      return false;
    });

    this.#settings = this.#settings.with({ rounds });
    this.#chosenDilemmas = kept;
    this.#changeLobby('settings-changed');
  }

  /** Whether someone in the room said they are under 18, which keeps out everything for adults. */
  get hasPlayerUnderEighteen(): boolean {
    return this.#players.some((player) => player.underEighteen);
  }

  /**
   * Any player, the host too, puts the dilemma of a specific or a new round without one: one that
   * suits the room and is not in another round. The first to put it gets the round.
   */
  chooseRoundDilemma(playerId: string, roundId: number, dilemma: LobbyDilemma): void {
    this.#player(playerId);
    if (!this.isInLobby) throw new GameInProgressError(this.id);
    const round = this.#settings.rounds.find(({ id }) => id === roundId);
    if (!round) throw new RoundNotFoundError(roundId);
    if (round.origin === 'random') throw new RandomRoundError(roundId);
    if (this.#chosenDilemmas.some((chosen) => chosen.roundId === roundId)) {
      throw new RoundTakenError(roundId);
    }
    if (this.roundDilemmaIds.includes(dilemma.dilemmaId)) {
      throw new DuplicateDilemmaError(dilemma.dilemmaId);
    }
    if (this.#playedDilemmaIds.has(dilemma.dilemmaId)) {
      throw new DilemmaAlreadyPlayedError(dilemma.dilemmaId);
    }
    if (!this.#suits(dilemma)) throw new DilemmaNotSuitableError(dilemma.dilemmaId);

    this.#chosenDilemmas.push({ ...lobbyDilemmaOf(dilemma), roundId, playerId });
    this.#changeLobby('dilemmas-changed');
  }

  /**
   * Just before the game starts, the dilemmas the players put as the catalog has them now, which
   * may have changed since: each keeps its round with what it is now, and one the catalog no longer
   * gives, or that no longer suits the room, leaves its round, which then plays a random dilemma.
   * The game starts at once and nobody sees the lobby in between, so the lobby does not change.
   */
  refreshChosenDilemmas(current: readonly LobbyDilemma[]): void {
    if (!this.isInLobby) throw new GameInProgressError(this.id);
    this.#chosenDilemmas = this.#chosenDilemmas.flatMap((chosen) => {
      const now = current.find(({ dilemmaId }) => dilemmaId === chosen.dilemmaId);
      if (!now || !this.#suits(now)) return [];
      return [{ ...lobbyDilemmaOf(now), roundId: chosen.roundId, playerId: chosen.playerId }];
    });
  }

  /**
   * The player who put the dilemma of a round takes it out, or the host empties the round; the
   * round stays, without a dilemma.
   */
  clearRoundDilemma(playerId: string, roundId: number): void {
    this.#player(playerId);
    if (!this.isInLobby) throw new GameInProgressError(this.id);
    const chosen = this.#chosenDilemmas.find((dilemma) => dilemma.roundId === roundId);
    if (!chosen) return;
    if (chosen.playerId !== playerId && playerId !== this.#hostId) {
      throw new NotChooserError(playerId, roundId);
    }

    this.#chosenDilemmas = this.#chosenDilemmas.filter((dilemma) => dilemma !== chosen);
    this.#changeLobby('dilemmas-changed');
  }

  /**
   * The dilemma of a round is no longer there for new games, as when its creator deleted it: the
   * round stays, without a dilemma. Whether it was in a round.
   */
  dropDilemma(dilemmaId: string): boolean {
    if (!this.isInLobby) return false;
    const before = this.#chosenDilemmas.length;
    this.#chosenDilemmas = this.#chosenDilemmas.filter((chosen) => chosen.dilemmaId !== dilemmaId);
    if (this.#chosenDilemmas.length === before) return false;
    this.#changeLobby('dilemmas-changed');
    return true;
  }

  /** The host takes a player out of the lobby; they cannot come back to that game. */
  expel(hostId: string, playerId: string): void {
    this.#ensureHostInLobby(hostId);
    if (playerId === this.#hostId) throw new HostCannotBeExpelledError();
    const player = this.#player(playerId);

    this.#players.splice(this.#players.indexOf(player), 1);
    this.#connections.delete(playerId);
    const past = this.#pastPlayers.get(player.identity);
    if (past) past.expelled = true;
    this.#chosenDilemmas = this.#chosenDilemmas.map((chosen) =>
      chosen.playerId === playerId ? { ...chosen, playerId: null } : chosen,
    );
    this.#expelled.set(player.identity, {
      playerId: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      refused: false,
      request: null,
    });
    this.#changeLobby('player-expelled');
  }

  /** Whether the player behind that identity was expelled from the game the lobby gets ready. */
  isExpelled(identity: string): boolean {
    return this.#expelled.has(identity);
  }

  /** Who is waiting for the host to let them back in, in the order they asked. */
  get requestsToComeBack(): readonly RequestToComeBack[] {
    return [...this.#expelled.values()]
      .filter(({ request }) => request !== null)
      .sort(
        (one, other) =>
          (one.request as { requestedAt: Date }).requestedAt.getTime() -
          (other.request as { requestedAt: Date }).requestedAt.getTime(),
      )
      .map(({ playerId, nickname, avatar }) => ({ playerId, nickname, avatar }));
  }

  /**
   * Someone expelled asks the host to let them back in, as the player they were. Asking again while
   * they wait changes nothing; who the host did not let in may not ask again in this game.
   */
  requestToComeBack(identity: string, at: Date): void {
    const expelled = this.#expelled.get(identity);
    if (!expelled) throw new NotExpelledError(this.id);
    if (expelled.refused) throw new PlayerExpelledError(this.id);
    if (expelled.request) {
      expelled.request.seenAt = new Date(at);
      return;
    }
    expelled.request = { requestedAt: new Date(at), seenAt: new Date(at) };
    this.#changeRequestsToComeBack();
  }

  /** Where the request to come back of that identity is, which counts as it still waiting. */
  requestToComeBackOf(identity: string, at: Date): RequestToComeBackStatus {
    if (this.playerWith(identity)) return 'let-in';
    const expelled = this.#expelled.get(identity);
    if (expelled?.refused) return 'refused';
    if (!expelled?.request) return 'none';
    expelled.request.seenAt = new Date(at);
    return 'waiting';
  }

  /** The identity behind the request to come back of who was that player, if they ask. */
  identityAskingAs(playerId: string): string | undefined {
    return [...this.#expelled].find(
      ([, expelled]) => expelled.playerId === playerId && expelled.request !== null,
    )?.[0];
  }

  /** Whoever was waiting to come back stops asking. */
  cancelRequestToComeBack(identity: string): void {
    const expelled = this.#expelled.get(identity);
    if (!expelled?.request) return;
    expelled.request = null;
    this.#changeRequestsToComeBack();
  }

  /**
   * The host lets back in the player expelled as that player, or does not. Let in, they come back
   * as a new player with the nickname and avatar they had, or another avatar if someone with their
   * nickname took it meanwhile. Not let in, they may not ask again in this game. A request nobody
   * asked about for a while is dropped without letting anyone in. The player let in, if any.
   */
  answerRequestToComeBack(
    hostId: string,
    playerId: string,
    letIn: boolean,
    { underEighteen }: { readonly underEighteen: boolean },
    idGenerator: IdGenerator,
    randomness: Randomness,
    at: Date,
  ): Player | null {
    this.#player(hostId);
    if (hostId !== this.#hostId) throw new NotHostError(hostId);
    const [identity, expelled] =
      [...this.#expelled].find(
        ([, candidate]) => candidate.playerId === playerId && candidate.request,
      ) ?? [];
    if (!identity || !expelled?.request) throw new RequestToComeBackNotFoundError(playerId);

    const stale = at.getTime() - expelled.request.seenAt.getTime() > REQUEST_TO_COME_BACK_LASTS_MS;
    expelled.request = null;
    if (stale || !letIn) {
      if (!stale) expelled.refused = true;
      this.#changeRequestsToComeBack();
      return null;
    }
    const nickname = new NicknameVO(expelled.nickname);
    const avatar = this.#looksLikeAnother(nickname, expelled.avatar)
      ? pickOne(
          AvatarVO.all().filter((free) => !this.#looksLikeAnother(nickname, free)),
          randomness,
        )
      : expelled.avatar;
    this.#expelled.delete(identity);
    this.#changeRequestsToComeBack();
    try {
      return this.join(
        { nickname: expelled.nickname, identity, avatar, underEighteen },
        idGenerator,
        at,
      );
    } catch (error) {
      this.#expelled.set(identity, expelled);
      throw error;
    }
  }

  #changeRequestsToComeBack(): void {
    this.#version += 1;
    this.#events.push(new RequestsToComeBackChangedEvent(this.id, this.#version));
  }

  /** The fewest players a game of this room starts with, by its variant. */
  get minimumPlayers(): number {
    return MINIMUM_PLAYERS[this.#settings.variant];
  }

  /** The fewest players a game of this room plays the dilemmas with the gap with, by its variant. */
  get minimumPlayersForTheGap(): number {
    return MINIMUM_PLAYERS_FOR_THE_GAP[this.#settings.variant];
  }

  /** Whether a game started now would play the dilemmas with the gap. */
  get playsTheGap(): boolean {
    return this.#players.length >= this.minimumPlayersForTheGap;
  }

  /** How many players of the room have each dilemma among those they played, by its id. */
  get playedBy(): ReadonlyMap<string, number> {
    const counts = new Map<string, number>();
    for (const player of this.#players) {
      for (const dilemmaId of player.playedDilemmaIds) {
        counts.set(dilemmaId, (counts.get(dilemmaId) ?? 0) + 1);
      }
    }
    return counts;
  }

  /**
   * Whether the player may start a game now, as `startGame` checks it: the host, in the lobby,
   * with the players its variant needs. So nothing is put together for a game that cannot start.
   */
  ensureCanStartGame(playerId: string): void {
    this.#ensureHostInLobby(playerId);
    const minimum = this.minimumPlayers;
    if (this.#players.length < minimum) throw new NotEnoughPlayersError(minimum);
  }

  /**
   * The host starts the game the lobby got ready, with the players its variant needs. The dilemmas
   * the players put in its rounds go to this game only: the next one has the same rounds, without
   * them.
   */
  startGame(playerId: string, gameId: string): void {
    this.ensureCanStartGame(playerId);

    this.#currentGameId = new IdVO(gameId);
    this.#chosenDilemmas = [];
    this.#changeLobby('game-started');
  }

  /**
   * Once the game has ended, any player takes who is still in the room to the lobby of a new game,
   * with the same settings and the same host, who may change them there. Who left does not go on
   * to it, who was expelled from the lobby before may join it, and no game of the room plays the
   * dilemmas of the games it played again. A host still away hands the role over to the connected
   * player who has been in the room longest, and gets it back on connecting again; a host who left,
   * with nobody of the game to take the role on, gives it for good to who has been in the room
   * longest of those who stay. Once in the lobby it does nothing, so two who start it at once start
   * one. Whether the game has ended, who played it and which dilemmas is up to the caller, which
   * knows it. Whether it started it.
   */
  startRematch(
    playerId: string,
    game: { readonly dilemmaIds: readonly string[]; readonly playerIds: readonly string[] },
  ): boolean {
    this.#player(playerId);
    if (this.isInLobby) return false;

    for (const dilemmaId of game.dilemmaIds) this.#playedDilemmaIds.add(dilemmaId);
    for (const player of this.#players) {
      // Who joined once the game had ended has not played: gone from the lobby, nothing is kept.
      if (player.forgotten || !game.playerIds.includes(player.id)) continue;
      const { identity, nickname, avatar, underEighteen } = player;
      const before = this.#pastPlayers.get(identity)?.playerIds ?? [];
      this.#pastPlayers.set(identity, {
        playerIds: new Set([...before, player.id]),
        nickname,
        avatar,
        underEighteen,
        expelled: false,
      });
    }
    if (this.#leftPlayerIds.has(this.#hostId)) {
      const staying = this.#players.find(({ id }) => !this.#leftPlayerIds.has(id));
      if (staying) this.#changeHost(staying.id);
    }
    for (const playerId of this.#leftPlayerIds) {
      this.#players.splice(
        this.#players.findIndex(({ id }) => id === playerId),
        1,
      );
    }
    this.#leftPlayerIds.clear();
    this.#expelled.clear();
    this.#currentGameId = null;
    this.#changeLobby('rematch-started');
    if (!this.isConnected(this.#hostId)) {
      const absentHostId = this.#hostId;
      if (this.#handOverHost()) this.#absentHostId ??= absentHostId;
    }
    return true;
  }

  /**
   * Who the game for tomorrow is for if that player sends it (glossary, «Seguir mañana»), them
   * first: everyone in the room and everyone who has played in it, also who left, as they are or
   * were there. Not who was expelled nor who deleted their data; nor, once the room is for adults,
   * who left under 18. Two with the same nickname are told apart by a number.
   */
  groupForTomorrow(playerId: string): readonly MemberForTomorrow[] {
    const sender = this.#player(playerId);
    const here = this.#players.filter((player) => player !== sender && !player.forgotten);
    const identities = new Set(this.#players.map(({ identity }) => identity));
    const gone = [...this.#pastPlayers].filter(
      ([identity, { expelled }]) => !identities.has(identity) && !expelled,
    );
    const group = [
      ...[sender, ...here].map(({ identity, nickname, avatar, underEighteen }) => ({
        identity,
        nickname,
        avatar,
        underEighteen,
      })),
      ...gone.map(([identity, player]) => ({ identity, ...player })),
    ]
      .filter(({ underEighteen }) => !(underEighteen && this.#settings.adultsOnly))
      .slice(0, MAXIMUM_PLAYERS);
    const nicknames = tellApart(group.map(({ nickname }) => nickname));
    return group.map(({ identity, avatar }, index) => ({
      identity,
      nickname: nicknames[index] as string,
      avatar,
    }));
  }

  /** The sent game a player sent the group to go on tomorrow; null until one does. */
  get gameForTomorrowId(): string | null {
    return this.#gameForTomorrowId?.value ?? null;
  }

  /**
   * A player still in the room sent the group the game for tomorrow, whose dilemmas no game of the
   * room plays. That the game of the room has ended is up to the caller, which knows it.
   */
  sendGameForTomorrow(playerId: string, sentGameId: string, dilemmaIds: readonly string[]): void {
    if (this.hasLeft(playerId)) throw new PlayerNotInRoomError(playerId);
    this.#gameForTomorrowId = new IdVO(sentGameId);
    for (const dilemmaId of dilemmaIds) this.#playedDilemmaIds.add(dilemmaId);
    this.#version += 1;
    this.#events.push(new GameForTomorrowSentEvent(this.id, this.#version));
  }

  /**
   * The player opens a connection, on top of any others they have open, such as another tab. A
   * host who lost the role while disconnected gets it back. A closed room takes nobody back.
   */
  connect(playerId: string, connectionId: string, at: Date): void {
    this.#ensureOpenAt(at);
    const connection = new IdVO(connectionId);
    const wasConnected = this.isConnected(playerId);

    const open = this.#connections.get(playerId) ?? new Set();
    open.add(connection.value);
    this.#connections.set(playerId, open);
    if (!wasConnected) this.#changeConnection(playerId, true);
    if (playerId === this.#absentHostId && !this.#leftPlayerIds.has(playerId)) {
      this.#absentHostId = null;
      this.#changeHost(playerId);
    }
  }

  /**
   * The player leaves the game in progress on purpose: their connections close and, if they were
   * the host, the role passes on for good to a player of the game, also one who is not connected.
   * They keep their place in the room and can join again, unless they were the last to leave: then
   * the room closes.
   */
  leave(playerId: string, gamePlayerIds: readonly string[], at: Date): void {
    const player = this.#player(playerId);
    if (this.isInLobby) {
      this.#leaveLobby(player, at);
      return;
    }
    if (this.#leftPlayerIds.has(playerId)) return;

    this.#leftPlayerIds.add(playerId);
    if (this.#connections.delete(playerId)) {
      this.#connectionClosed(at);
      this.#changeConnection(playerId, false);
    }
    if (this.#leftPlayerIds.size === this.#players.length) this.#close(at);
    this.#version += 1;
    this.#events.push(new PlayerLeftEvent(this.id, playerId, true, this.#version));
    if (playerId === this.#hostId) this.#passHostOnFor(playerId, gamePlayerIds);
    if (playerId === this.#absentHostId) this.#absentHostId = null;
  }

  /**
   * From the lobby, who leaves is out of the room, with nothing kept of them but that they played
   * in it before, if they did, and may join again;
   * the dilemma they chose stays without a chooser. If they were the host, the role passes to who
   * has been in the room longest; the last one to leave closes the room.
   */
  #leaveLobby(player: Player, at: Date): void {
    if (this.#connections.delete(player.id)) this.#connectionClosed(at);
    const successor = this.#players.find(({ id }) => id !== player.id);
    if (!successor) {
      this.#close(at);
      this.#playerLeft(player.id);
      return;
    }
    this.#players.splice(this.#players.indexOf(player), 1);
    this.#chosenDilemmas = this.#chosenDilemmas.map((chosen) =>
      chosen.playerId === player.id ? { ...chosen, playerId: null } : chosen,
    );
    if (player.id === this.#hostId) this.#changeHost(successor.id);
    if (player.id === this.#absentHostId) this.#absentHostId = null;
    this.#playerLeft(player.id);
  }

  /**
   * The last one left. A room that had already closed, with nobody connected, closed then: leaving
   * it later, as deleting their data makes a player do, does not keep its game data any longer.
   */
  #close(at: Date): void {
    const closesAt = this.closesAt;
    this.#closedAt = closesAt !== null && closesAt < at ? closesAt : new Date(at);
  }

  /** Who left on purpose: their connections close, and the others see the room without them. */
  #playerLeft(playerId: string): void {
    this.#version += 1;
    this.#events.push(new PlayerLeftEvent(this.id, playerId, true, this.#version));
  }

  hasLeft(playerId: string): boolean {
    this.#player(playerId);
    return this.#leftPlayerIds.has(playerId);
  }

  /**
   * A connection closes. The player stays connected while another of theirs is open, so a close
   * that comes after they connected again changes nothing.
   */
  disconnect(playerId: string, connectionId: string, at: Date): void {
    const open = this.#connections.get(playerId);
    if (!open?.delete(connectionId)) return;
    this.#connectionClosed(at);
    if (open.size > 0) return;

    this.#connections.delete(playerId);
    this.#changeConnection(playerId, false);
  }

  /** Who has a connection open, in the order they joined. */
  get connectedPlayerIds(): readonly string[] {
    return this.#players.filter(({ id }) => this.#connections.has(id)).map(({ id }) => id);
  }

  isConnected(playerId: string): boolean {
    this.#player(playerId);
    return this.#connections.has(playerId);
  }

  /** Returns the events recorded since the last call and forgets them. */
  pullEvents(): DomainEvent[] {
    const events = this.#events;
    this.#events = [];
    return events;
  }

  toSnapshot(): RoomSnapshot {
    return {
      id: this.id,
      code: this.code,
      hostId: this.#hostId,
      settings: this.#settings.toSnapshot(),
      players: this.#players.map((player) => player.toSnapshot()),
      version: this.#version,
      connections: [...this.#connections].flatMap(([playerId, open]) =>
        [...open].map((connectionId) => ({ playerId, connectionId })),
      ),
      expelled: [...this.#expelled].map(([identity, expelled]) => ({
        identity,
        playerId: expelled.playerId,
        nickname: expelled.nickname,
        avatar: {
          face: expelled.avatar.face,
          hair: expelled.avatar.hair,
          color: expelled.avatar.color,
        },
        refused: expelled.refused,
        request: expelled.request && {
          requestedAt: new Date(expelled.request.requestedAt),
          seenAt: new Date(expelled.request.seenAt),
        },
      })),
      chosenDilemmas: this.chosenDilemmas,
      currentGameId: this.currentGameId,
      absentHostId: this.#absentHostId,
      leftPlayerIds: [...this.#leftPlayerIds],
      playedDilemmaIds: this.playedDilemmaIds,
      pastPlayers: [...this.#pastPlayers].map(
        ([identity, { playerIds, nickname, avatar, underEighteen, expelled }]) => ({
          identity,
          playerIds: [...playerIds],
          nickname,
          avatar: { face: avatar.face, hair: avatar.hair, color: avatar.color },
          underEighteen,
          expelled,
        }),
      ),
      gameForTomorrowId: this.gameForTomorrowId,
      lastConnectedAt: new Date(this.#lastConnectedAt),
      closedAt: this.#closedAt && new Date(this.#closedAt),
    };
  }

  static restore(snapshot: RoomSnapshot): Room {
    const players = snapshot.players.map((player) => Player.restore(player));
    const host = players.find((player) => player.id === snapshot.hostId);
    if (!host) throw new HostMissingError();

    const room = new Room(snapshot, host, players);
    room.#version = snapshot.version;
    for (const { playerId, connectionId } of snapshot.connections) {
      const open = room.#connections.get(playerId) ?? new Set();
      open.add(new IdVO(connectionId).value);
      room.#connections.set(playerId, open);
    }
    for (const { identity, avatar, request, ...expelled } of snapshot.expelled) {
      room.#expelled.set(identity, {
        ...expelled,
        avatar: new AvatarVO(avatar.face, avatar.hair, avatar.color),
        request: request && {
          requestedAt: new Date(request.requestedAt),
          seenAt: new Date(request.seenAt),
        },
      });
    }
    room.#chosenDilemmas = snapshot.chosenDilemmas.map((chosen) => ({ ...chosen }));
    room.#currentGameId = snapshot.currentGameId === null ? null : new IdVO(snapshot.currentGameId);
    room.#absentHostId = snapshot.absentHostId;
    for (const playerId of snapshot.leftPlayerIds) room.#leftPlayerIds.add(playerId);
    for (const dilemmaId of snapshot.playedDilemmaIds) room.#playedDilemmaIds.add(dilemmaId);
    for (const { identity, playerIds, avatar, ...past } of snapshot.pastPlayers) {
      room.#pastPlayers.set(identity, {
        ...past,
        playerIds: new Set(playerIds),
        avatar: new AvatarVO(avatar.face, avatar.hair, avatar.color),
      });
    }
    room.#gameForTomorrowId =
      snapshot.gameForTomorrowId === null ? null : new IdVO(snapshot.gameForTomorrowId);
    room.#closedAt = snapshot.closedAt && new Date(snapshot.closedAt);
    return room;
  }

  #player(playerId: string): Player {
    const player = this.#players.find((candidate) => candidate.id === playerId);
    if (!player) throw new PlayerNotInRoomError(playerId);
    return player;
  }

  #ensureHostInLobby(playerId: string): void {
    this.#player(playerId);
    if (playerId !== this.#hostId) throw new NotHostError(playerId);
    if (!this.isInLobby) throw new GameInProgressError(this.id);
  }

  #isWorn(avatar: AvatarVO): boolean {
    return this.#players.some((player) => player.avatar.equals(avatar));
  }

  /** Two players never share both the nickname and the avatar, so they can always be told apart. */
  #ensureNobodyLooksTheSame(nickname: NicknameVO, avatar: AvatarVO, playerId?: string): void {
    if (this.#looksLikeAnother(nickname, avatar, playerId)) {
      throw new NicknameAndAvatarTakenError(nickname.value, avatar.face, avatar.hair, avatar.color);
    }
  }

  #looksLikeAnother(nickname: NicknameVO, avatar: AvatarVO, playerId?: string): boolean {
    return this.#players.some(
      (other) =>
        other.id !== playerId &&
        other.avatar.equals(avatar) &&
        new NicknameVO(other.nickname).sameAs(nickname),
    );
  }

  /** For the age of the room, and not compromising unless the room includes those. */
  #suits(
    dilemma: Pick<LobbyDilemma, 'minimumAge' | 'compromising'>,
    settings: RoomSettingsVO = this.#settings,
  ): boolean {
    return (
      dilemma.minimumAge <= settings.maximumMinimumAge &&
      (!dilemma.compromising || settings.compromisingDilemmas)
    );
  }

  #ensureNobodyUnderEighteen(): void {
    if (this.hasPlayerUnderEighteen) throw new MinorInRoomError(this.id);
  }

  #changeLobby(change: LobbyChange): void {
    this.#version += 1;
    this.#events.push(new LobbyChangedEvent(this.id, change, this.#version));
  }

  /** To the connected player who has been in the room longest; whether anyone took it. */
  #handOverHost(): boolean {
    const successor = this.#players.find(
      ({ id }) => id !== this.#hostId && this.#connections.has(id),
    );
    if (!successor) return false;
    this.#changeHost(successor.id);
    return true;
  }

  /**
   * For good, to the player of the game who has been in the room longest and has not left,
   * connected or not.
   */
  #passHostOnFor(playerId: string, gamePlayerIds: readonly string[]): void {
    const successor = this.#players.find(
      ({ id }) => id !== playerId && gamePlayerIds.includes(id) && !this.#leftPlayerIds.has(id),
    );
    if (successor) this.#changeHost(successor.id);
  }

  #changeHost(hostId: string): void {
    this.#hostId = hostId;
    this.#version += 1;
    this.#events.push(new HostChangedEvent(this.id, hostId, this.#version));
  }

  /**
   * A connection closed at that moment. The room counts from the latest one that closed, never back:
   * the connections of an instance that died are closed later, as closed when it was last seen.
   */
  #connectionClosed(at: Date): void {
    if (at > this.#lastConnectedAt) this.#lastConnectedAt = new Date(at);
  }

  #ensureOpenAt(at: Date): void {
    if (!this.isOpenAt(at)) throw new RoomClosedError(this.id);
  }

  #changeConnection(playerId: string, connected: boolean): void {
    this.#version += 1;
    this.#events.push(new ConnectionChangedEvent(this.id, playerId, connected, this.#version));
  }
}

/** What the room keeps of a dilemma of the lobby, and nothing else it may have been given. */
function lobbyDilemmaOf(dilemma: LobbyDilemma): LobbyDilemma {
  const { dilemmaId, type, scale, minimumAge, hasGap, compromising } = dilemma;
  return { dilemmaId, type, scale, minimumAge, hasGap, compromising, private: dilemma.private };
}

/** The content of a random round, with what the room no longer allows back to any. */
function allowedContent(
  { age, compromising }: RoundContent,
  adultsOnly: boolean,
  compromisingDilemmas: boolean,
): RoundContent {
  return {
    age: adultsOnly ? age : 'any',
    compromising: compromisingDilemmas ? compromising : 'any',
  };
}

/**
 * The rounds of an ambience, with the rounds of the room whose dilemma stays where they were: in
 * their place, or after the last if the ambience has fewer.
 */
function withRoundsOf(
  ambience: readonly RoundSnapshot[],
  current: readonly RoundSnapshot[],
  keptRoundIds: readonly number[],
): RoundSnapshot[] {
  const rounds = [...ambience];
  // Above every id of both, so a round of the ambience never takes the id of another.
  let nextId = Math.max(0, ...current.map(({ id }) => id), ...ambience.map(({ id }) => id));
  current.forEach((round, index) => {
    if (!keptRoundIds.includes(round.id)) return;
    if (index < rounds.length) rounds[index] = round;
    else rounds.push(round);
  });
  // The rounds of the ambience take ids no kept round has.
  const keptIds = new Set(keptRoundIds);
  return rounds.map((round) =>
    keptIds.has(round.id) && !current.some((kept) => kept === round)
      ? { ...round, id: (nextId += 1) }
      : round,
  );
}

function ambienceCalled(ambience: string): Ambience {
  if (!(AMBIENCES as readonly string[]).includes(ambience)) {
    throw new InvalidRoomSettingError('ambience', ambience);
  }
  return ambience as Ambience;
}
