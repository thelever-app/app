import {
  type Clock,
  type GetGameStateOutput,
  type GetGameStateUseCase,
  type GetRoomStateUseCase,
} from '@thelever-app/game';
import type { RoomConnection, Session } from './room-connection.ts';

/** A connection, with the session it is in. */
export interface Recipient {
  readonly connection: RoomConnection;
  readonly session: Session;
}

/** Whether the player is still in the room, once told what they see. */
export type Delivered = 'sent' | 'expelled';

/**
 * Sends a player what they may see now: the game in progress in their room, or the lobby while
 * there is none or they do not play it. A player who is no longer in the room is told they were
 * expelled, and their connection forgets them.
 */
export class StateSender {
  readonly #getRoomState: GetRoomStateUseCase;
  readonly #getGameState: GetGameStateUseCase;
  readonly #clock: Clock;
  /** Whoever sends a round in its decision phase makes sure its time runs out here. */
  readonly #onDecisionPhase: (roomId: string, roundEndsAt: Date) => void;

  constructor(
    getRoomState: GetRoomStateUseCase,
    getGameState: GetGameStateUseCase,
    clock: Clock,
    onDecisionPhase: (roomId: string, roundEndsAt: Date) => void,
  ) {
    this.#getRoomState = getRoomState;
    this.#getGameState = getGameState;
    this.#clock = clock;
    this.#onDecisionPhase = onDecisionPhase;
  }

  async send(connection: RoomConnection, session: Session): Promise<Delivered> {
    const [delivered] = await this.#sendToRoom([{ connection, session }]);
    return delivered!;
  }

  /**
   * Sends each connection what its player may see now, reading each room and its game once for all
   * of them: an event of a room of 50 would otherwise read them 50 times. Whoever is no longer in
   * the room is told so and handed to `whenExpelled`. A room that fails leaves the others to get
   * their state, and fails it afterwards.
   */
  async sendToEach(
    recipients: readonly Recipient[],
    whenExpelled: (recipient: Recipient) => void,
  ): Promise<void> {
    const settled = await Promise.allSettled(
      batchesOf(recipients).map(async (batch) => {
        const inBatch = batch.map((index) => recipients[index]!);
        const delivered = await this.#sendToRoom(inBatch);
        inBatch.forEach((recipient, at) => {
          if (delivered[at] === 'expelled') whenExpelled(recipient);
        });
      }),
    );
    const failed = settled.find((result) => result.status === 'rejected');
    if (failed) throw failed.reason;
  }

  /** To connections of one room, each of a different player. */
  async #sendToRoom(recipients: readonly Recipient[]): Promise<Delivered[]> {
    const { roomId } = recipients[0]!.session;
    const viewers = recipients.map(({ session: { playerId, language } }) => ({
      playerId,
      language,
    }));
    const rooms = await this.#getRoomState.executeForEach({ roomId, viewers });
    const gameId = [...rooms.values()][0]?.currentGameId;
    const games = gameId
      ? await this.#getGameState.executeForEach({
          gameId,
          viewers: viewers.filter(({ playerId }) => rooms.has(playerId)),
        })
      : new Map<string, GetGameStateOutput>();
    const now = this.#clock.now().toISOString();
    let decisionEndsAt: Date | undefined;
    const delivered = recipients.map(({ connection, session }): Delivered => {
      const room = rooms.get(session.playerId);
      if (!room) {
        connection.session = undefined;
        connection.send({ type: 'expelled' });
        return 'expelled';
      }
      // A player of the room joins the game by joining the room again; until then, the lobby.
      const game = games.get(session.playerId);
      if (!game) {
        connection.send({ type: 'room-state', ...room });
        return 'sent';
      }
      if (game.round.phase === 'decision') decisionEndsAt = game.round.endsAt;
      connection.send({
        type: 'game-state',
        ...game,
        round: { ...game.round, endsAt: game.round.endsAt.toISOString() },
        history: game.history && {
          ...game.history,
          playedAt: game.history.playedAt.toISOString(),
        },
        gameForTomorrow: game.gameForTomorrow && {
          ...game.gameForTomorrow,
          sent: game.gameForTomorrow.sent && {
            ...game.gameForTomorrow.sent,
            deadlineAt: game.gameForTomorrow.sent.deadlineAt.toISOString(),
          },
        },
        serverTime: now,
      });
      return 'sent';
    });
    if (decisionEndsAt) this.#onDecisionPhase(roomId, decisionEndsAt);
    return delivered;
  }
}

/**
 * The positions of the recipients, by room, so that each batch has one connection of each player:
 * a second one of the same player, maybe in another language, goes in the next batch of the room.
 */
function batchesOf(recipients: readonly Recipient[]): number[][] {
  const batches = new Map<string, number[]>();
  const seen = new Map<string, number>();
  recipients.forEach(({ session: { roomId, playerId } }, index) => {
    const key = `${roomId}\u0000${playerId}`;
    const turn = seen.get(key) ?? 0;
    seen.set(key, turn + 1);
    const batch = `${roomId}\u0000${turn}`;
    batches.set(batch, [...(batches.get(batch) ?? []), index]);
  });
  return [...batches.values()];
}
