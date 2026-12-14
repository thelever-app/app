import type { HistoryEntryDto } from '@thelever-app/protocol';

/** Test data: a game of the history, nominal and of three, that the player of the device won. */
export function aHistoryEntry(overrides: Partial<HistoryEntryDto> = {}): HistoryEntryDto {
  return {
    gameId: 'test-game',
    playedAt: '2026-12-10T21:40:00.000Z',
    variant: 'nominal',
    playerCount: 3,
    playerId: 'test-player-ana',
    position: 1,
    ranking: [
      {
        playerId: 'test-player-ana',
        nickname: 'Ana',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
        position: 1,
      },
      {
        playerId: 'test-player-luis',
        nickname: 'Luis',
        avatar: { face: 'face-02', hair: 'hair-02', color: 'turquoise' },
        position: 2,
      },
      {
        playerId: 'test-player-marta',
        nickname: 'Marta',
        avatar: { face: 'face-03', hair: 'hair-03', color: 'cinnamon' },
        position: 3,
      },
    ],
    dilemmas: [
      {
        dilemmaId: 'test-dilemma-1',
        version: 1,
        text: 'El tranvía y las cinco personas',
        options: [
          { optionId: 'lever', text: 'Tirar de la palanca' },
          { optionId: 'nothing', text: 'No hacer nada' },
        ],
        vote: 'lever',
        split: [
          { optionId: 'lever', count: 2 },
          { optionId: 'nothing', count: 1 },
        ],
      },
    ],
    ...overrides,
  };
}

/** A storage of the device in memory, as the stores of the device take it. */
export function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}
