import { describe, expect, it } from 'vitest';
import { InMemoryHistoryRepository } from '../../../adapters/in-memory/in-memory-history-repository.ts';
import { historyEntry } from '../../../adapters/test/history-repository.contract.ts';
import { ForgottenPlayersUseCase } from '../../use-cases/forgotten-players.use-case.ts';
import { GetHistoryUseCase } from '../../use-cases/get-history.use-case.ts';
import { KeepHistoryUseCase } from '../../use-cases/keep-history.use-case.ts';

function setUp() {
  const history = new InMemoryHistoryRepository();
  return {
    history,
    keep: new KeepHistoryUseCase(history),
    get: new GetHistoryUseCase(history),
    forgotten: new ForgottenPlayersUseCase(history),
  };
}

describe('KeepHistoryUseCase and GetHistoryUseCase', () => {
  it('should keep in the account the games of the device, without the nickname of whoever was forgotten', async () => {
    // Arrange
    const { keep, get, history } = setUp();
    await history.forget('TestLuisIdentity', ['TestGame-luis']);

    // Act
    await keep.execute({
      identity: 'TestAna',
      entries: [historyEntry('TestGame', '2026-12-01T10:00:00Z')],
    });

    // Assert
    const [entry] = await get.execute('TestAna');
    expect(entry?.ranking.map(({ nickname }) => nickname)).toEqual(['Ana', null]);
  });
});

describe('ForgottenPlayersUseCase', () => {
  it('should tell which of the players of a history were forgotten', async () => {
    // Arrange
    const { forgotten, history } = setUp();
    await history.forget('TestLuisIdentity', ['TestGame-luis']);

    // Act
    const players = await forgotten.execute(['TestGame-ana', 'TestGame-luis']);

    // Assert
    expect(players).toEqual(['TestGame-luis']);
  });
});
