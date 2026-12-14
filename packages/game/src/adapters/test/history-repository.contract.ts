import { describe, expect, it } from 'vitest';
import type { HistoryEntry } from '../../application/history-entry.ts';
import type { HistoryRepository } from '../../application/ports/history-repository.port.ts';

/** A game of the history of a nominal room of two, Ana and Luis. */
export function historyEntry(gameId: string, playedAt: string): HistoryEntry {
  return {
    gameId,
    playedAt: new Date(playedAt),
    variant: 'nominal',
    playerCount: 2,
    playerId: `${gameId}-ana`,
    position: 1,
    ranking: [
      {
        playerId: `${gameId}-ana`,
        nickname: 'Ana',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        position: 1,
      },
      {
        playerId: `${gameId}-luis`,
        nickname: 'Luis',
        avatar: { face: 'face-02', hair: 'hair-02', color: 'coral' },
        position: 2,
      },
    ],
    dilemmas: [
      {
        dilemmaId: 'TestDilemma',
        version: 1,
        text: 'TestText',
        options: [
          { optionId: 'TestPull', text: 'Tirar' },
          { optionId: 'TestWait', text: 'Esperar' },
        ],
        vote: 'TestPull',
        split: [
          { optionId: 'TestPull', count: 1 },
          { optionId: 'TestWait', count: 1 },
        ],
      },
    ],
  };
}

/** What every HistoryRepository must do, in memory or in PostgreSQL (ADR 0002). */
export function describeHistoryRepositoryContract(
  name: string,
  create: () => Promise<HistoryRepository>,
): void {
  describe(`${name} (HistoryRepository contract)`, () => {
    it('should give back the history of an identity as it was kept, the latest game first', async () => {
      // Arrange
      const repository = await create();
      const older = historyEntry('TestOlder', '2026-12-01T10:00:00Z');
      const later = historyEntry('TestLater', '2026-12-02T10:00:00Z');

      // Act
      await repository.keep('TestAna', [older, later]);

      // Assert
      expect(await repository.entriesOf('TestAna')).toEqual([later, older]);
      expect(await repository.entriesOf('TestLuis')).toEqual([]);
    });

    it('should keep each game once, the first one kept', async () => {
      // Arrange
      const repository = await create();
      const first = historyEntry('TestGame', '2026-12-01T10:00:00Z');
      await repository.keep('TestAna', [first]);

      // Act
      await repository.keep('TestAna', [{ ...first, position: 2 }]);

      // Assert
      expect(await repository.entriesOf('TestAna')).toEqual([first]);
    });

    it('should forget an identity: its history goes, and its players stay without a nickname', async () => {
      // Arrange
      const repository = await create();
      await repository.keep('TestAna', [historyEntry('TestGame', '2026-12-01T10:00:00Z')]);
      await repository.keep('TestLuis', [historyEntry('TestGame', '2026-12-01T10:00:00Z')]);
      await repository.recordPlayers([
        { identity: 'TestAna', playerId: 'TestGame-ana' },
        { identity: 'TestLuis', playerId: 'TestGame-luis' },
      ]);

      // Act
      await repository.forget('TestLuis', ['TestKeptRoom-luis']);

      // Assert
      expect(await repository.entriesOf('TestLuis')).toEqual([]);
      const [entry] = await repository.entriesOf('TestAna');
      expect(entry?.ranking.map(({ nickname }) => nickname)).toEqual(['Ana', null]);
      expect(
        await repository.forgottenAmong(['TestGame-ana', 'TestGame-luis', 'TestKeptRoom-luis']),
      ).toEqual(['TestGame-luis', 'TestKeptRoom-luis']);
    });

    it('should give one identity the history of another and who it was, each game once', async () => {
      // Arrange
      const repository = await create();
      await repository.keep('TestAccount', [historyEntry('TestBoth', '2026-12-01T10:00:00Z')]);
      await repository.keep('TestPhone', [
        { ...historyEntry('TestBoth', '2026-12-01T10:00:00Z'), position: 2 },
        historyEntry('TestPhoneOnly', '2026-12-02T10:00:00Z'),
      ]);
      await repository.recordPlayers([{ identity: 'TestPhone', playerId: 'TestPhoneOnly-ana' }]);

      // Act
      await repository.moveAllOf('TestPhone', 'TestAccount');

      // Assert
      expect(
        (await repository.entriesOf('TestAccount')).map(({ gameId, position }) => [
          gameId,
          position,
        ]),
      ).toEqual([
        ['TestPhoneOnly', 1],
        ['TestBoth', 1],
      ]);
      expect(await repository.entriesOf('TestPhone')).toEqual([]);
      await repository.forget('TestAccount', []);
      expect(await repository.forgottenAmong(['TestPhoneOnly-ana'])).toEqual(['TestPhoneOnly-ana']);
    });
  });
}
