import type { SentGameDto } from '@thelever-app/protocol';

type Member = SentGameDto['members'][number];

const member = (memberId: string, nickname: string, claimed = false): Member => ({
  memberId,
  nickname,
  avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
  claimed,
  finished: false,
  sittingOut: false,
  stoppedWaiting: false,
  dilemmasLeft: 2,
});

/** Ana sent a classic game of two dilemmas to Luis and Marta, open until tomorrow; nobody chose yet but her. */
export function aSentGame(overrides: Partial<SentGameDto> = {}): SentGameDto {
  return {
    sentGameId: 'test-sent-game-id',
    version: 1,
    sender: { memberId: 'test-ana', nickname: 'Ana' },
    name: null,
    settings: {
      ambience: 'classic',
      variant: 'nominal',
      adultsOnly: false,
      compromisingDilemmas: false,
      deadlineHours: 24,
      predictions: 'everyone',
    },
    deadlineAt: '2026-12-03T15:00:00.000Z',
    closed: false,
    deletedAt: null,
    dilemmaCount: 2,
    serverTime: '2026-12-02T15:00:00.000Z',
    members: [
      member('test-ana', 'Ana', true),
      member('test-luis', 'Luis'),
      member('test-marta', 'Marta'),
    ],
    canDelete: false,
    keptForYou: null,
    you: null,
    result: null,
    ...overrides,
  };
}

/** The same game, as Luis sees it once he chose his nickname. */
export function asLuis(game: SentGameDto = aSentGame()): SentGameDto {
  return {
    ...game,
    members: game.members.map((one) =>
      one.memberId === 'test-luis' ? { ...one, claimed: true } : one,
    ),
    you: {
      memberId: 'test-luis',
      nextPosition: 0,
      sittingOut: false,
      canLetGoOfNickname: true,
      stoppedWaiting: false,
      dilemmas: [1, 2].map((n) => ({
        dilemmaId: `test-dilemma-${n}`,
        text: `Texto del dilema ${n}`,
        options: [
          { optionId: `test-option-${n}a`, text: `Opción ${n}A` },
          { optionId: `test-option-${n}b`, text: `Opción ${n}B` },
        ],
        category: 'life-and-death' as const,
        personInTheGap: null,
        playersToPredict: ['test-ana', 'test-marta'],
      })),
      answers: [],
      reports: [],
    },
  };
}

/** The game closed, as Luis sees its result: everyone voted A, he predicted it. */
export function closedAsLuis(): SentGameDto {
  const open = asLuis();
  const everyone = ['test-ana', 'test-luis', 'test-marta'];
  return {
    ...open,
    closed: true,
    deletedAt: '2026-12-04T15:00:00.000Z',
    members: open.members.map((one) => ({ ...one, claimed: true, finished: true })),
    you: { ...open.you!, nextPosition: null },
    result: {
      reveals: [0, 1].map((position) => ({
        position,
        dilemmaId: `test-dilemma-${position + 1}`,
        distribution: [
          { optionId: `test-option-${position + 1}a`, count: 3 },
          { optionId: `test-option-${position + 1}b`, count: 0 },
        ],
        tooFewVotes: false,
        voteCount: 3,
        didNotVoteCount: 0,
        votes: everyone.map((playerId) => ({ playerId, vote: `test-option-${position + 1}a` })),
        votePredictions: [],
        personInTheGap: null,
        personInTheGapHits: null,
        chosenBy: null,
        yourDistributionPrediction: null,
        yourPoints: null,
        youLiked: false,
      })),
      ranking: everyone.map((playerId, index) => ({
        playerId,
        points: 10 - index,
        position: index + 1,
        mentalist: false,
      })),
      titles: [],
      knownBestBy: null,
      mostDivisiveDilemma: null,
      mostUnanimousDilemma: null,
      didNotVote: [],
    },
  };
}
