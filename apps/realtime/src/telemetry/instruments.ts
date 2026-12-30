import { type Counter, type Histogram, metrics, type UpDownCounter } from '@opentelemetry/api';

/** The metrics of the room server: few labels, never an id, so the series stay few (ADR 0005). */
export interface Instruments {
  /** Sockets open on this instance. */
  readonly openSockets: UpDownCounter;
  /** How long a message takes to be handled, by `message.type` and `outcome`. */
  readonly messageDuration: Histogram;
  /** From an event being published to its delivery on each instance, by `event.type`. */
  readonly eventDelay: Histogram;
  /** Errors logged, by their message, which is always a fixed text. */
  readonly errors: Counter;
  /**
   * Identities that open the app for the first time, by `country` (ISO 3166-1 alpha-2, or
   * `unknown`) and `region`: a count, never tied to the identity.
   */
  readonly firstAccesses: Counter;
  /**
   * The facts of the sent games, by `fact` (sent, claimed, finished, closed, shared, let-go, sat-out
   * or played-again), with the `deadline.hours` of one sent and where it comes from (`sent.from`:
   * the end of a game in a room, a dilemma or other), how one closed (`closed.by`) and `what` was
   * shared.
   */
  readonly sentGames: Counter;
  /** The sent games the home lists, each time it asks for them, by their `state`. */
  readonly sentGamesListed: Counter;
  /**
   * The votes of the day given alone, by `ambience` (classic or spicy). The answers in a league are
   * the fact `answered` of `leagues`: one per league, also when the vote was already given.
   */
  readonly dailyVotes: Counter;
  /**
   * The facts of the leagues, by `fact` (founded, joined, left, answered or reminded), with the
   * `daily.dilemmas` of one founded and who took a member out (`left.by`).
   */
  readonly leagues: Counter;
  /**
   * The tokens each request to Claude used, by `model`, `purpose` (filter, translation or
   * facts-translation) and `direction` (input or output), never with who asked.
   */
  readonly claudeTokens: Counter;
  /**
   * The answers to the research question, by `consent` (research or commercial-licence), `outcome`
   * (given, not-given or withdrawn), the `moment` it was answered at and the `language` of the app:
   * a count, never tied to the identity.
   */
  readonly datasetConsents: Counter;
}

/** Up to 2.5 s, finer below half a second. */
const MILLISECONDS = { explicitBucketBoundaries: [5, 10, 25, 50, 100, 200, 300, 500, 1000, 2500] };

let created: Instruments | undefined;

/**
 * Created on first use, after the SDK has its meter provider (it starts before the server loads):
 * a meter taken earlier would measure nothing, forever.
 */
export function instruments(): Instruments {
  if (created) return created;
  const meter = metrics.getMeter('realtime');
  created = {
    openSockets: meter.createUpDownCounter('thelever.ws.connections', {
      description: 'Sockets open on this instance',
    }),
    messageDuration: meter.createHistogram('thelever.ws.message.duration', {
      description: 'How long a message from a player takes to be handled',
      unit: 'ms',
      advice: MILLISECONDS,
    }),
    eventDelay: meter.createHistogram('thelever.game.event.delay', {
      description: 'From an event being published to its delivery on an instance',
      unit: 'ms',
      advice: MILLISECONDS,
    }),
    errors: meter.createCounter('thelever.errors', { description: 'Errors logged' }),
    firstAccesses: meter.createCounter('thelever.first_accesses', {
      description: 'Identities that open the app for the first time',
    }),
    sentGames: meter.createCounter('thelever.sent_games', {
      description: 'Facts of the sent games: sent, a nickname claimed, finished, closed, shared',
    }),
    sentGamesListed: meter.createCounter('thelever.sent_games.listed', {
      description: 'Sent games the home lists, by where the member stands',
    }),
    dailyVotes: meter.createCounter('thelever.daily_votes', {
      description: 'Votes of the day given alone',
    }),
    leagues: meter.createCounter('thelever.leagues', {
      description: 'Facts of the leagues: founded, joined, left, answered, reminded',
    }),
    claudeTokens: meter.createCounter('thelever.claude.tokens', {
      description: 'Tokens of the requests to Claude, by model, purpose and direction',
      unit: '{token}',
    }),
    datasetConsents: meter.createCounter('thelever.dataset_consents', {
      description: 'Answers to the research question: given, not given, withdrawn',
    }),
  };
  return created;
}
