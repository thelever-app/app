import { describe, expect, it } from 'vitest';
import {
  ForgottenPlayersRequestDto,
  HistoryEntryDto,
  HistoryUploadRequestDto,
  MAXIMUM_HISTORY_UPLOAD,
} from '../../http/history.ts';

const entry = {
  gameId: 'game-1',
  playedAt: '2026-12-10T20:15:00.000Z',
  variant: 'nominal',
  playerCount: 3,
  playerId: 'p-1',
  position: 1,
  ranking: [
    {
      playerId: 'p-1',
      nickname: 'Ana',
      avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
      position: 1,
    },
    {
      playerId: 'p-2',
      nickname: null,
      avatar: { face: 'face-02', hair: 'hair-02', color: 'turquoise' },
      position: 2,
    },
  ],
  dilemmas: [
    {
      dilemmaId: 'd-1',
      version: 2,
      text: '¿Desvías el tranvía?',
      options: [
        { optionId: 'a', text: 'Sí' },
        { optionId: 'b', text: 'No' },
      ],
      vote: 'a',
      split: [
        { optionId: 'a', count: 2 },
        { optionId: 'b', count: 1 },
      ],
    },
  ],
};

describe('HistoryEntryDto', () => {
  it('should accept a whole entry, with a forgotten player without nickname', () => {
    // Act & Assert
    expect(HistoryEntryDto.parse(entry)).toEqual(entry);
  });

  it('should accept a dilemma without the own vote and, in an anonymous room, without the split', () => {
    // Arrange
    const anonymous = {
      ...entry,
      variant: 'anonymous',
      dilemmas: [{ ...entry.dilemmas[0], vote: null, split: null }],
    };

    // Act & Assert
    expect(HistoryEntryDto.safeParse(anonymous).success).toBe(true);
  });

  it('should reject the vote of another player or an identity', () => {
    // Act & Assert
    expect(
      HistoryEntryDto.safeParse({
        ...entry,
        dilemmas: [{ ...entry.dilemmas[0], votes: [{ playerId: 'p-2', vote: 'b' }] }],
      }).success,
    ).toBe(false);
    expect(HistoryEntryDto.safeParse({ ...entry, identity: 'uid' }).success).toBe(false);
  });

  it('should reject a date that is not one or a game without dilemmas', () => {
    // Act & Assert
    expect(HistoryEntryDto.safeParse({ ...entry, playedAt: 'yesterday' }).success).toBe(false);
    expect(HistoryEntryDto.safeParse({ ...entry, dilemmas: [] }).success).toBe(false);
  });

  it('should reject a nickname longer than a room lets anyone write', () => {
    // Arrange
    const [first, second] = entry.ranking;
    const ranking = [{ ...first, nickname: 'A'.repeat(21) }, second];

    // Act & Assert
    expect(HistoryEntryDto.safeParse({ ...entry, ranking }).success).toBe(false);
  });
});

describe('HistoryUploadRequestDto', () => {
  it('should accept up to the most entries one upload carries', () => {
    // Arrange
    const entries = Array.from({ length: MAXIMUM_HISTORY_UPLOAD }, (_, index) => ({
      ...entry,
      gameId: `game-${index}`,
    }));

    // Act & Assert
    expect(HistoryUploadRequestDto.safeParse({ entries }).success).toBe(true);
    expect(HistoryUploadRequestDto.safeParse({ entries: [...entries, entry] }).success).toBe(false);
  });
});

describe('ForgottenPlayersRequestDto', () => {
  it('should accept the players a device asks about, and reject an empty id', () => {
    // Act & Assert
    expect(ForgottenPlayersRequestDto.safeParse({ playerIds: ['p-1', 'p-2'] }).success).toBe(true);
    expect(ForgottenPlayersRequestDto.safeParse({ playerIds: [''] }).success).toBe(false);
  });
});
