import type {
  DailyDilemmaDto,
  LeagueDto,
  LeaguePreviewDto,
  LeagueRevealDto,
  LeagueTodayDto,
} from '@thelever-app/protocol';

export const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const;

const READING: LeagueRevealDto['reading'] = {
  category: 'loyalty',
  language: 'es',
  text: 'Tu jefa te pregunta si tu amigo llegó tarde ayer.',
  options: [
    { optionId: 'lie', text: 'Mentir por él' },
    { optionId: 'truth', text: 'Decir la verdad' },
  ],
};

const DILEMMA = { dilemmaId: 'daily-classic-2026-12-03', version: 1, optionIds: ['lie', 'truth'] };

export function member(
  memberId: string,
  nickname: string,
  overrides: Partial<LeagueDto['members'][number]> = {},
): LeagueDto['members'][number] {
  return {
    memberId,
    nickname,
    avatar: AVATAR,
    inactive: false,
    lastAnsweredOn: null,
    resting: false,
    ...overrides,
  };
}

/** Ana founded «Los del insti» with Luis and Marta; the device is Luis. */
export function league(overrides: Partial<LeagueDto> = {}): LeagueDto {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    dailyDilemmas: ['classic'],
    timeZone: 'Europe/Madrid',
    founderId: 'ana',
    youId: 'luis',
    members: [member('ana', 'Ana'), member('luis', 'Luis'), member('marta', 'Marta')],
    takenOut: [],
    today: [today()],
    previous: [],
    week: { monday: '2026-11-30', sunday: '2026-12-06', ranking: [] },
    lastWeek: {
      monday: '2026-11-23',
      sunday: '2026-11-29',
      ranking: [],
      justClosed: false,
      titles: [],
    },
    serverTime: '2026-12-03T10:00:00.000Z',
    ...overrides,
  };
}

export function today(overrides: Partial<LeagueTodayDto> = {}): LeagueTodayDto {
  return {
    ambience: 'classic',
    day: '2026-12-03',
    endsAt: '2026-12-03T23:00:00.000Z',
    dilemma: DILEMMA,
    reading: READING,
    answered: [],
    missing: ['ana', 'luis', 'marta'],
    yourAnswer: null,
    yourVoteOfTheDay: null,
    toPredict: [],
    reported: false,
    reveal: null,
    ...overrides,
  };
}

/** The day closed: Ana and Luis voted the lie, Marta did not answer. */
export function reveal(overrides: Partial<LeagueRevealDto> = {}): LeagueRevealDto {
  return {
    day: '2026-12-02',
    ambience: 'classic',
    final: true,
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
    didNotAnswer: overrides.final === false ? [] : ['marta'],
    ...overrides,
  };
}

export function preview(overrides: Partial<LeaguePreviewDto> = {}): LeaguePreviewDto {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    dailyDilemmas: ['classic'],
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
