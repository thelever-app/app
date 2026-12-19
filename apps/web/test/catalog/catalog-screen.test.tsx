import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { CatalogDilemmaResponseDto, ExploreCatalogResponseDto } from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import { CatalogDilemmaScreen } from '../../src/catalog/catalog-dilemma-screen.tsx';
import { CatalogRoomScreen } from '../../src/catalog/catalog-room-screen.tsx';
import { CatalogScreen } from '../../src/catalog/catalog-screen.tsx';
import type { SendDilemma } from '../../src/sent-game/send-screen.tsx';
import { type CatalogQuery, RoomApiError } from '../../src/room/room-api.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

type Row = ExploreCatalogResponseDto['dilemmas'][number];

function row(number: number, overrides: Partial<Row> = {}): Row {
  return {
    dilemmaId: `test-dilemma-${number}`,
    originalId: `test-dilemma-${number}`,
    publicId: `test-public-${number}`,
    text: `TestText${number}`,
    category: 'honesty',
    tags: ['familia'],
    minimumAge: 16,
    compromising: false,
    hasGap: false,
    optionCount: 2,
    own: false,
    liked: null,
    ...overrides,
  };
}

function page(rows: readonly Row[], next?: string): ExploreCatalogResponseDto {
  return { dilemmas: [...rows], total: 312, categories: 7, ...(next && { next }) };
}

/** The trolley as its detail shows it: two options, of the curation team. */
const DETAIL: CatalogDilemmaResponseDto = {
  dilemmaId: 'test-dilemma-1',
  publicId: 'test-public-1',
  language: 'es',
  text: 'TestText1',
  options: [
    { optionId: 'test-a', text: 'TestOptionA' },
    { optionId: 'test-b', text: 'TestOptionB' },
  ],
  category: 'life-and-death',
  tags: ['tranvía'],
  minimumAge: 16,
  compromising: false,
  hasGap: false,
  status: 'in-catalog',
  own: false,
  byTheCurationTeam: true,
  liked: null,
  statistics: {
    games: 1204,
    answers: 6871,
    likes: 388,
    topReactions: [{ reaction: '🤔', count: 9 }],
  },
};

const ADS = { client: 'ca-pub-123', slot: '456' };

describe('CatalogScreen', () => {
  it('should show the shape of the rows while the first page comes', async () => {
    // Act
    await renderAtRoute(<CatalogScreen />, {
      api: fakeRoomApi({ exploreCatalog: vi.fn(() => new Promise<never>(() => undefined)) }),
    });

    // Assert
    expect(await screen.findByTestId('catalog-loading')).toBeDefined();
    expect(screen.getByRole('main').getAttribute('aria-busy')).toBe('true');
  });

  it('should list the best rated dilemmas in the language of the device, saying how many there are', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async () => page([row(1), row(2)]));

    // Act
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });

    // Assert
    expect(await screen.findByText('TestText1')).toBeDefined();
    expect(exploreCatalog).toHaveBeenCalledWith({
      language: 'es',
      order: 'best',
      q: undefined,
      categories: undefined,
      after: undefined,
    });
    expect(screen.getByTestId('catalog-count').textContent).toBe(
      t('catalog.count', { count: 312 }),
    );
    expect(screen.getAllByTestId('catalog-dilemma')[0]!.textContent).toContain(
      'Honestidad · 2 opciones',
    );
  });

  it('should search by category, and show the newest first once chosen', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async () => page([row(1)]));
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });
    await screen.findByText('TestText1');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('categories.loyalty') }));
    await waitFor(() =>
      expect(exploreCatalog).toHaveBeenLastCalledWith(
        expect.objectContaining({ categories: ['loyalty'] }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: t('catalog.order.best') }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: t('catalog.order.newest') }));

    // Assert
    await waitFor(() =>
      expect(exploreCatalog).toHaveBeenLastCalledWith(
        expect.objectContaining({ order: 'newest', categories: ['loyalty'] }),
      ),
    );
  });

  it('should mark what each dilemma is, and the player’s own ones, which open their page and are not liked', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async () =>
      page([
        row(1, { minimumAge: 18, compromising: true }),
        row(2, { own: true, originalId: 'test-original-2' }),
      ]),
    );

    // Act
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });
    await screen.findByText('TestText1');
    const [first, own] = screen.getAllByTestId('catalog-dilemma');

    // Assert
    expect(first!.textContent).toContain(t('pickDilemmas.adultsOnly'));
    expect(first!.textContent).toContain(t('pickDilemmas.compromising'));
    expect(within(first!).getByRole('button', { name: t('catalog.like') })).toBeDefined();
    expect(own!.textContent).toContain(t('catalog.own'));
    expect(within(own!).queryByRole('button', { name: t('catalog.like') })).toBeNull();
    expect(within(own!).getByRole('link').getAttribute('href')).toBe(
      '/my-dilemmas/test-original-2',
    );
  });

  it('should like a dilemma from its row, and take the like back', async () => {
    // Arrange
    const likeFromCatalog = vi.fn(async () => undefined);
    const { t } = await renderAtRoute(<CatalogScreen />, {
      api: fakeRoomApi({ exploreCatalog: vi.fn(async () => page([row(1)])), likeFromCatalog }),
    });
    const like = await screen.findByRole('button', { name: t('catalog.like') });

    // Act
    fireEvent.click(like);
    fireEvent.click(like);

    // Assert
    expect(likeFromCatalog.mock.calls).toEqual([
      ['test-dilemma-1', true],
      ['test-dilemma-1', false],
    ]);
    expect(like.getAttribute('aria-pressed')).toBe('false');
  });

  it('should keep the like given in a game pressed, with no way to take it back here', async () => {
    // Arrange
    const likeFromCatalog = vi.fn(async () => undefined);
    const { t } = await renderAtRoute(<CatalogScreen />, {
      api: fakeRoomApi({
        exploreCatalog: vi.fn(async () => page([row(1, { liked: 'game' })])),
        likeFromCatalog,
      }),
    });
    const like = await screen.findByRole('button', { name: t('catalog.like') });

    // Act
    fireEvent.click(like);

    // Assert
    expect(like.getAttribute('aria-pressed')).toBe('true');
    expect(like.hasAttribute('disabled')).toBe(true);
    expect(likeFromCatalog).not.toHaveBeenCalled();
  });

  it('should let the player change the order when it shows nothing', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async ({ order }: CatalogQuery) =>
      order === 'newest' ? page([]) : page([row(1)]),
    );
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });
    await screen.findByText('TestText1');
    fireEvent.click(screen.getByRole('button', { name: t('catalog.order.best') }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: t('catalog.order.newest') }));
    await screen.findByText(t('catalog.emptyFilter'));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.order.newest') }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: t('catalog.order.best') }));

    // Assert
    expect(await screen.findByText('TestText1')).toBeDefined();
  });

  it('should not show twice a dilemma that moved down to the next page', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async ({ after }: CatalogQuery) =>
      after === 'test-page-2' ? page([row(2), row(3)]) : page([row(1), row(2)], 'test-page-2'),
    );
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });
    await screen.findByText('TestText1');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('pickDilemmas.more') }));

    // Assert
    await screen.findByText('TestText3');
    expect(screen.getAllByTestId('catalog-dilemma').map((item) => item.textContent)).toEqual([
      expect.stringContaining('TestText1'),
      expect.stringContaining('TestText2'),
      expect.stringContaining('TestText3'),
    ]);
  });

  it('should turn a wheel on «Más dilemas» while the next page comes', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async ({ after }: CatalogQuery) =>
      after === 'test-page-2'
        ? new Promise<never>(() => undefined)
        : page([row(1), row(2)], 'test-page-2'),
    );
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });
    await screen.findByText('TestText1');
    const more = screen.getByRole('button', { name: t('pickDilemmas.more') });

    // Act
    fireEvent.click(more);

    // Assert
    await waitFor(() => expect(more.hasAttribute('disabled')).toBe(true));
    expect(more.querySelector('[class*="spin"]')).not.toBeNull();
  });

  it('should show a banner after every 8 of the best rated, never after the last one', async () => {
    // Arrange
    const rows = Array.from({ length: 16 }, (_, at) => row(at + 1));
    const exploreCatalog = vi.fn(async () => page(rows));

    // Act
    await renderAtRoute(<CatalogScreen ads={ADS} />, { api: fakeRoomApi({ exploreCatalog }) });
    await screen.findByText('TestText16');

    // Assert
    const items = [...screen.getByRole('list').children];
    expect(items.map((item) => item.getAttribute('data-testid'))).toEqual([
      ...Array<string>(8).fill('catalog-dilemma'),
      'catalog-ad',
      ...Array<string>(8).fill('catalog-dilemma'),
    ]);
  });

  it('should show no banner among the newest', async () => {
    // Arrange
    const rows = Array.from({ length: 9 }, (_, at) => row(at + 1));
    const { t } = await renderAtRoute(<CatalogScreen ads={ADS} />, {
      api: fakeRoomApi({ exploreCatalog: vi.fn(async () => page(rows)) }),
    });
    await screen.findByText('TestText9');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.order.best') }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: t('catalog.order.newest') }));

    // Assert
    await waitFor(() => expect(screen.queryAllByTestId('catalog-ad')).toHaveLength(0));
  });

  it('should say nothing matches what the player typed', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async () => ({ dilemmas: [], total: 0, categories: 0 }));
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ exploreCatalog }) });

    // Act
    fireEvent.change(screen.getByRole('searchbox', { name: t('catalog.search') }), {
      target: { value: 'zzz' },
    });

    // Assert
    expect(await screen.findByText(t('catalog.emptyTitle', { text: 'zzz' }))).toBeDefined();
  });
});

describe('CatalogDilemmaScreen', () => {
  async function renderDetail(detail: CatalogDilemmaResponseDto = DETAIL, overrides = {}) {
    const rendered = await renderAtRoute(<CatalogDilemmaScreen />, {
      api: fakeRoomApi({ catalogDilemma: vi.fn(async () => detail), ...overrides }),
      at: `/catalog/${detail.publicId}`,
      path: '/catalog/:publicId',
    });
    await screen.findByRole('heading', { name: detail.text });
    return rendered;
  }

  it('should show the shape of the dilemma while it comes', async () => {
    // Act
    await renderAtRoute(<CatalogDilemmaScreen />, {
      api: fakeRoomApi({ catalogDilemma: vi.fn(() => new Promise<never>(() => undefined)) }),
      at: `/catalog/${DETAIL.publicId}`,
      path: '/catalog/:publicId',
    });

    // Assert
    expect(screen.getByTestId('catalog-loading')).toBeDefined();
    expect(screen.getByRole('main').getAttribute('aria-busy')).toBe('true');
  });

  it('should show how it is doing in every language, but never how people voted it', async () => {
    // Act
    const { t } = await renderDetail();

    // Assert
    const detail = screen.getByTestId('catalog-detail');
    expect(detail.textContent).toContain(`Vida y muerte · 2 opciones · ${t('catalog.byTheTeam')}`);
    expect(detail.textContent).toContain('1204');
    expect(detail.textContent).toContain('6871');
    expect(detail.textContent).toContain('388');
    expect(detail.textContent).toContain('🤔');
    expect(screen.getByText(t('catalog.noSplit'))).toBeDefined();
    expect(detail.textContent).not.toContain('%');
  });

  it('should offer playing it live, sending it to the group and voting it alone', async () => {
    // Act
    const { t } = await renderDetail();

    // Assert
    expect(screen.getByRole('link', { name: t('catalog.playLive') }).getAttribute('href')).toBe(
      '/catalog/test-public-1/new',
    );
    expect(screen.getByRole('link', { name: t('catalog.voteAlone') }).getAttribute('href')).toBe(
      '/vote/test-public-1?from=catalog',
    );
    expect(screen.getByRole('link', { name: t('catalog.illegalContent') })).toBeDefined();
  });

  it('should not offer voting alone a dilemma with the gap', async () => {
    // Act
    const { t } = await renderDetail({ ...DETAIL, hasGap: true });

    // Assert
    expect(screen.queryByRole('link', { name: t('catalog.voteAlone') })).toBeNull();
    expect(screen.getByText(t('catalog.noSplitGap'))).toBeDefined();
  });

  it('should send a compromising dilemma to the group in an ambience with no filters, in its language', async () => {
    // Arrange
    const { t, location, locationState } = await renderDetail({
      ...DETAIL,
      compromising: true,
      language: 'en',
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.send') }));

    // Assert
    expect(location()).toBe('/send');
    expect(locationState()).toEqual({
      ambience: 'classic-no-filter',
      dilemma: { dilemmaId: 'test-dilemma-1', text: 'TestText1', from: 'catalog', language: 'en' },
    } satisfies SendDilemma);
  });

  it('should like it, adding the like to its figures', async () => {
    // Arrange
    const likeFromCatalog = vi.fn(async () => undefined);
    const { t } = await renderDetail(DETAIL, { likeFromCatalog });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.like') }));

    // Assert
    expect(likeFromCatalog).toHaveBeenCalledWith('test-dilemma-1', true);
    expect(screen.getByTestId('catalog-detail').textContent).toContain('389');
  });

  it('should keep the like given in a game pressed, with no way to take it back here', async () => {
    // Arrange
    const likeFromCatalog = vi.fn(async () => undefined);
    const { t } = await renderDetail({ ...DETAIL, liked: 'game' }, { likeFromCatalog });
    const like = screen.getByRole('button', { name: t('catalog.like') });

    // Act
    fireEvent.click(like);

    // Assert
    expect(like.getAttribute('aria-pressed')).toBe('true');
    expect(like.hasAttribute('disabled')).toBe(true);
    expect(likeFromCatalog).not.toHaveBeenCalled();
    expect(screen.getByTestId('catalog-detail').textContent).toContain('388');
  });

  it('should report it with the language it was read in, and thank the player', async () => {
    // Arrange
    const reportFromCatalog = vi.fn(async () => undefined);
    const { t } = await renderDetail(DETAIL, { reportFromCatalog });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.report') }));
    fireEvent.click(await screen.findByRole('radio', { name: t('report.reasons.offensive') }));
    fireEvent.click(screen.getByRole('button', { name: t('report.send') }));

    // Assert
    await waitFor(() =>
      expect(reportFromCatalog).toHaveBeenCalledWith('test-dilemma-1', {
        reason: 'offensive',
        language: 'es',
      }),
    );
    expect(await screen.findByText(t('reportSent.thanks'))).toBeDefined();
  });

  it('should say the dilemma is gone when the catalog no longer shows it', async () => {
    // Arrange
    const catalogDilemma = vi.fn(() => Promise.reject(new RoomApiError('dilemma-not-found')));

    // Act
    const { t } = await renderAtRoute(<CatalogDilemmaScreen />, {
      api: fakeRoomApi({ catalogDilemma }),
      at: '/catalog/test-gone',
      path: '/catalog/:publicId',
    });

    // Assert
    expect(await screen.findByText(t('catalog.notFound.title'))).toBeDefined();
  });
});

describe('CatalogRoomScreen', () => {
  it('should show the shape of the form while the dilemma comes', async () => {
    // Act
    const { t } = await renderAtRoute(<CatalogRoomScreen />, {
      api: fakeRoomApi({ catalogDilemma: vi.fn(() => new Promise<never>(() => undefined)) }),
      at: '/catalog/test-public-1/new',
      path: '/catalog/:publicId/new',
    });

    // Assert
    expect(screen.getByRole('status', { name: t('playDilemma.loading') })).toBeDefined();
  });

  it('should create the room with a compromising dilemma only with no filters', async () => {
    // Arrange
    const createRoom = vi.fn(async () => ({ roomId: 'test-room', code: 'K7M2Q', playerId: 'h' }));
    const { t } = await renderAtRoute(<CatalogRoomScreen />, {
      api: fakeRoomApi({
        catalogDilemma: vi.fn(async () => ({ ...DETAIL, compromising: true })),
        createRoom,
      }),
      at: '/catalog/test-public-1/new',
      path: '/catalog/:publicId/new',
    });
    await screen.findByTestId('first-dilemma');

    // Act
    fireEvent.change(screen.getByRole('textbox', { name: t('createRoom.nickname') }), {
      target: { value: 'Ana' },
    });
    fireEvent.click(
      screen.getByRole('radio', { name: new RegExp(`^${t('ambience.classic.name')}`) }),
    );
    fireEvent.click(screen.getByRole('button', { name: t('createRoom.submit') }));

    // Assert
    await waitFor(() =>
      expect(createRoom).toHaveBeenCalledWith(
        expect.objectContaining({
          ambience: 'classic-no-filter',
          firstRoundDilemmaId: 'test-dilemma-1',
          dilemmaLanguage: 'es',
        }),
      ),
    );
  });
});
