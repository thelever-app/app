import type { DomainEvent } from './domain-event.ts';

/** Sent to the host when someone expelled asks to come back, or stops asking. */
export class RequestsToComeBackChangedEvent implements DomainEvent {
  readonly type = 'RequestsToComeBackChanged';
  readonly roomId: string;
  readonly roomVersion: number;

  constructor(roomId: string, roomVersion: number) {
    this.roomId = roomId;
    this.roomVersion = roomVersion;
  }
}
