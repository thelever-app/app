import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { YourLeaguesResponseDto } from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { HomeScreen } from '../../src/screens/home-screen.tsx';
import { dailyDilemma } from '../league/league-fixtures.ts';
import { fakeSession } from '../support/account.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

type YourLeague = YourLeaguesResponseDto['leagues'][number];

/** «Los del insti» plays the classic dilemma, and the device has not answered it today. */
function yourLeague(overrides: Partial<YourLeague> = {}): YourLeague {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    dailyDilemmas: ['classic'],
    today: [{ ambience: 'classic', answered: false, missing: 3, toPredict: [] }],
    endsAt: null,
    revealReady: false,
    week: { position: 1, points: 0, closed: false },
    resting: false,
    ...overrides,
  };
}

/** «Familia» plays both: the classic one is answered, and Pablo came in to predict in the spicy one. */
const FAMILY = yourLeague({
  leagueId: 'league-2',
  name: 'Familia',
  dailyDilemmas: ['classic', 'spicy'],
  today: [
    { ambience: 'classic', answered: true, missing: 2, toPredict: [] },
    { ambience: 'spicy', answered: true, missing: 1, toPredict: ['Pablo'] },
  ],
});

const SPICY = dailyDilemma({
  ambience: 'spicy',
  dilemmaId: 'daily-spicy',
  text: '¿Más años de vida o mejor sexo?',
});

describe('HomeScreen', () => {
  it('should open «Nueva partida» on an address of its own', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('home.playLive') }));

    // Assert
    expect(location()).toBe('/app/new');
  });

  it('should take the player to send a game to the group', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('home.sendToGroup') }));

    // Assert
    expect(location()).toBe('/send');
  });

  it('should lead to the catalog from «Dilemas», saying how many dilemmas it has', async () => {
    // Arrange
    const exploreCatalog = vi.fn(async () => ({ dilemmas: [], total: 312, categories: 7 }));

    // Act
    const { t, location } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({ exploreCatalog }),
    });
    const row = await screen.findByRole('link', { name: new RegExp(t('home.exploreDilemmas')) });
    await waitFor(() =>
      expect(row.textContent).toContain(
        t('home.catalogSize', { dilemmas: t('home.dilemmaCount', { count: 312 }), count: 7 }),
      ),
    );
    fireEvent.click(row);

    // Assert
    expect(location()).toBe('/catalog');
  });

  it('should offer «Mis dilemas» with how many the player has, marked while one is rejected', async () => {
    // Arrange
    const mine = (dilemmaId: string, status: 'private' | 'rejected') => ({
      dilemmaId,
      visibility: 'private' as const,
      language: 'es' as const,
      text: dilemmaId,
      status,
      changesInReview: false,
      category: 'honesty' as const,
      tags: [],
      minimumAge: 16 as const,
      compromising: false,
      hasGap: false,
      figures: null,
    });
    const myDilemmas = vi.fn(async () => ({
      blocked: null,
      dilemmas: [mine('test-1', 'private'), mine('test-2', 'rejected')],
    }));

    // Act
    const { t, location } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({ myDilemmas }),
      account: { session: fakeSession({ email: vi.fn(async () => 'ana@example.com') }) },
    });
    const row = await screen.findByRole('link', { name: new RegExp(t('home.myDilemmas')) });
    expect(row.textContent).toContain(t('home.dilemmaCount', { count: 2 }));
    expect(within(row).getByRole('img', { name: t('home.needsYou') })).toBeDefined();
    fireEvent.click(row);

    // Assert
    expect(location()).toBe('/my-dilemmas');
  });

  it('should not offer «Mis dilemas» to a player without dilemmas', async () => {
    // Arrange
    const myDilemmas = vi.fn(async () => ({ blocked: null, dilemmas: [] }));

    // Act
    const { t } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({ myDilemmas }),
      account: { session: fakeSession({ email: vi.fn(async () => 'ana@example.com') }) },
    });
    await waitFor(() => expect(myDilemmas).toHaveBeenCalled());

    // Assert
    expect(screen.queryByRole('link', { name: new RegExp(t('home.myDilemmas')) })).toBeNull();
    expect(
      screen.getByRole('link', { name: new RegExp(t('home.createDilemmaHint')) }),
    ).toBeDefined();
  });

  it('should ask a player without an account to sign in to create a dilemma', async () => {
    // Act
    const { t, location } = await renderAtRoute(<HomeScreen />);
    fireEvent.click(
      screen.getByRole('link', { name: new RegExp(t('home.createDilemmaNeedsAccount')) }),
    );

    // Assert
    expect(screen.queryByRole('link', { name: new RegExp(t('home.myDilemmas')) })).toBeNull();
    expect(location()).toBe('/sign-in');
  });

  it('should offer the two ways to play under «Con tu grupo», each saying how it is played', async () => {
    // Act
    const { t } = await renderAtRoute(<HomeScreen />);

    // Assert
    const group = screen.getByRole('region', { name: t('home.withYourGroup') });
    const describedBy = (button: HTMLElement) =>
      document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent;
    const [live, send] = within(group).getAllByRole('button');
    expect(live!.textContent).toContain(t('home.playLive'));
    expect(describedBy(live!)).toBe(t('home.playLiveHint'));
    expect(send!.textContent).toContain(t('home.sendToGroup'));
    expect(describedBy(send!)).toBe(t('home.sendToGroupHint'));
  });

  it('should show a new player the two blocks, without sent games nor leagues, and a way to create one', async () => {
    // Act
    const { t } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] }),
    });

    // Assert
    expect(await screen.findByTestId('daily-dilemma')).toBeDefined();
    expect(screen.getByRole('heading', { name: t('daily.title') })).toBeDefined();
    expect(screen.queryByRole('region', { name: t('home.yourGames.title') })).toBeNull();
    expect(screen.getByRole('heading', { name: t('daily.yourLeagues') })).toBeDefined();
    expect(screen.queryByTestId('your-league')).toBeNull();
    expect(screen.getByRole('link', { name: t('daily.createLeague') }).getAttribute('href')).toBe(
      '/leagues/new?ambience=classic',
    );
    expect(screen.getByRole('link', { name: t('daily.vote') }).getAttribute('href')).toBe(
      '/daily/classic',
    );
    expect(screen.queryByRole('link', { name: 'Explorar los dilemas' })).toBeNull();
  });

  it('should show someone under 18 the classic dilemma alone, without tabs nor the support card', async () => {
    // Act
    const { t } = await renderAtRoute(
      <UnderEighteenProvider underEighteen>
        <HomeScreen />
      </UnderEighteenProvider>,
      {
        api: fakeRoomApi({
          dailyDilemmas: async () => [dailyDilemma()],
          yourLeagues: async () => [yourLeague()],
        }),
      },
    );

    // Assert
    const card = await screen.findByTestId('daily-dilemma');
    expect(card.dataset.ambience).toBe('classic');
    expect(screen.queryByRole('tablist')).toBeNull();
    expect((await screen.findByTestId('your-league')).textContent).toContain(
      'Juega el Clásico · faltan 3',
    );
    expect(screen.queryByRole('complementary', { name: t('donations.card.title') })).toBeNull();
  });

  it.each([
    ['the daily dilemmas cannot be asked for', () => Promise.reject(new Error('offline')), 'Algo'],
    ['there is no daily dilemma today', async () => [], 'Hoy no hay dilema del día.'],
  ])('should still show the leagues when %s', async (_, dailyDilemmas, line) => {
    // Act
    const { t } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({ dailyDilemmas, yourLeagues: async () => [yourLeague()] }),
    });

    // Assert
    const league = await screen.findByTestId('your-league');
    expect(league.getAttribute('href')).toBe('/league/league-1');
    expect(screen.getByRole('link', { name: t('daily.createLeague') })).toBeDefined();
    expect(screen.queryByTestId('daily-dilemma')).toBeNull();
    expect(
      screen.getByRole('heading', { name: t('daily.title') }).parentElement!.textContent,
    ).toContain(line);
  });

  it('should switch only the question with the tab, each league in one row for its whole day', async () => {
    // Arrange
    const { t } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [dailyDilemma(), SPICY],
        yourLeagues: async () => [yourLeague(), FAMILY],
      }),
    });
    const card = await screen.findByTestId('daily-dilemma');
    await screen.findAllByTestId('your-league');
    const before = screen.getAllByTestId('your-league').map((row) => row.getAttribute('href'));

    // Act
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(`^${t('daily.tabs.spicy')}`) }));

    // Assert
    expect(before).toEqual(['/league/league-1', '/league/league-2']);
    expect(card.dataset.ambience).toBe('spicy');
    expect(within(card).getByText('¿Más años de vida o mejor sexo?')).toBeDefined();
    expect(within(card).getByTestId('adults-badge')).toBeDefined();
    const [insti, family] = screen.getAllByTestId('your-league');
    expect(insti!.getAttribute('href')).toBe('/league/league-1');
    expect(family!.getAttribute('href')).toBe('/league/league-2');
    expect(family!.textContent).toContain('Predice a Pablo');
    expect(family!.textContent).toContain(
      'Juega el Clásico y el Picante · Pablo también juega hoy',
    );
    expect(screen.getByRole('link', { name: t('daily.createLeague') }).getAttribute('href')).toBe(
      '/leagues/new?ambience=spicy',
    );
  });

  it('should list the sent games under the ways to play', async () => {
    // Act
    const { t } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({
        yourSentGames: vi.fn(async () => ({
          sentGames: [
            {
              sentGameId: 'test-ana',
              name: null,
              sender: {
                nickname: 'Ana',
                avatar: {
                  face: 'face-01' as const,
                  hair: 'hair-01' as const,
                  color: 'turquoise' as const,
                },
              },
              state: 'your-turn' as const,
              dilemmaCount: 5,
              dilemmasLeft: 3,
              waitingFor: [],
              finishedCount: 0,
              memberCount: 4,
              deadlineAt: new Date(Date.now() + 3_600_000).toISOString(),
            },
          ],
          serverTime: new Date().toISOString(),
        })),
      }),
    });

    // Assert
    const sent = await screen.findByRole('region', { name: t('home.yourGames.title') });
    const group = screen.getByRole('region', { name: t('home.withYourGroup') });
    expect(group.contains(sent)).toBe(true);
    expect(within(sent).getByRole('link').textContent).toContain('Te toca responder');
  });

  it('should show one notice at most: the support card, where the app cannot be installed', async () => {
    // Act
    const { t } = await renderAtRoute(
      <UnderEighteenProvider underEighteen={false}>
        <HomeScreen />
      </UnderEighteenProvider>,
    );

    // Assert
    expect(screen.getAllByRole('complementary')).toHaveLength(1);
    expect(screen.getByRole('complementary', { name: t('donations.card.title') })).toBeDefined();
  });

  it('should take the player to the settings from the header', async () => {
    // Arrange
    const { t, location } = await renderAtRoute(<HomeScreen />);

    // Act
    fireEvent.click(screen.getByRole('link', { name: t('appSettings.open') }));

    // Assert
    expect(location()).toBe('/settings');
  });

  it('should show La Palanca in the logo, which stays in the app', async () => {
    // Arrange
    // The public web opens the app with the language of its page.
    const { location, navigationType } = await renderAtRoute(<HomeScreen />, {
      at: '/app?lang=en',
    });
    const logo = screen.getByRole('link', { name: 'TheLever.app' });

    // Act
    fireEvent.click(logo);

    // Assert
    expect(logo.getAttribute('href')).toBe('/app');
    expect(location()).toBe('/app');
    // Going back leaves the app at once, as before touching it.
    expect(navigationType()).toBe('REPLACE');
    expect(logo.querySelector('img')).not.toBeNull();
  });

  it('should offer to sign in from the header, only without an account', async () => {
    // Arrange
    const { location, locationState } = await renderAtRoute(<HomeScreen />, { at: '/app' });

    // Act
    fireEvent.click(screen.getByRole('link', { name: 'Entrar' }));

    // Assert
    expect(location()).toBe('/sign-in');
    expect(locationState()).toEqual({ returnTo: '/app' });
  });

  it('should not offer to sign in with an account', async () => {
    // Act
    await renderAtRoute(<HomeScreen />, {
      account: { session: fakeSession({ email: vi.fn(async () => 'ana@example.com') }) },
    });

    // Assert
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull());
  });
});
