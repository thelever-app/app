import {
  type DilemmaPlayed,
  type GamePlayed,
  type ResearchEvent,
  SCHEMA_VERSION,
  type VoteCast,
} from '@thelever-app/events';
import type { Contributor, LeftOutReason } from '../contributor.ts';
import type { GroupAnswer, GroupDilemma, GroupGame, GroupPlayer } from '../group-game.ts';

/** What the gate did with some events: let them in, by which consent, or left them out, and why. */
export type GateDecision =
  | { readonly outcome: 'entered'; readonly consentVersion: number; readonly events: number }
  | { readonly outcome: 'left-out'; readonly reason: LeftOutReason; readonly events: number };

export interface GatePass {
  readonly events: readonly ResearchEvent[];
  /** What it decided of what the players did, without who nor what. */
  readonly decisions: readonly GateDecision[];
}

/** Which game of the dataset it is. */
export interface GameReference {
  readonly game: string;
  /** The games of one room share it; null for a game that stands alone. */
  readonly session: string | null;
  readonly orderInSession: number;
}

type Admission =
  | { readonly admitted: true; readonly researchId: string; readonly version: number }
  | { readonly admitted: false; readonly reason: LeftOutReason };

/**
 * The only way into the dataset (glossary, «Puerta del consentimiento»). Of a game it lets in what
 * did each player who was an adult when playing it and whose research consent stands now, under
 * their research id. Of the others nothing gets in: neither what they did, nor what was predicted
 * or reacted about them, and one whose name took a gap is only a member of the group. A game
 * without anyone to let in leaves nothing.
 */
export function passThroughTheGate(
  game: GroupGame,
  contributors: ReadonlyMap<string, Contributor>,
  reference: GameReference,
): GatePass {
  const admissions = new Map(
    game.players.map((player) => [
      player.playerId,
      admissionOf(player, player.identity === null ? undefined : contributors.get(player.identity)),
    ]),
  );
  const events: ResearchEvent[] = [];
  const decisions = new Map<string, GateDecision>();
  const decide = (decision: GateDecision) => {
    if (decision.events === 0) return;
    const { events: count, ...kind } = decision;
    const key = JSON.stringify(kind);
    decisions.set(key, { ...decision, events: count + (decisions.get(key)?.events ?? 0) });
  };

  for (const { playerId } of game.players) {
    const admission = admissions.get(playerId)!;
    const made = whatTheyDid(game, playerId, reference, admissions);
    if (!admission.admitted) {
      decide({ outcome: 'left-out', reason: admission.reason, events: made.all });
      continue;
    }
    events.push(...made.events);
    decide({
      outcome: 'entered',
      consentVersion: admission.version,
      events: made.events.length,
    });
    decide({
      outcome: 'left-out',
      reason: 'about-outside',
      events: made.all - made.events.length,
    });
  }

  const outside = [...admissions.values()].filter(({ admitted }) => !admitted).length;
  if (outside === game.players.length) return { events: [], decisions: [...decisions.values()] };
  return {
    events: [
      gamePlayed(game, reference, outside),
      ...game.dilemmas.map((dilemma) => dilemmaPlayed(game, dilemma, reference, admissions)),
      ...events,
    ],
    decisions: [...decisions.values()],
  };
}

function admissionOf(player: GroupPlayer, contributor: Contributor | undefined): Admission {
  if (!contributor) return { admitted: false, reason: 'nobody-behind' };
  if (player.underEighteen || !contributor.adultWhenPlaying) {
    return { admitted: false, reason: 'under-eighteen' };
  }
  if (!contributor.researchConsent) return { admitted: false, reason: 'no-consent' };
  return { admitted: true, ...contributor.researchConsent };
}

function envelopeOf({ playedOn }: GroupGame) {
  return { schemaVersion: SCHEMA_VERSION, ...playedOn } as const;
}

function gamePlayed(game: GroupGame, reference: GameReference, outside: number): GamePlayed {
  return {
    kind: 'game-played',
    ...envelopeOf(game),
    ...reference,
    playedIn: game.playedIn,
    variant: game.variant,
    ambience: game.ambience,
    language: game.language,
    secondsPerDilemma: game.secondsPerDilemma,
    players: game.players.length,
    playersOutside: outside,
  };
}

function dilemmaPlayed(
  game: GroupGame,
  dilemma: GroupDilemma,
  { game: reference }: GameReference,
  admissions: ReadonlyMap<string, Admission>,
): DilemmaPlayed {
  const { personInTheGap } = dilemma;
  return {
    kind: 'dilemma-played',
    ...envelopeOf(game),
    game: reference,
    dilemma: { id: dilemma.id, version: dilemma.version },
    position: dilemma.position,
    origin: dilemma.origin,
    private: dilemma.private,
    gap:
      personInTheGap === null
        ? null
        : { researchId: researchIdOf(admissions.get(personInTheGap)) ?? null },
    revealedBy: dilemma.revealedBy,
    revealMs: dilemma.revealMs,
    votes: dilemma.answers.filter(({ vote }) => vote?.given === true).length,
  };
}

function researchIdOf(admission: Admission | undefined): string | undefined {
  return admission?.admitted ? admission.researchId : undefined;
}

/** What a player did in the game: the events of it to keep, and how many there were in all. */
function whatTheyDid(
  game: GroupGame,
  playerId: string,
  reference: GameReference,
  admissions: ReadonlyMap<string, Admission>,
): { readonly events: readonly ResearchEvent[]; readonly all: number } {
  const admission = admissions.get(playerId)!;
  const events: ResearchEvent[] = [];
  let all = 0;
  const add = (event: EventOf | undefined) => {
    all += 1;
    if (event && admission.admitted) events.push(event(admission.researchId, admission.version));
  };

  for (const dilemma of game.dilemmas) {
    const played = { id: dilemma.id, version: dilemma.version };
    const inIt = (
      researchId: string,
      onEntering: number,
      whenPlaying: number | null,
    ): InADilemma => ({
      ...envelopeOf(game),
      researchId,
      consent: { whenPlaying, onEntering },
      game: reference.game,
      dilemma: played,
      position: dilemma.position,
    });
    const answer = dilemma.answers.find((candidate) => candidate.playerId === playerId);
    if (answer) {
      for (const event of eventsOfAnswer(answer, admissions, inIt)) add(event);
    }
    for (const reaction of dilemma.reactions) {
      if (reaction.playerId !== playerId) continue;
      const { about, emoji, consentWhenPlaying } = reaction;
      const of = about === null ? undefined : researchIdOf(admissions.get(about));
      if (about !== null && of === undefined) {
        add(undefined);
        continue;
      }
      add((researchId, version) => ({
        kind: 'reaction-made',
        ...inIt(researchId, version, consentWhenPlaying),
        emoji,
        to: of === undefined ? { kind: 'dilemma' } : { kind: 'vote', of },
      }));
    }
    for (const like of dilemma.likes) {
      if (like.playerId !== playerId) continue;
      add((researchId, version) => ({
        kind: 'dilemma-liked',
        ...envelopeOf(game),
        researchId,
        consent: { whenPlaying: like.consentWhenPlaying, onEntering: version },
        dilemma: played,
        givenIn: 'room',
      }));
    }
  }
  return { events, all };
}

/** What every event of a player in a dilemma of the game says. */
type InADilemma = Pick<
  VoteCast,
  | 'schemaVersion'
  | 'date'
  | 'partOfDay'
  | 'researchId'
  | 'consent'
  | 'game'
  | 'dilemma'
  | 'position'
>;

/** An event of a player, once it is known under which id and by which version of the consent. */
type EventOf = (researchId: string, version: number) => ResearchEvent;

/** The vote and each prediction of an answer; nothing where one is about a player outside. */
function eventsOfAnswer(
  answer: GroupAnswer,
  admissions: ReadonlyMap<string, Admission>,
  inIt: (researchId: string, onEntering: number, whenPlaying: number | null) => InADilemma,
): readonly (EventOf | undefined)[] {
  const { vote, consentWhenPlaying } = answer;
  const votes: readonly EventOf[] =
    vote === null
      ? []
      : [
          (researchId, version) => ({
            kind: 'vote-cast',
            ...inIt(researchId, version, consentWhenPlaying),
            vote,
            optionOrder: answer.optionOrder && [...answer.optionOrder],
            responseMs: answer.responseMs,
            language: answer.language,
          }),
        ];
  const aboutVotes = answer.votePredictions.map(({ about, option }): EventOf | undefined => {
    const researchIdOfAbout = researchIdOf(admissions.get(about));
    if (researchIdOfAbout === undefined) return undefined;
    return (researchId, version) => ({
      kind: 'prediction-made',
      ...inIt(researchId, version, consentWhenPlaying),
      prediction: { of: 'vote', about: researchIdOfAbout, option },
    });
  });
  const shares = answer.distributionPrediction;
  const ofTheDistribution: readonly EventOf[] =
    shares === null
      ? []
      : [
          (researchId, version) => ({
            kind: 'prediction-made',
            ...inIt(researchId, version, consentWhenPlaying),
            prediction: { of: 'distribution', shares: shares.map((share) => ({ ...share })) },
          }),
        ];
  return [...votes, ...aboutVotes, ...ofTheDistribution];
}
