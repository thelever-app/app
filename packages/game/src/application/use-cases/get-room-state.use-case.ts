import type { Room } from '../../domain/entities/room.ts';
import { PlayerNotInRoomError } from '../../domain/errors/player-not-in-room.error.ts';
import { drawKey } from '../../domain/services/compose-game.ts';
import {
  type Ambience,
  type AmbienceOrCustom,
  ambienceOf,
  configurationOf,
} from '../../domain/vos/ambience.vo.ts';
import { ANY_CONTENT, type RoundContent } from '../../domain/vos/round.vo.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { RoomSettingsSnapshot } from '../../domain/vos/room-settings.vo.ts';
import type { LobbyDilemma } from '../../domain/vos/round.vo.ts';
import type { DilemmaCatalog, DilemmaSearch } from '../ports/dilemma-catalog.port.ts';
import type { RoomRepository } from '../ports/room-repository.port.ts';
import { findRoom } from './find-room.ts';

export interface GetRoomStateInput {
  readonly roomId: string;
  /** The player who asks, who must be in the room. */
  readonly playerId: string;
  /** The language of the player, whom each dilemma is shown in it if it has a translation into it. */
  readonly language: string;
}

export interface GetRoomStateForEachInput {
  readonly roomId: string;
  /** The players who ask, each in their language; whoever is not in the room is left out. */
  readonly viewers: readonly { readonly playerId: string; readonly language: string }[];
}

/** A dilemma of a round, with its text in the language of the player, if it has a translation. */
export interface LobbyRoundDilemma {
  readonly dilemmaId: string;
  readonly text: string;
  /** Whether it is about someone in the group, which needs more players than the game. */
  readonly hasGap: boolean;
}

/**
 * A round as a player of the room sees it: never who put the dilemma of a specific or a new round,
 * and its text only to whoever put it.
 */
export type LobbyRound =
  | {
      readonly roundId: number;
      readonly origin: 'random';
      readonly categories: readonly Category[] | null;
      readonly content: RoundContent;
      /**
       * In the lobby of a rematch, whether its categories have nothing left the room has not
       * played: if the game starts like that, the round plays from every category.
       */
      readonly withoutNewDilemmas: boolean;
    }
  | {
      readonly roundId: number;
      readonly origin: 'specific' | 'new';
      /** Who put its dilemma: the player who asks, another player, or nobody yet. */
      readonly putBy: 'you' | 'another' | null;
      /** Its dilemma, only for the player who put it. */
      readonly dilemma: LobbyRoundDilemma | null;
      /** Whether its dilemma is about someone in the group, which everyone is warned needs more players. */
      readonly hasGap: boolean;
    };

/**
 * What an ambience would set in the room, which choosing it in the settings fills in: its variant,
 * adults only, compromising dilemmas and its random rounds from every category, in order.
 */
export interface AmbienceSettings {
  readonly variant: RoomSettingsSnapshot['variant'];
  readonly adultsOnly: boolean;
  readonly compromisingDilemmas: boolean;
  readonly rounds: readonly {
    readonly origin: 'random';
    readonly categories: null;
    readonly content: RoundContent;
  }[];
}

export interface GetRoomStateOutput {
  readonly roomId: string;
  /** The version of the room this state was computed from. */
  readonly roomVersion: number;
  readonly code: string;
  readonly playerId: string;
  readonly hostId: string;
  /** Without the language, which is the room's own and nobody sees. */
  readonly settings: Omit<RoomSettingsSnapshot, 'rounds' | 'dilemmaLanguage'>;
  /** The ambience whose configuration the room has, or custom. */
  readonly ambience: AmbienceOrCustom;
  /**
   * For the host, whether someone in the room said they are under 18, which keeps out everything
   * for adults; false for the others, who need not know, so nobody can tell who it is.
   */
  readonly hasPlayerUnderEighteen: boolean;
  /**
   * For the host, what each ambience would set in the room, so the settings fill it in when they
   * choose it and the room only takes it when they save; null for the others.
   */
  readonly ambiences: Readonly<Record<Ambience, AmbienceSettings>> | null;
  /** The rounds of the game in the order it plays them. */
  readonly rounds: readonly LobbyRound[];
  /** The fewest players a game of the room starts with, by its variant: the screen counts what is missing. */
  readonly minimumPlayers: number;
  /** The fewest players a game of the room plays the dilemmas with the gap with, by its variant. */
  readonly minimumPlayersForTheGap: number;
  readonly players: readonly {
    readonly playerId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
    readonly connected: boolean;
  }[];
  readonly currentGameId: string | null;
  /** Only for the host: who was expelled and asks to come back, in the order they asked. */
  readonly requestsToComeBack: readonly RequestToComeBackView[];
}

/** Someone expelled who asks to come back, as the host sees them: only the host does. */
export interface RequestToComeBackView {
  readonly playerId: string;
  readonly nickname: string;
  readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
}

/** The requests to come back the host sees, in the order they came; nobody else sees any. */
export function requestsToComeBackFor(room: Room, playerId: string): RequestToComeBackView[] {
  if (room.host.id !== playerId) return [];
  return room.requestsToComeBack.map((request) => ({
    playerId: request.playerId,
    nickname: request.nickname,
    avatar: { face: request.avatar.face, hair: request.avatar.hair, color: request.avatar.color },
  }));
}

/** What a player of the room may know about it: who is in it, its settings and its rounds. */
export class GetRoomStateUseCase {
  readonly #roomRepository: RoomRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;

  constructor(roomRepository: RoomRepository, dilemmaCatalog: DilemmaCatalog) {
    this.#roomRepository = roomRepository;
    this.#dilemmaCatalog = dilemmaCatalog;
  }

  async execute({ roomId, playerId, language }: GetRoomStateInput): Promise<GetRoomStateOutput> {
    const views = await this.executeForEach({ roomId, viewers: [{ playerId, language }] });
    const view = views.get(playerId);
    if (!view) throw new PlayerNotInRoomError(playerId);
    return view;
  }

  /**
   * What each of those players may know about the room, by player, from one reading of it: what
   * one change of the room sends everyone in it.
   */
  async executeForEach({
    roomId,
    viewers,
  }: GetRoomStateForEachInput): Promise<ReadonlyMap<string, GetRoomStateOutput>> {
    const room = await findRoom(this.#roomRepository, roomId);
    const inRoom = viewers.filter(({ playerId }) => room.hasPlayer(playerId));
    if (inRoom.length === 0) return new Map();

    const languages = [...new Set(inRoom.map(({ language }) => language))];
    const textsByLanguage = new Map(
      await Promise.all(
        languages.map(async (language) => [language, await this.#textsOf(room, language)] as const),
      ),
    );
    const left = await this.#dilemmasLeft(room);
    return new Map(
      inRoom.map(({ playerId, language }) => [
        playerId,
        viewOf(room, playerId, textsByLanguage.get(language)!, left),
      ]),
    );
  }

  /**
   * In the lobby of a rematch, how many dilemmas the catalog has left for the categories of its
   * random rounds that the room has not played nor plays in another round, by their key, up to
   * as many as the rounds of those categories need.
   */
  async #dilemmasLeft(room: Room): Promise<Map<string, number>> {
    if (!room.isInLobby || room.playedDilemmaIds.length === 0) return new Map();
    const { settings } = room;
    const categorySets = new Map<
      string,
      { categories: readonly Category[] | null; rounds: number }
    >();
    for (const round of settings.rounds) {
      if (round.origin !== 'random') continue;
      const key = drawKey(round.categories, ANY_CONTENT);
      const rounds = (categorySets.get(key)?.rounds ?? 0) + 1;
      categorySets.set(key, { categories: round.categories, rounds });
    }
    const statuses = settings.newDilemmas
      ? (['in-catalog', 'in-exploration'] as const)
      : (['in-catalog'] as const);
    const counted = await Promise.all(
      [...categorySets].map(async ([key, { categories, rounds }]): Promise<[string, number]> => {
        const found = await Promise.all(
          statuses.map((status) =>
            this.#dilemmaCatalog.findCandidates({
              ...(categories && { categories }),
              maximumMinimumAge: settings.maximumMinimumAge,
              status,
              language: settings.dilemmaLanguage,
              includeCompromising: settings.compromisingDilemmas,
              count: rounds,
              includeGap: room.playsTheGap,
              excludedIds: [...room.playedDilemmaIds, ...room.roundDilemmaIds],
              content: ANY_CONTENT,
              playedBy: [],
            }),
          ),
        );
        return [key, new Set(found.flat().map(({ dilemmaId }) => dilemmaId)).size];
      }),
    );
    return new Map(counted);
  }

  /**
   * The text of each dilemma of the rounds that can still be played in the language of the room,
   * in the language of the player if the version it plays has a translation into it: a private
   * one is found among those of the player who put it.
   */
  async #textsOf(room: Room, language: string): Promise<Map<string, string>> {
    const chosen = room.chosenDilemmas;
    if (chosen.length === 0) return new Map();
    const identityOf = (playerId: string | null) =>
      room.players.find(({ id }) => id === playerId)?.identity;
    // Whatever the room keeps, for adults and compromising ones too, which it already checked.
    const common = {
      maximumMinimumAge: 18 as const,
      language: room.settings.dilemmaLanguage,
      includeCompromising: true,
    };
    const searches: DilemmaSearch[] = [];
    const publicIds = chosen
      .filter((dilemma) => !dilemma.private)
      .map(({ dilemmaId }) => dilemmaId);
    if (publicIds.length > 0) {
      // One still in exploration too: its creator may put it, and so may a game sent with it.
      for (const status of ['in-catalog', 'in-exploration'] as const) {
        searches.push({ ...common, dilemmaIds: publicIds, status });
      }
    }
    const privateIds = new Map<string, string[]>();
    for (const dilemma of chosen) {
      const creator = dilemma.private ? identityOf(dilemma.playerId) : undefined;
      if (creator !== undefined) {
        privateIds.set(creator, [...(privateIds.get(creator) ?? []), dilemma.dilemmaId]);
      }
    }
    for (const [creator, dilemmaIds] of privateIds) {
      searches.push({ ...common, dilemmaIds, status: 'own', creator });
    }
    const found = (
      await Promise.all(
        searches.map(async (criteria) => {
          // One page with all of them: no more than were asked for.
          const page = await this.#dilemmaCatalog.search(criteria, {
            size: criteria.dilemmaIds!.length,
          });
          return page.dilemmas;
        }),
      )
    ).flat();
    if (found.length === 0) return new Map();
    const versions = await this.#dilemmaCatalog.findOptionIds(
      found.map(({ dilemmaId }) => dilemmaId),
    );
    const contents = await this.#dilemmaCatalog.findContents(versions, language);
    return new Map(contents.map(({ dilemmaId, text }) => [dilemmaId, text]));
  }
}

/**
 * What a player of the room sees of it, with the texts of the dilemmas of its rounds in their
 * language and what the catalog has left for its random rounds.
 */
function viewOf(
  room: Room,
  playerId: string,
  texts: ReadonlyMap<string, string>,
  left: ReadonlyMap<string, number>,
): GetRoomStateOutput {
  const withText = ({ dilemmaId, hasGap }: LobbyDilemma): LobbyRoundDilemma => ({
    dilemmaId,
    text: texts.get(dilemmaId) ?? '',
    hasGap,
  });
  const { rounds, variant, adultsOnly, compromisingDilemmas, timePerDilemmaSeconds, newDilemmas } =
    room.settings.toSnapshot();
  const settings = {
    variant,
    adultsOnly,
    compromisingDilemmas,
    timePerDilemmaSeconds,
    newDilemmas,
  };
  // The rounds of the same categories take what is left in turn: the ones beyond it have none.
  const taken = new Map<string, number>();
  const withoutNewDilemmas = (categories: readonly Category[] | null): boolean => {
    const key = drawKey(categories, ANY_CONTENT);
    const available = left.get(key);
    if (available === undefined) return false;
    const before = taken.get(key) ?? 0;
    taken.set(key, before + 1);
    return before >= available;
  };

  return {
    roomId: room.id,
    roomVersion: room.version,
    code: room.code,
    playerId,
    hostId: room.host.id,
    settings,
    ambience: ambienceOf(room.settings),
    hasPlayerUnderEighteen: playerId === room.host.id && room.hasPlayerUnderEighteen,
    ambiences: playerId === room.host.id ? ambienceSettings() : null,
    rounds: rounds.map((round): LobbyRound => {
      if (round.origin === 'random') {
        return {
          roundId: round.id,
          origin: 'random',
          categories: round.categories,
          content: round.content,
          withoutNewDilemmas: withoutNewDilemmas(round.categories),
        };
      }
      const chosen = room.chosenDilemmas.find(({ roundId }) => roundId === round.id);
      const yours = chosen !== undefined && chosen.playerId === playerId;
      return {
        roundId: round.id,
        origin: round.origin,
        putBy: chosen === undefined ? null : yours ? 'you' : 'another',
        dilemma: yours ? withText(chosen) : null,
        hasGap: chosen?.hasGap ?? false,
      };
    }),
    minimumPlayers: room.minimumPlayers,
    minimumPlayersForTheGap: room.minimumPlayersForTheGap,
    players: room.players.map((player) => ({
      playerId: player.id,
      nickname: player.nickname,
      avatar: { face: player.avatar.face, hair: player.avatar.hair, color: player.avatar.color },
      connected: room.isConnected(player.id),
    })),
    currentGameId: room.currentGameId,
    requestsToComeBack: requestsToComeBackFor(room, playerId),
  };
}

function ambienceSettings(): Record<Ambience, AmbienceSettings> {
  const of = (ambience: Ambience): AmbienceSettings => {
    const { contents, ...configuration } = configurationOf(ambience);
    return {
      ...configuration,
      rounds: contents.map((content) => ({ origin: 'random', categories: null, content })),
    };
  };
  return {
    classic: of('classic'),
    'classic-no-filter': of('classic-no-filter'),
    spicy: of('spicy'),
    'spicy-no-filter': of('spicy-no-filter'),
  };
}
