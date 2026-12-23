import type { DomainEvent } from './domain-event.ts';

/** Sent to everyone in the room when a player sends the group the game for tomorrow. */
export class GameForTomorrowSentEvent implements DomainEvent {
  readonly type = 'GameForTomorrowSent';
  readonly roomId: string;
  readonly roomVersion: number;

  constructor(roomId: string, roomVersion: number) {
    this.roomId = roomId;
    this.roomVersion = roomVersion;
  }
}
