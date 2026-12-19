import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { MyDilemmaResponseDto } from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import { ManageDilemmaScreen } from '../../src/my-dilemmas/manage-dilemma-screen.tsx';
import type { MyDilemmaSummary } from '../../src/my-dilemmas/my-dilemmas.ts';
import { MyDilemmasScreen } from '../../src/my-dilemmas/my-dilemmas-screen.tsx';
import { RoomApiError } from '../../src/room/room-api.ts';
import { fakeSession } from '../support/account.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

const SIGNED_IN = { session: fakeSession({ email: vi.fn(async () => 'ana@example.com') }) };

function mine(text: string, overrides: Partial<MyDilemmaSummary> = {}): MyDilemmaSummary {
  return {
    dilemmaId: `test-${text}`,
    language: 'es',
    text,
    status: 'private',
    changesInReview: false,
    category: 'honesty',
    minimumAge: 16,
    compromising: false,
    hasGap: false,
    visibility: 'private',
    tags: [],
    figures: null,
    ...overrides,
  };
}

/** «La cartera», a private dilemma played in 4 games, with changes in review. */
const WALLET: MyDilemmaResponseDto = {
  dilemmaId: 'test-wallet',
  visibility: 'private',
  language: 'es',
  status: 'private',
  category: 'honesty',
  tags: ['dinero'],
  minimumAge: 16,
  compromising: false,
  scale: 'everyday',
  type: 'standard',
  fixedOrder: false,
  version: 1,
  text: '¿Devuelves la cartera?',
  options: [
    { id: 'test-yes', text: 'Sí' },
    { id: 'test-no', text: 'No' },
  ],
  changesInReview: null,
  rejection: null,
  statistics: {
    games: 4,
    answers: 19,
    topReactions: [{ reaction: '🔥', count: 3 }],
    voteSplit: null,
    byLanguage: [],
  },
};

describe('MyDilemmasScreen', () => {
  it('should list first the dilemmas that need the player, saying where each one stands', async () => {
    // Arrange
    const myDilemmas = vi.fn(async () => [
      mine('TestPrivate', { minimumAge: 18, compromising: true }),
      mine('TestWaiting', { status: 'in-review' }),
      mine('TestRejected', { status: 'rejected' }),
    ]);

    // Act
    const { t } = await renderAtRoute(<MyDilemmasScreen />, {
      api: fakeRoomApi({ myDilemmas }),
      account: SIGNED_IN,
    });

    // Assert
    const rows = await screen.findAllByRole('link', {
      name: /TestPrivate|TestWaiting|TestRejected/,
    });
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining(t('myDilemmas.rejectedText')),
      expect.stringContaining(t('myDilemmas.inReviewText')),
      expect.stringContaining('Honestidad · +18 · Comprometido'),
    ]);
    expect(within(rows[0]!).getByText(t('myDilemmas.status.rejected'))).toBeDefined();
  });

  it('should split the dilemmas into private and public, each tab marked while one needs the player', async () => {
    // Arrange
    const myDilemmas = vi.fn(async () => [
      mine('TestPrivate'),
      mine('TestRejected', { status: 'rejected' }),
      mine('TestPublic', {
        visibility: 'public',
        status: 'in-catalog',
        category: 'loyalty',
        figures: { games: 128, likes: 54 },
      }),
    ]);
    const { t } = await renderAtRoute(<MyDilemmasScreen />, {
      api: fakeRoomApi({ myDilemmas }),
      account: SIGNED_IN,
    });
    const privateTab = await screen.findByRole('tab', {
      name: new RegExp(t('myDilemmas.tab.private')),
    });

    // Act
    fireEvent.click(screen.getByRole('tab', { name: t('myDilemmas.tab.public') }));

    // Assert
    expect(within(privateTab).getByRole('img', { name: t('home.needsYou') })).toBeDefined();
    const [row] = screen.getAllByRole('link', { name: /TestPublic/ });
    expect(row!.textContent).toContain(t('myDilemmas.status.in-catalog'));
    expect(row!.textContent).toContain('Lealtad · 128 partidas · 54 likes');
    expect(screen.queryByText('TestPrivate')).toBeNull();
    expect(screen.getByText(t('myDilemmas.hint.public'))).toBeDefined();
  });

  it('should search the player’s dilemmas by text and tags, and filter them by category', async () => {
    // Arrange
    const myDilemmas = vi.fn(async () => [
      mine('TestWallet', { tags: ['dinero'] }),
      mine('TestBrother', { category: 'loyalty', tags: ['familia'] }),
    ]);
    const { t } = await renderAtRoute(<MyDilemmasScreen />, {
      api: fakeRoomApi({ myDilemmas }),
      account: SIGNED_IN,
    });
    await screen.findByText('TestWallet');

    // Act
    fireEvent.change(screen.getByRole('searchbox', { name: t('catalog.search') }), {
      target: { value: '#familia' },
    });

    // Assert
    expect(screen.queryByText('TestWallet')).toBeNull();
    expect(screen.getByText('TestBrother')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: t('categories.honesty') }));
    expect(screen.getByText(t('myDilemmas.noMatch'))).toBeDefined();
  });

  it('should show the shape of the list while it comes', async () => {
    // Act
    await renderAtRoute(<MyDilemmasScreen />, {
      account: SIGNED_IN,
      api: fakeRoomApi({ myDilemmas: vi.fn(() => new Promise<never>(() => undefined)) }),
    });

    // Assert
    expect(await screen.findByTestId('my-dilemmas-loading')).toBeDefined();
    expect(screen.getByRole('main').getAttribute('aria-busy')).toBe('true');
  });

  it('should say there are none yet, with the way to create one', async () => {
    // Act
    const { t, location } = await renderAtRoute(<MyDilemmasScreen />, { account: SIGNED_IN });
    fireEvent.click(await screen.findByRole('link', { name: t('myDilemmas.create') }));

    // Assert
    expect(location()).toBe('/my-dilemmas/new');
  });

  it('should invite a player without an account to sign in, where their dilemmas are kept', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<MyDilemmasScreen />, {
      at: '/my-dilemmas',
      path: '/my-dilemmas',
    });

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('account.signIn') }));

    // Assert
    expect(location()).toBe('/sign-in');
  });
});

describe('ManageDilemmaScreen', () => {
  async function renderManage(api = fakeRoomApi({ myDilemma: vi.fn(async () => WALLET) })) {
    const rendered = await renderAtRoute(<ManageDilemmaScreen />, {
      api,
      at: '/my-dilemmas/test-wallet',
      path: '/my-dilemmas/:dilemmaId',
    });
    await screen.findByRole('heading', { name: WALLET.text });
    return rendered;
  }

  it('should show how it plays, its statistics, and hide the vote split until enough answered', async () => {
    // Act
    const { t } = await renderManage();

    // Assert
    expect(screen.getByText('Honestidad · Desde 16 · Español')).toBeDefined();
    const statistics = screen.getByRole('region', { name: t('myDilemmas.manage.statistics') });
    const figures = within(statistics).getAllByRole('definition');
    expect(figures.map((figure) => figure.textContent)).toEqual(['4', '19']);
    expect(within(statistics).getByText('🔥')).toBeDefined();
    expect(
      within(statistics).getByText(t('myDilemmas.manage.splitHidden', { minimum: 20 })),
    ).toBeDefined();
  });

  it('should show the shape of the dilemma while it comes', async () => {
    // Act
    await renderAtRoute(<ManageDilemmaScreen />, {
      api: fakeRoomApi({ myDilemma: vi.fn(() => new Promise<never>(() => undefined)) }),
      at: '/my-dilemmas/test-wallet',
      path: '/my-dilemmas/:dilemmaId',
    });

    // Assert
    expect(screen.getByRole('main').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByTestId('my-dilemmas-loading')).toBeDefined();
  });

  it('should show the vote split of every language once 20 people answered', async () => {
    // Arrange
    const split = {
      ...WALLET,
      statistics: { ...WALLET.statistics, voteSplit: { answers: 20, percentages: [65, 35] } },
    };

    // Act
    const { t } = await renderManage(fakeRoomApi({ myDilemma: vi.fn(async () => split) }));

    // Assert
    expect(screen.getByText(t('myDilemmas.manage.split'))).toBeDefined();
    expect(screen.getByText('65 %')).toBeDefined();
  });

  it('should discard the changes in review, and show it as it plays again', async () => {
    // Arrange
    const pending = { ...WALLET, changesInReview: { ...WALLET, version: 2, text: 'Otra' } };
    const myDilemma = vi.fn().mockResolvedValueOnce(pending).mockResolvedValue(WALLET);
    const discardMyDilemmaChanges = vi.fn(async () => {});
    const { t } = await renderManage(fakeRoomApi({ myDilemma, discardMyDilemmaChanges }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.manage.discard') }));

    // Assert
    await waitFor(() =>
      expect(screen.queryByText(t('myDilemmas.manage.changesInReviewTitle'))).toBeNull(),
    );
    expect(discardMyDilemmaChanges).toHaveBeenCalledWith('test-wallet');
  });

  it('should delete it after confirming, back to «Mis dilemas»', async () => {
    // Arrange
    const deleteMyDilemma = vi.fn(async () => {});
    const { t, location } = await renderManage(
      fakeRoomApi({ myDilemma: vi.fn(async () => WALLET), deleteMyDilemma }),
    );

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.manage.delete') }));
    const asked = screen.getByRole('dialog', { name: t('myDilemmas.manage.deleteTitle') });
    fireEvent.click(
      within(asked).getByRole('button', { name: t('myDilemmas.manage.deleteConfirm') }),
    );

    // Assert
    await waitFor(() => expect(location()).toBe('/my-dilemmas'));
    expect(deleteMyDilemma).toHaveBeenCalledWith('test-wallet');
  });

  it('should say it cannot be deleted while a game of an open room plays it', async () => {
    // Arrange
    const deleteMyDilemma = vi.fn(async () => {
      throw new RoomApiError('dilemma-in-play');
    });
    const { t, location } = await renderManage(
      fakeRoomApi({ myDilemma: vi.fn(async () => WALLET), deleteMyDilemma }),
    );

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.manage.delete') }));
    const asked = screen.getByRole('dialog', { name: t('myDilemmas.manage.deleteTitle') });
    fireEvent.click(
      within(asked).getByRole('button', { name: t('myDilemmas.manage.deleteConfirm') }),
    );

    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe(t('myDilemmas.manage.inPlay'));
    expect(location()).not.toBe('/my-dilemmas');
  });

  it('should give the statement of reasons of a dilemma the team rejected', async () => {
    // Arrange
    const rejected = {
      ...WALLET,
      status: 'rejected' as const,
      rejection: { facts: 'TestFacts', rule: '4.2', decidedAt: '2026-12-10T10:00:00.000Z' },
    };
    const { t } = await renderManage(fakeRoomApi({ myDilemma: vi.fn(async () => rejected) }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.reasonsLink') }));

    // Assert
    const statement = screen.getByRole('dialog', { name: t('myDilemmas.reasons.rejectedTitle') });
    expect(statement.textContent).toContain('TestFacts');
    expect(statement.textContent).toContain(t('myDilemmas.reasons.whoTeam'));
  });

  it('should give the statement of reasons of a dilemma the team withdrew after reports', async () => {
    // Arrange
    const withdrawn = {
      ...WALLET,
      status: 'withdrawn' as const,
      rejection: { facts: 'TestFacts', rule: '4.2', decidedAt: '2026-12-10T10:00:00.000Z' },
    };
    const { t } = await renderManage(fakeRoomApi({ myDilemma: vi.fn(async () => withdrawn) }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.reasonsLink') }));

    // Assert
    const statement = screen.getByRole('dialog', { name: t('myDilemmas.reasons.withdrawnTitle') });
    expect(statement.textContent).toContain('TestFacts');
  });

  it('should offer playing a private dilemma that plays live and sending it to the group', async () => {
    // Arrange
    const { t, location, locationState } = await renderManage();

    // Act
    const live = screen.getByRole('link', { name: t('catalog.playLive') });
    fireEvent.click(screen.getByRole('button', { name: t('catalog.send') }));

    // Assert
    expect(live.getAttribute('href')).toBe('/my-dilemmas/test-wallet/new');
    expect(location()).toBe('/send');
    expect(locationState()).toEqual({
      ambience: 'custom',
      dilemma: {
        dilemmaId: 'test-wallet',
        text: WALLET.text,
        from: 'my-dilemmas',
        language: 'es',
      },
    });
  });

  it('should not offer playing a dilemma that is not approved', async () => {
    // Arrange
    const inReview = { ...WALLET, status: 'in-review' as const };

    // Act
    const { t } = await renderManage(fakeRoomApi({ myDilemma: vi.fn(async () => inReview) }));

    // Assert
    expect(screen.queryByRole('link', { name: t('catalog.playLive') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('catalog.send') })).toBeNull();
  });

  it('should show how a public dilemma is doing in each of its languages', async () => {
    // Arrange
    const published: MyDilemmaResponseDto = {
      ...WALLET,
      visibility: 'public',
      status: 'in-catalog',
      statistics: {
        ...WALLET.statistics,
        byLanguage: [
          { language: 'es', games: 128, answers: 917, likes: 54, topReactions: [] },
          { language: 'fr', games: 7, answers: 30, likes: 2, topReactions: [] },
        ],
      },
    };
    const { t } = await renderManage(fakeRoomApi({ myDilemma: vi.fn(async () => published) }));
    expect(screen.getByText(t('myDilemmas.manage.in-catalog'))).toBeDefined();
    const doing = screen.getByRole('region', { name: t('catalog.doing') });
    expect(doing.textContent).toContain('917');

    // Act
    fireEvent.change(screen.getByRole('combobox', { name: t('myDilemmas.manage.language') }), {
      target: { value: 'fr' },
    });

    // Assert
    expect(doing.textContent).toContain('30');
    expect(doing.textContent).not.toContain('917');
  });

  it('should show how the votes of a public dilemma split, every language together', async () => {
    // Arrange
    const published: MyDilemmaResponseDto = {
      ...WALLET,
      visibility: 'public',
      status: 'in-catalog',
      statistics: {
        ...WALLET.statistics,
        voteSplit: { answers: 40, percentages: [70, 30] },
        byLanguage: [{ language: 'es', games: 9, answers: 40, likes: 3, topReactions: [] }],
      },
    };

    // Act
    const { t } = await renderManage(fakeRoomApi({ myDilemma: vi.fn(async () => published) }));

    // Assert
    const doing = screen.getByRole('region', { name: t('catalog.doing') });
    expect(within(doing).getByText(t('myDilemmas.manage.split'))).toBeDefined();
    expect(within(doing).getByText('70 %')).toBeDefined();
  });
});
