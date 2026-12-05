import type {
  DailyDilemmaDto,
  LeagueDto,
  LeaguePreviewDto,
  LeagueRevealDto,
} from '@thelever-app/protocol';

export const AVATAR = { face: 'face-01', color: 'teal' } as const;

const READING: LeagueRevealDto['reading'] = {
  category: 'loyalty',
  language: 'es',
  text: 'Tu jefa te pregunta si tu amigo llegó tarde ayer.',
  options: [
    { optionId: 'lie', text: 'Mentir por él' },
    { optionId: 'truth', text: 'Decir la verdad' },
  ],
  world: { shown: false, answers: 3, needed: 5 },
};

const DILEMMA = { dilemmaId: 'daily-classic-2026-12-03', version: 1, optionIds: ['lie', 'truth'] };

/** Ana founded «Los del insti» with Luis and Marta; the device is Luis. */
export function league(overrides: Partial<LeagueDto> = {}): LeagueDto {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    ambience: 'classic',
    timeZone: 'Europe/Madrid',
    founderId: 'ana',
    youId: 'luis',
    members: [
      { memberId: 'ana', nickname: 'Ana', avatar: AVATAR, inactive: false },
      { memberId: 'luis', nickname: 'Luis', avatar: AVATAR, inactive: false },
      { memberId: 'marta', nickname: 'Marta', avatar: AVATAR, inactive: false },
    ],
    takenOut: [],
    today: today(),
    previous: null,
    week: { monday: '2026-11-30', sunday: '2026-12-06', ranking: [] },
    lastWeek: { monday: '2026-11-23', sunday: '2026-11-29', ranking: [] },
    serverTime: '2026-12-03T10:00:00.000Z',
    ...overrides,
  };
}

export function today(overrides: Partial<NonNullable<LeagueDto['today']>> = {}) {
  return {
    day: '2026-12-03',
    endsAt: '2026-12-03T23:00:00.000Z',
    dilemma: DILEMMA,
    reading: READING,
    answered: [],
    missing: ['ana', 'luis', 'marta'],
    yourAnswer: null,
    yourVoteOfTheDay: null,
    reported: false,
    reveal: null,
    ...overrides,
  } satisfies NonNullable<LeagueDto['today']>;
}

/** The day closed: Ana and Luis voted the lie, Marta did not answer. */
export function reveal(overrides: Partial<LeagueRevealDto> = {}): LeagueRevealDto {
  return {
    day: '2026-12-02',
    dilemma: DILEMMA,
    reading: READING,
    votes: [
      { memberId: 'ana', vote: 'lie' },
      { memberId: 'luis', vote: 'lie' },
    ],
    votePredictions: [
      { memberId: 'ana', playerId: 'luis', vote: 'truth' },
      { memberId: 'luis', playerId: 'ana', vote: 'lie' },
    ],
    youLiked: false,
    points: [
      { memberId: 'ana', points: 0 },
      { memberId: 'luis', points: 100 },
    ],
    ...overrides,
  };
}

export function preview(overrides: Partial<LeaguePreviewDto> = {}): LeaguePreviewDto {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    ambience: 'classic',
    founder: 'Ana',
    members: [
      { nickname: 'Ana', avatar: AVATAR },
      { nickname: 'Marta', avatar: AVATAR },
    ],
    full: false,
    member: false,
    takenOut: false,
    ...overrides,
  };
}

export function dailyDilemma(overrides: Partial<DailyDilemmaDto> = {}): DailyDilemmaDto {
  return {
    ambience: 'classic',
    dilemmaId: 'daily-classic-2026-12-03',
    version: 1,
    publicId: 'public-1',
    category: 'loyalty',
    language: 'es',
    text: READING.text,
    options: READING.options,
    yours: null,
    ...overrides,
  };
}
