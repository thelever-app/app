import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { YourLeaguesResponseDto } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DailyDilemmas } from '../../src/daily/daily-dilemmas.tsx';
import { DailyScreen } from '../../src/daily/daily-screen.tsx';
import { today } from '../../src/daily/device-day.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { phoneThatSharesCards } from '../support/shared-card.ts';
import { dailyDilemma } from '../league/league-fixtures.ts';

vi.mock('../../src/results/draw-card.ts', async (original) => ({
  ...(await original<typeof import('../../src/results/draw-card.ts')>()),
  drawCard: vi.fn(() => Promise.resolve()),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const WORLD_SHOWN = {
  shown: true as const,
  answers: 2418,
  options: [
    { optionId: 'lie', percentage: 63 },
    { optionId: 'truth', percentage: 37 },
  ],
  yours: { percentage: 63, points: 77 },
};

type YourLeague = YourLeaguesResponseDto['leagues'][number];

/** «Los del insti» plays the classic dilemma: today, what is waiting in it. */
function yourLeague(
  overrides: Partial<YourLeague> = {},
  waiting: Partial<YourLeague['today'][number]> = {},
): YourLeague {
  return {
    leagueId: 'league-1',
    name: 'Los del insti',
    dailyDilemmas: ['classic'],
    today: [{ ambience: 'classic', answered: false, missing: 3, toPredict: [], ...waiting }],
    endsAt: null,
    revealReady: false,
    week: { position: 1, points: 0, closed: false },
    resting: false,
    ...overrides,
  };
}

/** 40 % for the lie, 60 % for the truth. */
const PREDICTION = [
  { optionId: 'lie', share: 40 },
  { optionId: 'truth', share: 60 },
];

describe('DailyDilemmas, on the home', () => {
  it('should be busy until your leagues arrive, after the dilemmas', async () => {
    // Arrange
    let arrive: (leagues: YourLeague[]) => void = () => undefined;
    const yourLeagues = vi.fn(
      () =>
        new Promise<YourLeague[]>((resolve) => {
          arrive = resolve;
        }),
    );
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()], yourLeagues }),
    });
    const block = screen.getByRole('region', { name: 'Dilema del día' });
    await screen.findByTestId('daily-dilemma');
    expect(block.getAttribute('aria-busy')).toBe('true');

    // Act
    arrive([yourLeague()]);

    // Assert
    await waitFor(() => expect(block.getAttribute('aria-busy')).toBe('false'));
    expect(screen.getAllByTestId('your-league')).toHaveLength(1);
  });

  it('should show the classic dilemma with a tab for the spicy one, and each league at the dilemma of its day that asks for the player', async () => {
    // Arrange
    const dailyDilemmas = vi.fn(async () => [
      dailyDilemma(),
      dailyDilemma({ ambience: 'spicy', dilemmaId: 'daily-spicy' }),
    ]);
    const yourLeagues = vi.fn(async () => [
      yourLeague(),
      yourLeague({
        leagueId: 'league-2',
        name: 'Familia',
        dailyDilemmas: ['classic', 'spicy'],
        today: [
          { ambience: 'classic', answered: true, missing: 2, toPredict: [] },
          { ambience: 'spicy', answered: true, missing: 1, toPredict: ['Pablo'] },
        ],
      }),
    ]);

    // Act
    await renderAtRoute(<DailyDilemmas />, { api: fakeRoomApi({ dailyDilemmas, yourLeagues }) });

    // Assert
    const card = await screen.findByTestId('daily-dilemma');
    expect(card.dataset.ambience).toBe('classic');
    const tabs = within(card).getAllByRole('tab');
    expect(tabs.map(({ dataset }) => dataset.ambience)).toEqual(['classic', 'spicy']);
    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    await waitFor(() => expect(screen.getAllByTestId('your-league')).toHaveLength(2));
    const [league, family] = screen.getAllByTestId('your-league');
    expect(league!.textContent).toContain('Te toca responder');
    expect(league!.textContent).toContain('Juega el Clásico · faltan 3');
    expect(league!.dataset.yourTurn).toBe('true');
    expect(league!.getAttribute('href')).toBe('/league/league-1');
    expect(family!.textContent).toContain('Predice a Pablo');
    expect(family!.textContent).toContain(
      'Juega el Clásico y el Picante · Pablo también juega hoy',
    );
    expect(family!.getAttribute('href')).toBe('/league/league-2');
    expect(family!.dataset.yourTurn).toBe('false');
    expect(dailyDilemmas).toHaveBeenCalledWith(today(), 'es');
  });

  it('should ask for nothing from a league the device rests in, which still opens', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [dailyDilemma()],
        yourLeagues: async () => [yourLeague({ resting: true }, { toPredict: ['Pablo'] })],
      }),
    });

    // Assert
    const row = await screen.findByTestId('your-league');
    expect(row.textContent).toBe('Los del instiJuega el Clásico · estás descansando');
    expect(row.dataset).toMatchObject({ asks: 'false', yourTurn: 'false', resting: 'true' });
    expect(row.getAttribute('href')).toBe('/league/league-1');
  });

  it('should say how much of the world voted alike once voted, which opens the result', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
      }),
    });

    // Assert
    const voted = await screen.findByTestId('daily-voted');
    expect(voted.textContent?.replace(/\s+/g, ' ')).toBe('El 63 % del mundo votó como tú');
    expect(voted.getAttribute('href')).toBe('/daily/classic');
    expect(screen.getByTestId('daily-dilemma').dataset.voted).toBe('true');
    expect(screen.queryByRole('link', { name: 'Votar' })).toBeNull();
  });

  it.each([
    [false, '2.º esta semana'],
    [true, '2.º la semana pasada'],
  ])(
    'should show the place in the week once everyone answered, with the week closed %s',
    async (closed, line) => {
      // Act
      await renderAtRoute(<DailyDilemmas />, {
        api: fakeRoomApi({
          dailyDilemmas: async () => [dailyDilemma()],
          yourLeagues: async () => [
            yourLeague(
              { revealReady: true, week: { position: 2, points: 365, closed } },
              { answered: true, missing: 0 },
            ),
          ],
        }),
      });

      // Assert
      const league = await screen.findByTestId('your-league');
      expect(league.textContent).toContain('Ya está la revelación');
      expect(league.textContent).toContain(`Juega el Clásico · ${line}`);
      expect(league.dataset.yourTurn).toBe('false');
    },
  );

  it.each([
    [
      'the spicy one is still to answer',
      [
        { ambience: 'classic' as const, answered: true, missing: 2, toPredict: [] },
        { ambience: 'spicy' as const, answered: false, missing: 3, toPredict: [] },
      ],
      'Te toca responder',
      'Juega el Clásico y el Picante · te falta el Picante',
      'spicy',
      'spicy',
    ],
    [
      'both are still to answer',
      [
        { ambience: 'classic' as const, answered: false, missing: 3, toPredict: [] },
        { ambience: 'spicy' as const, answered: false, missing: 3, toPredict: [] },
      ],
      'Te toca responder',
      'Juega el Clásico y el Picante',
      'classic',
      'classic spicy',
    ],
    [
      'both are answered and one is still filling in',
      [
        { ambience: 'classic' as const, answered: true, missing: 0, toPredict: [] },
        { ambience: 'spicy' as const, answered: true, missing: 2, toPredict: [] },
      ],
      undefined,
      'Juega el Clásico y el Picante · revelación en curso',
      'spicy',
      '',
    ],
    [
      'both are complete',
      [
        { ambience: 'classic' as const, answered: true, missing: 0, toPredict: [] },
        { ambience: 'spicy' as const, answered: true, missing: 0, toPredict: [] },
      ],
      'Ya está la revelación',
      'Juega el Clásico y el Picante · 2.º esta semana',
      'classic',
      '',
    ],
  ])(
    'should sum up in one row the day of a league that plays both when %s',
    async (_, today, badge, line, opens, toAnswer) => {
      // Act
      await renderAtRoute(<DailyDilemmas />, {
        api: fakeRoomApi({
          dailyDilemmas: async () => [dailyDilemma()],
          yourLeagues: async () => [
            yourLeague({
              dailyDilemmas: ['classic', 'spicy'],
              today,
              revealReady: true,
              week: { position: 2, points: 365, closed: false },
            }),
          ],
        }),
      });

      // Assert
      const league = await screen.findByTestId('your-league');
      for (const shown of ['Te toca responder', 'Ya está la revelación']) {
        if (shown === badge) expect(league.textContent).toContain(shown);
        else expect(league.textContent).not.toContain(shown);
      }
      expect(league.textContent).toContain(line);
      expect(league.textContent).not.toContain(`${line} ·`);
      expect(league.getAttribute('href')).toBe('/league/league-1');
      expect(league.dataset.ambience).toBe(opens);
      expect(league.dataset.toAnswer).toBe(toAnswer);
      expect(league.dataset.plays).toBe('classic spicy');
    },
  );

  it('should only say which dilemmas a league plays while none of its days is open', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [dailyDilemma()],
        yourLeagues: async () => [yourLeague({ dailyDilemmas: ['classic', 'spicy'], today: [] })],
      }),
    });

    // Assert
    const league = await screen.findByTestId('your-league');
    expect(league.textContent).toContain('Juega el Clásico y el Picante');
    expect(league.textContent).not.toContain('·');
    expect(league.getAttribute('href')).toBe('/league/league-1');
  });

  it('should say in the card where the player stands in the world ranking of the tab, which opens it', async () => {
    // Arrange
    const worldRanking = vi.fn(async (_day: string, ambience: 'classic' | 'spicy') => ({
      week: { from: '2026-12-14', to: '2026-12-20' },
      players: ambience === 'classic' ? 412 : 96,
      mine: ambience === 'classic' ? { place: 37, points: 312 } : { place: 12, points: 1 },
      today: null,
      nickname: null,
      first: [],
      lastWeek: null,
    }));
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
          dailyDilemma({ ambience: 'spicy', dilemmaId: 'daily-spicy' }),
        ],
        worldRanking,
      }),
    });
    const classic = await screen.findByTestId('home-world-ranking');
    expect(classic.textContent).toBe('Clasificación mundial37.º de 412 esta semana · 312 puntos');
    expect(classic.getAttribute('href')).toBe('/world-ranking?ambience=classic');
    expect(worldRanking).toHaveBeenCalledWith(today(), 'classic');

    // Act
    fireEvent.click(screen.getByRole('tab', { name: /Picante/ }));

    // Assert
    await waitFor(() =>
      expect(screen.getByTestId('home-world-ranking').textContent).toBe(
        'Clasificación mundial12.º de 96 esta semana · 1 punto',
      ),
    );
    expect(screen.getByTestId('home-world-ranking').getAttribute('href')).toBe(
      '/world-ranking?ambience=spicy',
    );
    expect(worldRanking).toHaveBeenCalledWith(today(), 'spicy');
  });

  it('should say in the card that the player has no place this week yet, before voting too', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [dailyDilemma()],
        worldRanking: async () => ({
          week: { from: '2026-12-14', to: '2026-12-20' },
          players: 412,
          mine: null,
          today: null,
          nickname: null,
          first: [],
          lastWeek: null,
        }),
      }),
    });

    // Assert
    const row = await screen.findByTestId('home-world-ranking');
    expect(row.textContent).toBe('Clasificación mundialAún sin puesto esta semana');
    expect(screen.getByRole('link', { name: 'Votar' })).toBeTruthy();
  });

  it('should ask again for the world ranking of the card when the app comes back', async () => {
    // Arrange
    const worldRanking = vi.fn(async () => ({
      week: { from: '2026-12-14', to: '2026-12-20' },
      players: 412,
      mine: { place: 37, points: 312 },
      today: null,
      nickname: null,
      first: [],
      lastWeek: null,
    }));
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()], worldRanking }),
    });
    await screen.findByTestId('home-world-ranking');
    worldRanking.mockResolvedValueOnce({
      week: { from: '2026-12-21', to: '2026-12-27' },
      players: 15,
      mine: { place: 3, points: 90 },
      today: null,
      nickname: null,
      first: [],
      lastWeek: null,
    });

    // Act
    document.dispatchEvent(new Event('visibilitychange'));

    // Assert
    await waitFor(() =>
      expect(screen.getByTestId('home-world-ranking').textContent).toBe(
        'Clasificación mundial3.º de 15 esta semana · 90 puntos',
      ),
    );
  });

  it('should leave the world ranking out of the card when it cannot be asked for', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] }),
    });

    // Assert
    await screen.findByTestId('daily-dilemma');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByTestId('home-world-ranking')).toBeNull();
  });

  it('should put the turn of today before the reveal of yesterday', async () => {
    // Act
    await renderAtRoute(<DailyDilemmas />, {
      api: fakeRoomApi({
        dailyDilemmas: async () => [dailyDilemma()],
        yourLeagues: async () => [yourLeague({ revealReady: true }, { missing: 2 })],
      }),
    });

    // Assert
    const league = await screen.findByTestId('your-league');
    expect(league.textContent).toContain('Te toca responder');
    expect(league.textContent).toContain('faltan 2');
    expect(league.textContent).not.toContain('Ya está la revelación');
    expect(league.dataset.yourTurn).toBe('true');
  });
});

describe('DailyScreen', () => {
  function renderDaily(api = fakeRoomApi(), at = '/daily/classic') {
    return renderAtRoute(<DailyScreen />, { api, at, path: '/daily/:ambience' });
  }

  it('should arrive with the option chosen in the widget of another website, by its position, ready to predict', async () => {
    // Arrange
    const api = fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] });

    // Act
    await renderDaily(api, '/daily/classic?option=2&utm_source=eldiestro&utm_medium=widget');

    // Assert
    const chosen = await screen.findByRole('radio', { name: 'Decir la verdad' });
    expect(chosen.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(
      screen.getByRole('heading', { name: '¿Cómo crees que se repartirá el mundo?' }),
    ).toBeDefined();
  });

  it.each([['0'], ['3'], ['1.5'], ['lie']])(
    'should ignore an option that is not one of the dilemma of the day (%s)',
    async (option) => {
      // Act
      await renderDaily(
        fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] }),
        `/daily/classic?option=${option}`,
      );

      // Assert
      await screen.findByRole('radio', { name: 'Mentir por él' });
      expect(
        screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-checked')),
      ).toEqual(['false', 'false']);
      expect(screen.getByRole('button', { name: 'Elige una opción' })).toBeDefined();
    },
  );

  it('should share the classic dilemma before voting it, with its question and its link, and leave it to vote', async () => {
    // Arrange
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    const { t } = await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] }));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('shareDilemma.button') }));

    // Assert
    expect(share).toHaveBeenCalledWith({
      title: 'TheLever',
      text: dailyDilemma().text,
      url: `${window.location.origin}/es/d/public-1?ref=dilemma`,
    });
    expect(screen.getByRole('radio', { name: 'Mentir por él' })).toBeDefined();
  });

  it('should copy the question with its link where the device has no share sheet, and say so', async () => {
    // Arrange
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const { t } = await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] }));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('shareDilemma.button') }));

    // Assert
    expect(await screen.findByRole('button', { name: t('gameMenu.copied') })).toBeDefined();
    expect(writeText).toHaveBeenCalledWith(
      `${dailyDilemma().text}\n${window.location.origin}/es/d/public-1?ref=dilemma`,
    );
  });

  it('should share the spicy dilemma before voting it too, with its question and its link', async () => {
    // Arrange
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    const spicy = dailyDilemma({ ambience: 'spicy' });
    const { t } = await renderDaily(
      fakeRoomApi({ dailyDilemmas: async () => [spicy] }),
      '/daily/spicy',
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('shareDilemma.button') }));

    // Assert
    expect(share).toHaveBeenCalledWith({
      title: 'TheLever',
      text: spicy.text,
      url: `${window.location.origin}/es/d/public-1?ref=dilemma`,
    });
  });

  it('should no longer offer to share the dilemma once the player goes on to predict', async () => {
    // Arrange
    const { t } = await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()] }));

    // Act
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    // Assert
    expect(screen.queryByRole('button', { name: t('shareDilemma.button') })).toBeNull();
  });

  it('should vote alone, then predict how the world will split as in an anonymous room, and show how it voted', async () => {
    // Arrange
    const castDailyVote = vi.fn(async () => ({
      dilemmas: [
        dailyDilemma({
          yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
        }),
      ],
      offerReminder: false,
    }));
    await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [dailyDilemma()], castDailyVote }));

    // Act
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    const question = screen.getByRole('heading', {
      name: '¿Cómo crees que se repartirá el mundo?',
    });
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ver cómo votó el mundo' }));

    // Assert
    expect(question).toBeDefined();
    expect((await screen.findByTestId('daily-same')).textContent?.replace(/\s+/g, ' ')).toBe(
      'El 63 %pensó como tú.',
    );
    expect(screen.getByTestId('daily-prediction-points').dataset.points).toBe('77');
    expect(screen.getByText('77 puntos')).toBeDefined();
    expect(
      screen
        .getAllByTestId('daily-percentage')
        .map(({ textContent }) => textContent?.replace(/\s+/g, ' ')),
    ).toEqual(['63 %', '37 %']);
    expect(castDailyVote).toHaveBeenCalledWith({
      day: today(),
      ambience: 'classic',
      language: 'es',
      optionId: 'lie',
      worldPrediction: PREDICTION,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
  });

  it.each([
    ['classic', '/daily/classic'],
    ['spicy', '/daily/spicy'],
  ] as const)(
    'should offer to share the %s dilemma once voted while its result cannot be shared yet',
    async (ambience, at) => {
      // Arrange
      const share = vi.fn(() => Promise.resolve());
      vi.stubGlobal('navigator', { ...navigator, share });
      const voted = dailyDilemma({
        ambience,
        yours: {
          optionId: 'lie',
          worldPrediction: PREDICTION,
          world: { shown: false, answers: 3, needed: 5 },
        },
      });

      // Act
      const { t } = await renderDaily(fakeRoomApi({ dailyDilemmas: async () => [voted] }), at);
      await screen.findByTestId('daily-few');
      fireEvent.click(screen.getByRole('button', { name: t('shareDilemma.button') }));

      // Assert
      expect(screen.queryByRole('button', { name: t('daily.share') })).toBeNull();
      expect(share).toHaveBeenCalledWith({
        title: 'TheLever',
        text: voted.text,
        url: `${window.location.origin}/es/d/public-1?ref=dilemma`,
      });
    },
  );

  it('should offer to share the result, and no longer the dilemma, once the world result shows', async () => {
    // Act
    const { t } = await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
      }),
    );

    // Assert
    expect(await screen.findByRole('button', { name: t('daily.share') })).toBeDefined();
    expect(screen.queryByRole('button', { name: t('shareDilemma.button') })).toBeNull();
  });

  it('should hide the world result while it has few answers', async () => {
    // Act
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: {
              optionId: 'lie',
              worldPrediction: PREDICTION,
              world: { shown: false, answers: 3, needed: 5 },
            },
          }),
        ],
      }),
    );

    // Assert
    const few = await screen.findByTestId('daily-few');
    expect(few.textContent).toContain('Aún hay pocas respuestas');
    expect(few.textContent).toContain(
      '3 de las 5 respuestas necesarias para mostrar el resultado del mundo.',
    );
    expect(screen.queryByTestId('daily-bars')).toBeNull();
  });

  it('should say under the result where the player stands in the world ranking, and that the points of the prediction count when the day ends', async () => {
    // Act
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
        worldRanking: async () => ({
          week: { from: '2026-12-14', to: '2026-12-20' },
          players: 412,
          mine: { place: 37, points: 312 },
          today: 77,
          nickname: null,
          first: [],
          lastWeek: null,
        }),
      }),
    );

    // Assert
    const row = await screen.findByTestId('daily-world-ranking');
    expect(row.getAttribute('href')).toBe('/world-ranking?ambience=classic');
    expect(row.textContent).toContain('37.º de 412 esta semana · 312 puntos');
    expect(screen.getByTestId('daily-world-ranking-pending').textContent).toBe(
      'Tus 77 puntos de hoy cuentan cuando acabe el día.',
    );
  });

  it('should send the dilemma voted to a group as the first thing it offers, in its ambience', async () => {
    // Arrange
    const voted = dailyDilemma({
      yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
    });
    const { location, locationState } = await renderDaily(
      fakeRoomApi({ dailyDilemmas: async () => [voted] }),
    );
    const send = await screen.findByRole('button', { name: 'Enviar a un grupo' });
    const first = within(send.closest('footer')!).getAllByRole('button')[0];

    // Act
    fireEvent.click(send);

    // Assert
    expect(first).toBe(send);
    expect(location()).toBe('/send');
    expect(locationState()).toEqual({
      ambience: 'classic',
      dilemma: { dilemmaId: voted.dilemmaId, text: voted.text, from: 'daily' },
    });
  });

  it('should warn that the card shows the vote once the player chooses to show it', async () => {
    // Arrange
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Compartir el resultado' }));
    expect(screen.queryByTestId('daily-vote-warning')).toBeNull();

    // Act
    fireEvent.click(await screen.findByTestId('daily-show-vote'));

    // Assert
    await waitFor(() =>
      expect(screen.getByTestId('daily-vote-warning').textContent).toBe(
        'Quien vea la tarjeta sabrá qué votaste.',
      ),
    );
  });

  it.each([
    ['classic', '/daily/classic'],
    ['spicy', '/daily/spicy'],
  ] as const)(
    'should share the card of the %s dilemma with the link of the dilemma',
    async (ambience, at) => {
      // Arrange
      const share = phoneThatSharesCards();
      const { t } = await renderDaily(
        fakeRoomApi({
          dailyDilemmas: async () => [
            dailyDilemma({
              ambience,
              yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
            }),
          ],
        }),
        at,
      );
      fireEvent.click(await screen.findByRole('button', { name: t('daily.share') }));

      // Act
      const button = await screen.findByRole('button', { name: t('card.share') });
      await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false));
      fireEvent.click(button);

      // Assert
      await waitFor(() => expect(share).toHaveBeenCalled());
      expect(share.mock.lastCall?.[0].url).toBe(
        `${window.location.origin}/es/d/public-1?utm_source=card&utm_campaign=daily`,
      );
    },
  );

  it('should list under the result the leagues that play the dilemma, each at it, and pick none', async () => {
    // Act
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
        yourLeagues: async () => [
          yourLeague(),
          yourLeague({
            leagueId: 'league-2',
            name: 'Familia',
            dailyDilemmas: ['classic', 'spicy'],
            today: [
              { ambience: 'classic', answered: false, missing: 2, toPredict: [] },
              { ambience: 'spicy', answered: true, missing: 0, toPredict: [] },
            ],
          }),
          yourLeague({
            leagueId: 'league-3',
            name: 'Solo picante',
            dailyDilemmas: ['spicy'],
            today: [{ ambience: 'spicy', answered: false, missing: 1, toPredict: [] }],
          }),
        ],
      }),
    );

    // Assert
    await screen.findByTestId('daily-result');
    await waitFor(() => expect(screen.getAllByTestId('your-league')).toHaveLength(2));
    const [insti, family] = screen.getAllByTestId('your-league');
    expect(insti!.getAttribute('href')).toBe('/league/league-1?dilemma=classic');
    expect(insti!.textContent).toContain('Juega el Clásico · faltan 3');
    expect(family!.getAttribute('href')).toBe('/league/league-2?dilemma=classic');
    expect(family!.textContent).toContain('Juega el Clásico y el Picante · faltan 2');
    expect(screen.queryByText('Jugarlo con mi liga')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Crear una liga' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Compartir el resultado' })).toBeDefined();
  });

  it('should offer to create a league under the result when no league plays the dilemma', async () => {
    // Act
    await renderDaily(
      fakeRoomApi({
        dailyDilemmas: async () => [
          dailyDilemma({
            yours: { optionId: 'lie', worldPrediction: PREDICTION, world: WORLD_SHOWN },
          }),
        ],
      }),
    );

    // Assert
    await screen.findByTestId('daily-result');
    expect((await screen.findByRole('link', { name: 'Crear una liga' })).getAttribute('href')).toBe(
      '/leagues/new?ambience=classic',
    );
    expect(screen.queryByTestId('your-league')).toBeNull();
  });
});
