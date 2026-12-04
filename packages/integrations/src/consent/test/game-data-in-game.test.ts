import { describe, expect, it } from 'vitest';
import { GameDataInGame } from '../game-data-in-game.ts';

describe('GameDataInGame', () => {
  it('erases the game data of the identity and forgets its votes of the day', async () => {
    const erased: string[] = [];

    await new GameDataInGame(
      { execute: async (identity: string) => void erased.push(`game:${identity}`) },
      { execute: async (identity: string) => void erased.push(`daily:${identity}`) },
    ).erase('TestIdentity');

    expect(erased).toEqual(['game:TestIdentity', 'daily:TestIdentity']);
  });
});
