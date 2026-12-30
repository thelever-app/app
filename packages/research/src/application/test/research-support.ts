import { dayAndPartOf } from '@thelever-app/events';
import type { Contributor } from '../../domain/contributor.ts';
import type { GroupAnswer, GroupDilemma, GroupGame } from '../../domain/group-game.ts';
import type { Contributors } from '../ports/contributors.port.ts';
import type { References } from '../ports/references.port.ts';

export const PLAYED_AT = new Date('2026-12-30T21:15:00Z');
export const RESEARCH_IDS = {
  Ana: '00000000-0000-4000-8000-00000000000a',
  Luis: '00000000-0000-4000-8000-00000000000b',
  Marta: '00000000-0000-4000-8000-00000000000c',
} as const;
export type Name = keyof typeof RESEARCH_IDS;

export const given = (name: Name, version = 1): Contributor => ({
  researchConsent: { researchId: RESEARCH_IDS[name], version },
  adultWhenPlaying: true,
});
export const NOT_GIVEN: Contributor = { researchConsent: null, adultWhenPlaying: true };

/** Who may enter, by name; the others have not given the research consent. */
export function contributors(of: Partial<Record<Name, Contributor>>): Contributors {
  return {
    find: async (identity) => of[identity.replace('identity-of-', '') as Name] ?? NOT_GIVEN,
  };
}

/** References in order: …001, …002. */
export function references(): References {
  let last = 0;
  return { next: () => `00000000-0000-4000-9000-${String((last += 1)).padStart(12, '0')}` };
}

export function answerOf(name: Name, overrides: Partial<GroupAnswer> = {}): GroupAnswer {
  return {
    playerId: name,
    vote: { given: true, option: 0 },
    optionOrder: [1, 0],
    responseMs: 4200,
    language: 'es',
    votePredictions: [],
    distributionPrediction: null,
    consentWhenPlaying: null,
    ...overrides,
  };
}

export function dilemmaWith(overrides: Partial<GroupDilemma> = {}): GroupDilemma {
  return {
    id: 'TestDilemma',
    version: 1,
    position: 0,
    origin: 'random',
    private: false,
    personInTheGap: null,
    revealedBy: 'everyone',
    revealMs: 9000,
    answers: [answerOf('Ana'), answerOf('Luis'), answerOf('Marta')],
    reactions: [],
    likes: [],
    ...overrides,
  };
}

/** Ana, Luis and Marta, adults, play a dilemma in a nominal room. */
export function gameWith(
  dilemmas: readonly GroupDilemma[] = [dilemmaWith()],
  overrides: Partial<GroupGame> = {},
): GroupGame {
  return {
    playedIn: 'room',
    playedOn: dayAndPartOf(PLAYED_AT),
    variant: 'nominal',
    ambience: 'classic',
    language: 'es',
    secondsPerDilemma: 120,
    players: (['Ana', 'Luis', 'Marta'] as const).map((name) => ({
      playerId: name,
      identity: `identity-of-${name}`,
      underEighteen: false,
    })),
    dilemmas,
    ...overrides,
  };
}
