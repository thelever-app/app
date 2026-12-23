import type { RecordAnalyticsEvent } from '@thelever-app/analytics/published';
import type { Usage, UsageFact } from '@thelever-app/game';

/**
 * What the analytics keep of the id of the link to a sent game or a league: a digest, which still
 * ties its events together but never opens it, as the id itself would for as long as the events
 * are kept.
 */
export type DigestOfLink = (linkId: string) => string;

/** The facts of use of Game as analytics events of Analytics, one per identity. */
export class AnalyticsUsage implements Usage {
  readonly #record: RecordAnalyticsEvent;
  readonly #digestOfLink: DigestOfLink;

  constructor(record: RecordAnalyticsEvent, digestOfLink: DigestOfLink) {
    this.#record = record;
    this.#digestOfLink = digestOfLink;
  }

  async record(fact: UsageFact): Promise<void> {
    switch (fact.kind) {
      case 'room-created':
      case 'room-joined':
        await this.#record.execute({
          identity: fact.identity,
          fact: { kind: fact.kind, roomId: fact.roomId },
        });
        return;
      case 'game-started':
      case 'game-ended':
        for (const identity of fact.identities) {
          await this.#record.execute({
            identity,
            fact: {
              kind: fact.kind,
              roomId: fact.roomId,
              gameId: fact.gameId,
              players: fact.players,
            },
          });
        }
        return;
      case 'sent-game-sent':
        await this.#record.execute({
          identity: fact.identity,
          fact: {
            kind: fact.kind,
            sentGameId: this.#digestOfLink(fact.sentGameId),
            members: fact.members,
            deadlineHours: fact.deadlineHours,
            fromAnother: fact.fromAnother,
            fromDilemma: fact.fromDilemma,
            fromRoom: fact.fromRoom,
          },
        });
        return;
      case 'sent-game-claimed':
      case 'sent-game-finished':
        await this.#record.execute({
          identity: fact.identity,
          fact: { kind: fact.kind, sentGameId: this.#digestOfLink(fact.sentGameId) },
        });
        return;
      case 'sent-game-closed':
        for (const identity of fact.identities) {
          await this.#record.execute({
            identity,
            fact: {
              kind: fact.kind,
              sentGameId: this.#digestOfLink(fact.sentGameId),
              by: fact.by,
              members: fact.members,
              msToClose: fact.msToClose,
            },
          });
        }
        return;
      case 'league-founded':
        await this.#record.execute({
          identity: fact.identity,
          fact: {
            kind: fact.kind,
            leagueId: this.#digestOfLink(fact.leagueId),
            dailyDilemmas: fact.dailyDilemmas,
          },
        });
        return;
      case 'league-joined':
      case 'league-reminded':
        await this.#record.execute({
          identity: fact.identity,
          fact: { kind: fact.kind, leagueId: this.#digestOfLink(fact.leagueId) },
        });
        return;
      case 'league-left':
        await this.#record.execute({
          identity: fact.identity,
          fact: { kind: fact.kind, leagueId: this.#digestOfLink(fact.leagueId), by: fact.by },
        });
        return;
      case 'league-answered':
        await this.#record.execute({
          identity: fact.identity,
          fact: {
            kind: fact.kind,
            leagueId: this.#digestOfLink(fact.leagueId),
            playing: fact.playing,
          },
        });
        return;
      case 'sent-game-shared':
        await this.#record.execute({
          identity: fact.identity,
          fact: {
            kind: fact.kind,
            sentGameId: this.#digestOfLink(fact.sentGameId),
            what: fact.what,
          },
        });
    }
  }
}
