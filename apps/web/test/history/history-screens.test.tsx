import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HistoryEntryScreen } from '../../src/history/history-entry-screen.tsx';
import { HistoryScreen } from '../../src/history/history-screen.tsx';
import { fakeSession } from '../support/account.tsx';
import { aHistoryEntry } from '../support/history.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const ANONYMOUS = aHistoryEntry({
  gameId: 'test-game-anonymous',
  variant: 'anonymous',
  position: 2,
  playerId: 'test-player-luis',
  dilemmas: [{ ...aHistoryEntry().dilemmas[0]!, vote: 'nothing', split: null }],
});

describe('HistoryScreen', () => {
  it('should show the games the device keeps, each with its place and its room', async () => {
    // Act
    const { t } = await renderAtRoute(<HistoryScreen />, {
      account: { history: [aHistoryEntry(), ANONYMOUS] },
    });

    // Assert
    const games = screen.getAllByRole('link', {
      name: new RegExp(t('history.room', { count: 3 })),
    });
    expect(games).toHaveLength(2);
    expect(games[0]?.textContent).toContain(`1.º · ${t('history.variant.nominal')}`);
    expect(games[1]?.getAttribute('href')).toBe('/history/test-game-anonymous');
  });

  it('should say the games are only on this device, with the way to sign in, until closed', async () => {
    // Arrange
    const { t } = await renderAtRoute(<HistoryScreen />, {
      account: { history: [aHistoryEntry()] },
    });
    const notice = screen.getByRole('note');

    // Act
    const signIn = within(notice).getByRole('link', { name: t('account.signIn') });
    fireEvent.click(within(notice).getByRole('button', { name: t('account.dismiss') }));

    // Assert
    expect(notice.textContent).toContain(t('history.onlyHere'));
    expect(signIn.getAttribute('href')).toBe('/sign-in');
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('should not ask to sign in with an account', async () => {
    // Act
    await renderAtRoute(<HistoryScreen />, {
      account: {
        session: fakeSession({ email: vi.fn(async () => 'ana@example.com') }),
        history: [aHistoryEntry()],
      },
    });

    // Assert
    await vi.waitFor(() => expect(screen.queryByRole('note')).toBeNull());
  });

  it('should say no game was played yet', async () => {
    // Act
    const { t } = await renderAtRoute(<HistoryScreen />);

    // Assert
    expect(screen.getByText(t('history.empty.title'))).toBeDefined();
    expect(screen.getByText(t('history.empty.text'))).toBeDefined();
  });
});

describe('HistoryEntryScreen', () => {
  it('should show in a nominal room how the group split, with the own vote', async () => {
    // Act
    const { t } = await renderAtRoute(<HistoryEntryScreen />, {
      at: '/history/test-game',
      path: '/history/:gameId',
      account: { history: [aHistoryEntry()] },
    });

    // Assert
    expect(
      screen.getByRole('heading', {
        name: t('history.yourVote', { option: 'Tirar de la palanca' }),
      }),
    ).toBeDefined();
    expect(screen.getByText(/67/)).toBeDefined();
    expect(screen.getByText(t('history.footnote.nominal'))).toBeDefined();
  });

  it('should show in an anonymous room only the own votes, never the split', async () => {
    // Act
    const { t } = await renderAtRoute(<HistoryEntryScreen />, {
      at: '/history/test-game-anonymous',
      path: '/history/:gameId',
      account: { history: [ANONYMOUS] },
    });

    // Assert
    const votes = screen.getByRole('heading', { name: t('history.yourVotes') }).parentElement!;
    expect(within(votes).getByText('No hacer nada')).toBeDefined();
    expect(screen.getByText(t('history.noSplit'))).toBeDefined();
    expect(screen.queryByText(/67/)).toBeNull();
    expect(screen.getByRole('heading', { name: t('history.rankingAnonymous') })).toBeDefined();
  });

  it('should mark the own row and show as «Jugador» whoever deleted their data', async () => {
    // Arrange
    const forgottenPlayers = vi.fn(async () => ['test-player-marta']);
    const { t } = await renderAtRoute(<HistoryEntryScreen />, {
      api: fakeRoomApi({ forgottenPlayers }),
      at: '/history/test-game',
      path: '/history/:gameId',
      account: {
        history: [
          aHistoryEntry({
            ranking: [
              ...aHistoryEntry().ranking.slice(0, 2),
              { ...aHistoryEntry().ranking[2]!, playerId: 'test-player-gone', nickname: null },
              {
                playerId: 'test-player-marta',
                nickname: 'Marta',
                avatar: { face: 'face-04', hair: 'hair-04', color: 'turquoise' },
                position: 4,
              },
            ],
          }),
        ],
      },
    });

    // Assert
    const ranking = screen.getByRole('list', { name: t('history.ranking') });
    await vi.waitFor(() =>
      expect(within(ranking).getAllByText(t('history.forgotten'))).toHaveLength(2),
    );
    expect(within(ranking).getByText(t('playerList.you', { name: 'Ana' }))).toBeDefined();
    expect(forgottenPlayers).toHaveBeenCalledWith([
      'test-player-ana',
      'test-player-luis',
      'test-player-marta',
    ]);
  });

  it('should go back to the history for a game the device does not keep', async () => {
    // Act
    const { location } = await renderAtRoute(<HistoryEntryScreen />, {
      at: '/history/test-game-unknown',
      path: '/history/:gameId',
    });

    // Assert
    expect(location()).toBe('/history');
  });
});
