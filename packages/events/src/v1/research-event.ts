import { z } from 'zod';

/** The version of the schema, in every event: a breaking change starts a `v2` next to this one. */
export const SCHEMA_VERSION = '1.0.0';

/** The day an event happened and the part of that day, both in UTC: never the time. */
const when = {
  date: z.iso.date(),
  /** Night from 0:00, morning from 6:00, afternoon from 12:00, evening from 18:00. */
  partOfDay: z.enum(['night', 'morning', 'afternoon', 'evening']).nullable(),
};

/** A random reference: it leads to nothing outside the dataset. */
const reference = z.uuid();

/** The id that stands for a player in the dataset, random and theirs alone. */
const researchId = z.uuid();

/** An option of the dilemma, by its position in the version played, from 0: the same in every language. */
const option = z.int().min(0);

const dilemma = z.strictObject({ id: z.string().min(1), version: z.int().min(1) });

/**
 * The version of the research consent when the player did it, and on entering. The first one is null
 * if they had not given it then, and where it was not kept: a league does not keep it.
 */
const consent = z.strictObject({
  whenPlaying: z.int().min(1).nullable(),
  onEntering: z.int().min(1),
});

const envelope = { schemaVersion: z.literal(SCHEMA_VERSION), ...when };
/** What a player did, with the id that stands for them. */
const ofAPlayer = { ...envelope, researchId, consent };
/** What a player did in a dilemma of a game. */
const inADilemma = { ...ofAPlayer, game: reference, dilemma, position: z.int().min(0) };

const share = z.strictObject({ option, percentage: z.int().min(0).max(100) });

/** A game a group played: its context, without who played it. */
export const GamePlayed = z.strictObject({
  kind: z.literal('game-played'),
  ...envelope,
  game: reference,
  playedIn: z.enum(['room', 'sent-game', 'league']),
  /** The games of one room share it; null where a game stands alone. */
  session: reference.nullable(),
  /** 1 for the first game of the room, 2 for its first rematch, and so on. */
  orderInSession: z.int().min(1),
  variant: z.enum(['nominal', 'anonymous']),
  ambience: z.string().min(1),
  /** Null where each player reads it in their own. */
  language: z.string().min(2).nullable(),
  /** Null where nobody plays against the clock. */
  secondsPerDilemma: z.int().min(1).nullable(),
  players: z.int().min(1),
  /** How many of them were left out as the game entered; who withdraws later leaves without a trace. */
  playersOutside: z.int().min(0),
});

/** A dilemma of a game, once revealed: what the group did with it, without who voted what. */
export const DilemmaPlayed = z.strictObject({
  kind: z.literal('dilemma-played'),
  ...envelope,
  game: reference,
  dilemma,
  position: z.int().min(0),
  /** At random, chosen or written by a player, or the daily dilemma of a league. */
  origin: z.enum(['random', 'specific', 'new', 'daily']),
  /** Written by a player for their group: the dataset has its id, never its text. */
  private: z.boolean(),
  /** Whose name took the gap: by their research id, or null for a member of the group outside. */
  gap: z.strictObject({ researchId: researchId.nullable() }).nullable(),
  revealedBy: z.enum(['everyone', 'time', 'early']).nullable(),
  /** How long the group spent on its reveal, if it was measured. */
  revealMs: z.int().min(0).nullable(),
  votes: z.int().min(0),
});

/** The vote of a player, or why they gave none. */
export const VoteCast = z.strictObject({
  kind: z.literal('vote-cast'),
  ...inADilemma,
  vote: z.discriminatedUnion('given', [
    z.strictObject({ given: z.literal(true), option }),
    z.strictObject({
      given: z.literal(false),
      reason: z.enum(['not-answered', 'reported', 'joined-late']),
    }),
  ]),
  /** The options in the order they saw them, where it is known. */
  optionOrder: z.array(option).nullable(),
  responseMs: z.int().min(0).nullable(),
  /** The language they read it in, where it is known. */
  language: z.string().min(2).nullable(),
});

/**
 * What a player predicted: the vote of another one of the dataset, or how the group would split. It
 * carries no points: scored against the whole group, they would tell the vote of who is outside.
 */
export const PredictionMade = z.strictObject({
  kind: z.literal('prediction-made'),
  ...inADilemma,
  prediction: z.discriminatedUnion('of', [
    z.strictObject({ of: z.literal('vote'), about: researchId, option }),
    z.strictObject({ of: z.literal('distribution'), shares: z.array(share).min(2) }),
  ]),
});

/** A reaction in the reveal: to the dilemma, or to the vote of a player of the dataset. */
export const ReactionMade = z.strictObject({
  kind: z.literal('reaction-made'),
  ...inADilemma,
  emoji: z.string().min(1),
  to: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('dilemma') }),
    z.strictObject({ kind: z.literal('vote'), of: researchId }),
  ]),
});

/** A player liked a dilemma; it does not tell in which game. */
export const DilemmaLiked = z.strictObject({
  kind: z.literal('dilemma-liked'),
  ...ofAPlayer,
  dilemma,
  /** Where they liked it: only in the reveal of a room. */
  givenIn: z.enum(['room']),
});

/** A player voted a dilemma on their own, with no group: to compare it with the votes in one. */
export const DilemmaVotedAlone = z.strictObject({
  kind: z.literal('dilemma-voted-alone'),
  ...ofAPlayer,
  dilemma,
  option,
  /** The language they read it in, where it is known. */
  language: z.string().min(2).nullable(),
  votedFrom: z.enum(['daily', 'link', 'catalog']),
  /** How they predicted the world would split, if they were asked. */
  worldPrediction: z.array(share).min(2).nullable(),
});

/** An event of the research dataset, version 1. Nothing outside these fields is ever kept. */
export const ResearchEvent = z.discriminatedUnion('kind', [
  GamePlayed,
  DilemmaPlayed,
  VoteCast,
  PredictionMade,
  ReactionMade,
  DilemmaLiked,
  DilemmaVotedAlone,
]);

export type GamePlayed = z.infer<typeof GamePlayed>;
export type DilemmaPlayed = z.infer<typeof DilemmaPlayed>;
export type VoteCast = z.infer<typeof VoteCast>;
export type PredictionMade = z.infer<typeof PredictionMade>;
export type ReactionMade = z.infer<typeof ReactionMade>;
export type DilemmaLiked = z.infer<typeof DilemmaLiked>;
export type DilemmaVotedAlone = z.infer<typeof DilemmaVotedAlone>;
export type ResearchEvent = z.infer<typeof ResearchEvent>;
export type PartOfDay = NonNullable<ResearchEvent['partOfDay']>;
