import { describe, expect, it } from 'vitest';
import {
  ChooseWorldNicknameRequestDto,
  WorldRankingResponseDto,
} from '../../http/world-ranking.ts';

const AVATAR = { face: 'face-03', hair: 'hair-29', color: 'turquoise' };

describe('WorldRankingResponseDto', () => {
  it('should take a world ranking with an anonymous player among the first', () => {
    const ranking = {
      week: { from: '2026-12-14', to: '2026-12-20' },
      players: 412,
      mine: { place: 37, points: 312 },
      today: 77,
      nickname: null,
      first: [
        {
          place: 1,
          points: 640,
          nickname: { id: 'TestNicknameId', nickname: 'Lucía', avatar: AVATAR },
          yours: false,
        },
        { place: 1, points: 640, nickname: null, yours: false },
      ],
      lastWeek: { place: 52, players: 380 },
    };

    expect(WorldRankingResponseDto.parse(ranking)).toEqual(ranking);
  });
});

describe('ChooseWorldNicknameRequestDto', () => {
  it('should refuse a world nickname longer than that of a room', () => {
    expect(
      ChooseWorldNicknameRequestDto.safeParse({ nickname: 'x'.repeat(21), avatar: AVATAR }).success,
    ).toBe(false);
  });
});
