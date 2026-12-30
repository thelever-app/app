import { act, fireEvent, screen } from '@testing-library/react';
import type { GameStateDto } from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';
import { RoomContent } from '../../src/screens/room-screen.tsx';
import { fakeConnection } from '../support/fake-connection.ts';
import { aGame } from '../support/game.ts';
import { renderWithProviders } from '../support/render.tsx';

/** Its dilemmas are others, as in every game of the room after the first. */
const OTHER_DILEMMAS: GameStateDto['dilemmas'] = aGame().dilemmas.map((dilemma) => ({
  ...dilemma,
  dilemmaId: `${dilemma.dilemmaId}-next`,
  text: `${dilemma.text} de la siguiente`,
  options: dilemma.options.map(({ optionId, text }) => ({
    optionId: `${optionId}-next`,
    text: `${text} de la siguiente`,
  })),
}));

/** The next game of the room, as it reaches a phone that was away while the group started it. */
function nextGame(overrides: Partial<GameStateDto>): GameStateDto {
  return aGame({
    gameId: 'test-next-game-id',
    roomVersion: 9,
    dilemmas: OTHER_DILEMMAS,
    ...overrides,
  });
}

function atTheEnd(overrides: Partial<GameStateDto> = {}): Partial<GameStateDto> {
  return {
    round: { ...aGame().round, position: 2, phase: 'reveal', revealedBy: 'everyone' },
    stage: { kind: 'ended', movedOnBy: 'test-luis-id', step: null },
    ranking: [
      { playerId: 'test-luis-id', points: 3, position: 1, mentalist: true },
      { playerId: 'test-ana-id', points: 1, position: 2, mentalist: false },
    ],
    results: {
      titles: [
        {
          title: 'el-mentalista',
          winners: [{ playerIds: ['test-luis-id'], count: 3, of: null }],
          runnersUp: [],
        },
      ],
      knownBestBy: null,
      mostDivisiveDilemma: null,
      mostUnanimousDilemma: null,
    },
    ...overrides,
  };
}

async function renderContent(game: GameStateDto) {
  const fake = fakeConnection();
  const { t } = await renderWithProviders(<RoomContent />, { connection: fake.connection });
  act(() => fake.deliver(game));
  return { ...fake, t };
}

describe('RoomContent, straight from a game to the next one', () => {
  it('should open the dilemma of the next game to vote, not where the player was in the last', async () => {
    // Arrange
    const before = aGame({ gameVersion: 40, playersToPredict: ['test-luis-id'] });
    const { deliver, t } = await renderContent(before);
    fireEvent.click(screen.getByRole('radio', { name: 'Opción 1A' }));
    fireEvent.click(screen.getByRole('button', { name: t('dilemma.continue') }));

    // Act
    act(() => deliver(nextGame({ playersToPredict: ['test-luis-id'] })));

    // Assert
    expect(
      screen.getByRole('heading', { name: 'Texto del dilema 1 de la siguiente' }),
    ).toBeDefined();
    const options = screen.getAllByRole('radio');
    expect(options).toHaveLength(2);
    expect(options.every((option) => option.getAttribute('aria-checked') !== 'true')).toBe(true);
    expect(options.every((option) => !(option as HTMLInputElement).checked)).toBe(true);
  });

  it('should open the next game of an anonymous room to whoever was predicting the last', async () => {
    // Arrange
    const secret = aGame().players.map((player) => ({ ...player, answered: null }));
    const round = { ...aGame().round, position: 1 };
    const { deliver, t } = await renderContent(aGame({ gameVersion: 40, players: secret, round }));
    fireEvent.click(screen.getByRole('radio', { name: 'Opción 2A' }));
    fireEvent.click(screen.getByRole('button', { name: t('dilemma.continue') }));

    // Act
    act(() => deliver(nextGame({ players: secret, round })));

    // Assert
    expect(
      screen.getByRole('heading', { name: 'Texto del dilema 2 de la siguiente' }),
    ).toBeDefined();
  });

  it('should open the results of the next game to whoever was at the end of the last', async () => {
    // Arrange
    const ended = atTheEnd();
    const ana = { playerIds: ['test-ana-id'], count: 2, of: 3 };
    const withMoreTitles = aGame({
      ...ended,
      gameVersion: 40,
      results: {
        ...ended.results!,
        titles: [
          { title: 'verso-suelto', winners: [ana], runnersUp: [] },
          ...ended.results!.titles,
        ],
      },
    });
    const { deliver, t } = await renderContent(withMoreTitles);

    // Act
    const inTheResults = nextGame(
      atTheEnd({ stage: { kind: 'results', movedOnBy: 'test-luis-id', step: 0 } }),
    );
    act(() => deliver(inTheResults));

    // Assert
    expect(screen.getByText(t('results.introTitle'))).toBeDefined();
  });
});
