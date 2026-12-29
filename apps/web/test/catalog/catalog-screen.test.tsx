import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type {
  CatalogDilemmaResponseDto,
  ExploreCatalogResponseDto,
  SearchCatalogRequestDto,
} from '@thelever-app/protocol';
import { GAP_MARKER } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { CatalogDilemmaScreen } from '../../src/catalog/catalog-dilemma-screen.tsx';
import { CatalogRoomScreen } from '../../src/catalog/catalog-room-screen.tsx';
import { CatalogScreen } from '../../src/catalog/catalog-screen.tsx';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { rememberPlayed } from '../../src/game/played-dilemmas.ts';
import { HOME_PATH } from '../../src/home-path.ts';
import type { SendDilemma } from '../../src/sent-game/send-screen.tsx';
import { RoomApiError } from '../../src/room/room-api.ts';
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
  it('should tell the room server that the player opened the catalog', async () => {
    // Arrange
    const catalogOpened = vi.fn(async () => {});

    // Act
    await renderAtRoute(<CatalogScreen />, {
      api: fakeRoomApi({ catalogOpened, searchCatalog: vi.fn(async () => page([row(1)])) }),
    });

    // Assert
    expect(await screen.findByText('TestText1')).toBeDefined();
    expect(catalogOpened).toHaveBeenCalledOnce();
  });

  it('should show the shape of the rows while the first page comes', async () => {
    // Act
    await renderAtRoute(<CatalogScreen />, {
      api: fakeRoomApi({ searchCatalog: vi.fn(() => new Promise<never>(() => undefined)) }),
    });

    // Assert
    expect(await screen.findByTestId('catalog-loading')).toBeDefined();
    expect(screen.getByRole('main').getAttribute('aria-busy')).toBe('true');
  });

  it('should list the best rated dilemmas in the language of the device, saying how many there are', async () => {
    // Arrange
    const searchCatalog = vi.fn(async () => page([row(1), row(2)]));

    // Act
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });

    // Assert
    expect(await screen.findByText('TestText1')).toBeDefined();
    expect(searchCatalog).toHaveBeenCalledWith({ language: 'es', order: 'best' });
    expect(screen.getByTestId('catalog-count').textContent).toBe(
      t('catalog.count', { count: 312 }),
    );
    expect(screen.getAllByTestId('catalog-dilemma')[0]!.textContent).toContain(
      'Honestidad · 2 opciones',
    );
  });

  it('should show the most recent first once chosen', async () => {
    // Arrange
    const searchCatalog = vi.fn(async () => page([row(1)]));
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });
    await screen.findByText('TestText1');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.order.best') }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: t('catalog.order.newest') }));

    // Assert
    await waitFor(() =>
      expect(searchCatalog).toHaveBeenLastCalledWith({ language: 'es', order: 'newest' }),
    );
  });

  it('should mark what each dilemma is, and the player’s own ones, which open their page and are not liked', async () => {
    // Arrange
    const searchCatalog = vi.fn(async () =>
      page([
        row(1, { minimumAge: 18, compromising: true }),
        row(2, { own: true, originalId: 'test-original-2' }),
      ]),
    );

    // Act
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });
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
      api: fakeRoomApi({ searchCatalog: vi.fn(async () => page([row(1)])), likeFromCatalog }),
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
        searchCatalog: vi.fn(async () => page([row(1, { liked: 'game' })])),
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
    const searchCatalog = vi.fn(async ({ order }: SearchCatalogRequestDto) =>
      order === 'newest' ? page([]) : page([row(1)]),
    );
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });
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
    const searchCatalog = vi.fn(async ({ after }: SearchCatalogRequestDto) =>
      after === 'test-page-2' ? page([row(2), row(3)]) : page([row(1), row(2)], 'test-page-2'),
    );
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });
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
    const searchCatalog = vi.fn(async ({ after }: SearchCatalogRequestDto) =>
      after === 'test-page-2'
        ? new Promise<never>(() => undefined)
        : page([row(1), row(2)], 'test-page-2'),
    );
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });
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
    const searchCatalog = vi.fn(async () => page(rows));

    // Act
    await renderAtRoute(<CatalogScreen ads={ADS} />, { api: fakeRoomApi({ searchCatalog }) });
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
      api: fakeRoomApi({ searchCatalog: vi.fn(async () => page(rows)) }),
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
    const searchCatalog = vi.fn(async () => ({ dilemmas: [], total: 0, categories: 0 }));
    const { t } = await renderAtRoute(<CatalogScreen />, { api: fakeRoomApi({ searchCatalog }) });

    // Act
    fireEvent.change(screen.getByRole('searchbox', { name: t('catalog.search') }), {
      target: { value: 'zzz' },
    });

    // Assert
    expect(await screen.findByText(t('catalog.emptyTitle', { text: 'zzz' }))).toBeDefined();
  });
});

describe('CatalogScreen filters', () => {
  afterEach(() => localStorage.clear());

  /** The catalog of someone of 18 or over, unless said otherwise, once its first page came. */
  async function renderCatalog({
    searchCatalog = vi.fn(async () => page([row(1)])),
    underEighteen = false,
    at = '/',
  }: {
    readonly searchCatalog?: (
      search: SearchCatalogRequestDto,
    ) => Promise<ExploreCatalogResponseDto>;
    readonly underEighteen?: boolean;
    readonly at?: string | { readonly pathname: string; readonly state: unknown };
  } = {}) {
    const rendered = await renderAtRoute(
      <UnderEighteenProvider underEighteen={underEighteen}>
        <CatalogScreen />
      </UnderEighteenProvider>,
      { api: fakeRoomApi({ searchCatalog }), at },
    );
    await waitFor(() => expect(screen.getByRole('main').getAttribute('aria-busy')).toBe('false'));
    const { t } = rendered;
    const openFilters = async () => {
      fireEvent.click(
        screen.getByRole('button', { name: new RegExp(`^${t('catalog.filters.title')}`) }),
      );
      return within(await screen.findByRole('dialog', { name: t('catalog.filters.title') }));
    };
    return { ...rendered, searchCatalog, openFilters };
  }

  it('should filter by tone, compromising and several categories as they are chosen', async () => {
    // Arrange
    const { t, searchCatalog, openFilters } = await renderCatalog();
    const sheet = await openFilters();
    const compromising = within(
      sheet.getByRole('group', { name: t('catalog.filters.compromising') }),
    );

    // Act
    fireEvent.click(sheet.getByRole('radio', { name: t('ambience.spicy.name') }));
    fireEvent.click(compromising.getByRole('radio', { name: t('catalog.filters.exclude') }));
    fireEvent.click(sheet.getByRole('button', { name: t('categories.loyalty') }));
    fireEvent.click(sheet.getByRole('button', { name: t('categories.honesty') }));

    // Assert
    await waitFor(() =>
      expect(searchCatalog).toHaveBeenLastCalledWith({
        language: 'es',
        order: 'best',
        content: { age: 'adults-only', compromising: 'no' },
        categories: ['honesty', 'loyalty'],
      }),
    );
  });

  it('should send the dilemmas the player played only with the filter that leaves them out', async () => {
    // Arrange
    rememberPlayed(['test-played']);
    const { t, searchCatalog, openFilters } = await renderCatalog();
    const sheet = await openFilters();

    // Act
    fireEvent.click(sheet.getByRole('switch', { name: t('catalog.filters.unplayed') }));

    // Assert
    expect(searchCatalog).toHaveBeenNthCalledWith(1, { language: 'es', order: 'best' });
    await waitFor(() =>
      expect(searchCatalog).toHaveBeenLastCalledWith({
        language: 'es',
        order: 'best',
        playedDilemmaIds: ['test-played'],
      }),
    );
  });

  it('should not offer the tone to someone under 18', async () => {
    // Arrange
    const { t, openFilters } = await renderCatalog({ underEighteen: true });

    // Act
    const sheet = await openFilters();

    // Assert
    expect(sheet.queryByRole('group', { name: t('catalog.filters.tone') })).toBeNull();
    expect(sheet.getByRole('group', { name: t('catalog.filters.compromising') })).toBeDefined();
  });

  it('should say in the sheet how many dilemmas match, and close it to see them', async () => {
    // Arrange
    const { t, openFilters } = await renderCatalog({
      searchCatalog: async ({ categories }) =>
        categories ? { dilemmas: [row(1)], total: 1, categories: 1 } : page([row(1)]),
    });
    const sheet = await openFilters();
    expect(
      sheet.getByRole('button', { name: t('catalog.filters.see', { count: 312 }) }),
    ).toBeDefined();
    expect(sheet.queryByRole('button', { name: t('catalog.filters.clear') })).toBeNull();

    // Act
    fireEvent.click(sheet.getByRole('button', { name: t('categories.honesty') }));
    fireEvent.click(
      await sheet.findByRole('button', { name: t('catalog.filters.see', { count: 1 }) }),
    );

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('should close the menu of the order when the filters open', async () => {
    // Arrange
    const { t, openFilters } = await renderCatalog();
    fireEvent.click(await screen.findByRole('button', { name: t('catalog.order.best') }));

    // Act
    await openFilters();

    // Assert
    expect(screen.queryByRole('menu', { hidden: true })).toBeNull();
  });

  it('should show each filter over the list, and take away the one the player removes', async () => {
    // Arrange
    const { t, searchCatalog, openFilters } = await renderCatalog();
    const sheet = await openFilters();
    fireEvent.click(sheet.getByRole('radio', { name: t('ambience.classic.name') }));
    fireEvent.click(sheet.getByRole('button', { name: t('categories.honesty') }));
    fireEvent.click(sheet.getByRole('button', { name: t('catalog.filters.close') }));
    const applied = within(
      await screen.findByRole('group', { name: t('catalog.filters.applied') }),
    );
    expect(applied.getAllByRole('button').map((filter) => filter.textContent)).toEqual([
      t('ambience.classic.name'),
      t('categories.honesty'),
    ]);

    // Act
    fireEvent.click(
      applied.getByRole('button', {
        name: t('catalog.filters.remove', { filter: t('ambience.classic.name') }),
      }),
    );

    // Assert
    expect(applied.getAllByRole('button')).toEqual([document.activeElement]);
    await waitFor(() =>
      expect(searchCatalog).toHaveBeenLastCalledWith({
        language: 'es',
        order: 'best',
        categories: ['honesty'],
      }),
    );
    expect(
      screen.getByRole('button', { name: new RegExp(`^${t('catalog.filters.title')}`) })
        .textContent,
    ).toBe(`${t('catalog.filters.title')}1`);
  });

  it('should offer to remove the filters when nothing matches them', async () => {
    // Arrange
    const { t, openFilters } = await renderCatalog({
      searchCatalog: async ({ categories }) =>
        categories ? { dilemmas: [], total: 0, categories: 0 } : page([row(1)]),
    });
    const sheet = await openFilters();
    fireEvent.click(sheet.getByRole('button', { name: t('categories.honesty') }));
    fireEvent.click(await sheet.findByRole('button', { name: t('catalog.filters.seeNone') }));
    await screen.findByText(t('catalog.emptyFilter'));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('catalog.filters.clear') }));

    // Assert
    expect(await screen.findByText('TestText1')).toBeDefined();
    expect(screen.queryByRole('group', { name: t('catalog.filters.applied') })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: t('catalog.filters.title') }),
    );
  });

  it('should suggest another word, with no filters to remove, when only the text matches nothing', async () => {
    // Arrange
    const { t } = await renderCatalog({
      searchCatalog: async ({ q }) =>
        q ? { dilemmas: [], total: 0, categories: 0 } : page([row(1)]),
    });

    // Act
    fireEvent.change(screen.getByRole('searchbox', { name: t('catalog.search') }), {
      target: { value: 'zzz' },
    });

    // Assert
    expect(await screen.findByText(t('catalog.emptyText'))).toBeDefined();
    expect(screen.queryByRole('button', { name: t('catalog.filters.clear') })).toBeNull();
  });

  it('should drop the tone kept in the history for someone under 18', async () => {
    // Arrange
    const filters = {
      tone: 'spicy',
      compromising: 'any',
      unplayed: false,
      categories: ['honesty'],
    };

    // Act
    const { searchCatalog } = await renderCatalog({
      underEighteen: true,
      at: { pathname: '/', state: { catalog: { order: 'best', text: '', filters } } },
    });

    // Assert
    expect(searchCatalog).toHaveBeenCalledWith({
      language: 'es',
      order: 'best',
      categories: ['honesty'],
    });
  });

  it('should keep the search in its entry of the history, for coming back from a dilemma', async () => {
    // Arrange
    const first = await renderCatalog();
    const { t } = first;
    const sheet = await first.openFilters();
    fireEvent.click(sheet.getByRole('button', { name: t('categories.honesty') }));
    fireEvent.click(sheet.getByRole('button', { name: t('catalog.filters.close') }));
    fireEvent.click(await screen.findByRole('button', { name: t('catalog.order.best') }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: t('catalog.order.newest') }));
    fireEvent.change(screen.getByRole('searchbox', { name: t('catalog.search') }), {
      target: { value: 'tren' },
    });
    await waitFor(() => expect(JSON.stringify(first.locationState())).toContain('tren'));
    const state = first.locationState();
    first.unmount();

    // Act
    const { searchCatalog, navigationType } = await renderCatalog({
      at: { pathname: '/', state },
    });

    // Assert
    expect(navigationType()).toBe('POP');
    expect(searchCatalog).toHaveBeenCalledTimes(1);
    expect(searchCatalog).toHaveBeenCalledWith({
      language: 'es',
      order: 'newest',
      q: 'tren',
      categories: ['honesty'],
    });
  });
});

describe('CatalogDilemmaScreen', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  it('should share the dilemma with its question, the gap in words, and its link in its language', async () => {
    // Arrange
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    const detail: CatalogDilemmaResponseDto = {
      ...DETAIL,
      text: `¿Delatas a ${GAP_MARKER}?`,
      hasGap: true,
      language: 'en',
    };
    const { t } = await renderAtRoute(<CatalogDilemmaScreen />, {
      api: fakeRoomApi({ catalogDilemma: vi.fn(async () => detail) }),
      at: `/catalog/${detail.publicId}`,
      path: '/catalog/:publicId',
    });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('shareDilemma.button') }));

    // Assert
    expect(share).toHaveBeenCalledWith({
      title: 'TheLever',
      text: `¿Delatas a ${t('voteAlone.someoneInYourGroup')}?`,
      url: `${window.location.origin}/en/d/test-public-1?ref=dilemma`,
    });
  });

  it.each([
    ['for adults', { minimumAge: 18 as const }],
    ['compromising', { compromising: true }],
  ])('should share a dilemma %s too, with its question and its link', async (_, what) => {
    // Arrange
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    const { t } = await renderDetail({ ...DETAIL, ...what });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('shareDilemma.button') }));

    // Assert
    expect(share).toHaveBeenCalledWith({
      title: 'TheLever',
      text: DETAIL.text,
      url: `${window.location.origin}/${DETAIL.language}/d/${DETAIL.publicId}?ref=dilemma`,
    });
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

  it('should lead to the catalog from a dilemma that is gone, also who came by its link with the home before', async () => {
    // Arrange
    window.history.replaceState({ idx: 1 }, '');
    window.sessionStorage.setItem('thelever.historyPaths', JSON.stringify({ 0: HOME_PATH }));
    onTestFinished(() => {
      window.history.replaceState(null, '');
      window.sessionStorage.clear();
    });
    const catalogDilemma = vi.fn(() => Promise.reject(new RoomApiError('dilemma-not-found')));
    const { t, location, navigationType } = await renderAtRoute(<CatalogDilemmaScreen />, {
      api: fakeRoomApi({ catalogDilemma }),
      at: '/catalog/test-gone',
      path: '/catalog/:publicId',
    });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('catalog.notFound.action') }));

    // Assert
    await waitFor(() => expect(location()).toBe('/catalog'));
    expect(navigationType()).toBe('REPLACE');
  });

  it('should tell a player under 18 that the dilemma is only for adults, without showing it', async () => {
    // Arrange
    const catalogDilemma = vi.fn(() => Promise.reject(new RoomApiError('dilemma-only-for-adults')));

    // Act
    const { t } = await renderAtRoute(<CatalogDilemmaScreen />, {
      api: fakeRoomApi({ catalogDilemma }),
      at: '/catalog/test-public-1',
      path: '/catalog/:publicId',
    });

    // Assert
    expect(await screen.findByText(t('joinRefusal.dilemma-only-for-adults.title'))).toBeDefined();
    expect(screen.queryByTestId('catalog-detail')).toBeNull();
    expect(screen.queryByRole('button', { name: t('shareDilemma.button') })).toBeNull();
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
