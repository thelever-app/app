import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NICKNAME_MAX_LENGTH } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { HOME_PATH } from '../../src/home-path.ts';
import { THANKS_MS } from '../../src/game/report-thanks.tsx';
import { CreateLeagueScreen } from '../../src/league/create-league-screen.tsx';
import { LeagueScreen } from '../../src/league/league-screen.tsx';
import { RoomApiError } from '../../src/room/room-api.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { AVATAR, league, member, preview, reveal, today } from './league-fixtures.ts';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** The label of the head of a reveal, whose name and stage are parts of one line. */
function headLabel(text: string) {
  return (_: string, element: Element | null) =>
    element?.tagName === 'P' && element.textContent === text;
}

function renderLeague(
  api = fakeRoomApi(),
  at: string | { pathname: string; state: unknown } = '/league/league-1',
) {
  return renderAtRoute(<LeagueScreen />, { api, at, path: '/league/:leagueId' });
}

/** Luis answered today: so far, his vote and that of Ana, whom he guessed. */
function answeredToday(overrides: Parameters<typeof today>[0] = {}) {
  return today({
    answered: ['ana', 'luis'],
    missing: ['marta'],
    yourAnswer: { vote: 'lie', votePredictions: [] },
    reveal: reveal({ day: '2026-12-03', final: false, points: [{ memberId: 'luis', points: 55 }] }),
    ...overrides,
  });
}

/** The league while Luis, who looks at it, rests. */
function resting() {
  return league({
    members: [
      member('ana', 'Ana'),
      member('luis', 'Luis', { resting: true }),
      member('marta', 'Marta'),
    ],
  });
}

function renderCreate(
  api = fakeRoomApi(),
  underEighteen = false,
  at = '/leagues/new?ambience=classic',
) {
  return renderAtRoute(
    <UnderEighteenProvider underEighteen={underEighteen}>
      <CreateLeagueScreen />
    </UnderEighteenProvider>,
    { api, at, path: '/leagues/new' },
  );
}

function asMember(overrides: Parameters<typeof league>[0] = {}) {
  return {
    leaguePreview: vi.fn(async () => preview({ member: true })),
    league: vi.fn(async () => league(overrides)),
  };
}

describe('CreateLeagueScreen', () => {
  it('should found the league in the time zone of the device and share its invitation', async () => {
    // Arrange
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share });
    const foundLeague = vi.fn(async () => ({ leagueId: 'league-1' }));
    const { location } = await renderCreate(fakeRoomApi({ foundLeague }));

    // Act
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la liga' }), {
      target: { value: 'Los del insti' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear e invitar' }));

    // Assert
    await waitFor(() => expect(location()).toBe('/league/league-1'));
    expect(foundLeague).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Los del insti',
        nickname: 'Ana',
        dailyDilemmas: ['classic'],
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    );
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Ana te invita a «Los del insti»'),
        url: expect.stringContaining('/league/league-1'),
      }),
    );
  });

  it('should tell the league the invitation was copied where the device has no share sheet', async () => {
    // Arrange
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const foundLeague = vi.fn(async () => ({ leagueId: 'league-1' }));
    const { location, locationState } = await renderCreate(fakeRoomApi({ foundLeague }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la liga' }), {
      target: { value: 'Los del insti' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear e invitar' }));

    // Assert
    await waitFor(() => expect(location()).toBe('/league/league-1'));
    expect(writeText).toHaveBeenCalledOnce();
    expect(locationState()).toEqual({ copied: true });
  });

  it('should play both daily dilemmas when both are checked, and at least one', async () => {
    // Arrange
    const foundLeague = vi.fn(async () => ({ leagueId: 'league-1' }));
    await renderCreate(fakeRoomApi({ foundLeague }), false, '/leagues/new?ambience=spicy');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la liga' }), {
      target: { value: 'Familia' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    const classic = screen.getByRole('checkbox', { name: /Clásico/ }) as HTMLInputElement;
    const spicy = screen.getByRole('checkbox', { name: /Picante/ }) as HTMLInputElement;

    // Act
    fireEvent.click(spicy);
    const none = screen.getByRole('button', { name: 'Elige al menos un dilema' });
    fireEvent.click(classic);
    fireEvent.click(spicy);
    fireEvent.click(screen.getByRole('button', { name: 'Crear e invitar' }));

    // Assert
    expect((none as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() =>
      expect(foundLeague).toHaveBeenCalledWith(
        expect.objectContaining({ dailyDilemmas: ['classic', 'spicy'] }),
      ),
    );
  });

  it('should keep the nickname within what the server accepts, without hidden characters', async () => {
    // Arrange
    await renderCreate();
    const field = screen.getByRole('textbox', { name: 'Tu apodo' }) as HTMLInputElement;

    // Act
    fireEvent.change(field, { target: { value: 'A\u200Bna' } });

    // Assert
    expect(field.maxLength).toBe(NICKNAME_MAX_LENGTH);
    expect(field.value).toBe('Ana');
  });

  it('should lock Spicy for whoever is under 18', async () => {
    // Act
    await renderCreate(fakeRoomApi(), true, '/leagues/new?ambience=spicy');

    // Assert
    const spicy = screen.getByRole('checkbox', { name: /Picante/ }) as HTMLInputElement;
    expect(spicy.disabled).toBe(true);
    expect(spicy.checked).toBe(false);
    expect((screen.getByRole('checkbox', { name: /Clásico/ }) as HTMLInputElement).checked).toBe(
      true,
    );
    expect(screen.getByText('Solo para mayores de 18')).toBeDefined();
  });
});

describe('LeagueScreen, from its link', () => {
  it('should let whoever is not in it join with a nickname of their own', async () => {
    // Arrange
    const joinLeague = vi.fn(async () => {});
    const leaguePreview = vi
      .fn()
      .mockResolvedValueOnce(preview())
      .mockResolvedValue(preview({ member: true }));
    await renderLeague(fakeRoomApi({ leaguePreview, joinLeague, league: async () => league() }));
    await screen.findByRole('heading', { name: 'Los del insti' });

    // Act
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Luis' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar en la liga' }));

    // Assert
    await waitFor(() =>
      expect(joinLeague).toHaveBeenCalledWith('league-1', 'Luis', expect.anything()),
    );
    expect(await screen.findByText('Los del insti · Dilema del día')).toBeDefined();
  });

  it('should keep the nickname within what the server accepts, without hidden characters', async () => {
    // Arrange
    await renderLeague(fakeRoomApi({ leaguePreview: async () => preview() }));
    await screen.findByRole('heading', { name: 'Los del insti' });
    const field = screen.getByRole('textbox', { name: 'Tu apodo' }) as HTMLInputElement;

    // Act
    fireEvent.change(field, { target: { value: 'Lu\u200Bis' } });

    // Assert
    expect(field.maxLength).toBe(NICKNAME_MAX_LENGTH);
    expect(field.value).toBe('Luis');
  });

  it('should not take a nickname already in the league', async () => {
    // Arrange
    const joinLeague = vi.fn(async () => {
      throw new RoomApiError('nickname-in-the-league');
    });
    await renderLeague(fakeRoomApi({ leaguePreview: async () => preview(), joinLeague }));
    await screen.findByRole('heading', { name: 'Los del insti' });

    // Act
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Marta' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar en la liga' }));

    // Assert
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Marta ya está en la liga.',
    );
    expect(
      (screen.getByRole('button', { name: 'Elige otro apodo' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it.each([
    ['league-not-found' as const, 'Esta liga ya no está'],
    ['adults-only-league' as const, 'Esta liga tiene dilemas\u00a0+18'],
  ])('should say why it cannot come in when the server says %s', async (code, title) => {
    // Act
    await renderLeague(
      fakeRoomApi({
        leaguePreview: async () => {
          throw new RoomApiError(code);
        },
      }),
    );

    // Assert
    expect(await screen.findByRole('heading', { name: title })).toBeDefined();
    expect(screen.queryByText('Ana')).toBeNull();
  });

  it('should tell whoever was taken out who can bring them back, and lead home', async () => {
    // Arrange
    const { location } = await renderLeague(
      fakeRoomApi({ leaguePreview: async () => preview({ takenOut: true }) }),
    );
    await screen.findByRole('heading', { name: 'Ya no estás en «Los del insti»' });
    const said = screen.getByRole('alert').textContent;

    // Act
    fireEvent.click(screen.getAllByRole('button', { name: 'Volver al inicio' }).at(-1)!);

    // Assert
    expect(said).toContain('Ana gestiona la liga y puede volver a meterte.');
    await waitFor(() => expect(location()).toBe(HOME_PATH));
  });
});

describe('LeagueScreen, for a member', () => {
  it('should open on its home: the members, today’s dilemma to answer and the ranking of the week', async () => {
    // Arrange
    const onHome = league({
      week: {
        monday: '2026-11-30',
        sunday: '2026-12-06',
        ranking: [
          { playerId: 'marta', points: 120, position: 1, mentalist: false },
          { playerId: 'luis', points: 80, position: 2, mentalist: false },
        ],
      },
    });
    await renderLeague(fakeRoomApi({ ...asMember(), league: vi.fn(async () => onHome) }));

    // Act
    const home = await screen.findByTestId('league-home');

    // Assert
    expect(within(home).getByRole('heading', { level: 1, name: 'Los del insti' })).toBeDefined();
    expect(within(home).getByRole('button', { name: /3 miembros/ }).textContent).toContain(
      'Quién ha respondido hoy',
    );
    const card = within(home).getByTestId('league-today');
    expect(card.dataset).toMatchObject({ ambience: 'classic', card: 'answer' });
    expect(card.textContent).toContain('Se cierra a medianoche');
    expect(within(card).getByRole('button', { name: 'Responder' })).toBeDefined();
    expect(
      within(screen.getByTestId('league-this-week-ranking'))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['1.ºMarta120 puntos', '2.ºLuis (tú)80 puntos']);
    expect(screen.queryByTestId('league-mentalist')).toBeNull();
    expect(screen.queryByTestId('league-reveal')).toBeNull();
  });

  it('should vote and predict every other member who plays, and answer the day, from its home', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => ({ offerReminder: false }));
    await renderLeague(fakeRoomApi({ ...asMember(), answerLeagueDay }));
    fireEvent.click(await screen.findByRole('button', { name: 'Responder' }));
    await screen.findByText('Los del insti · Dilema del día');

    // Act
    fireEvent.click(screen.getByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    for (const name of ['Ana', 'Marta']) {
      fireEvent.click(
        within(screen.getByRole('radiogroup', { name: `El voto de ${name}` })).getByRole('radio', {
          name: 'Decir la verdad',
        }),
      );
    }
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    await waitFor(() =>
      expect(answerLeagueDay).toHaveBeenCalledWith('league-1', {
        ambience: 'classic',
        optionId: 'lie',
        votePredictions: [
          { playerId: 'ana', vote: 'truth' },
          { playerId: 'marta', vote: 'truth' },
        ],
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: 'es',
      }),
    );
  });

  it('should offer to predict the world after the answer, and add it to the world ranking', async () => {
    // Arrange
    const worldPredictionOffered = vi.fn(async () => true);
    const predictTheWorld = vi.fn(async () => undefined);
    await renderLeague(
      fakeRoomApi({
        ...asMember(),
        answerLeagueDay: async () => ({ offerReminder: false }),
        worldPredictionOffered,
        predictTheWorld,
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Responder' }));
    await screen.findByText('Los del insti · Dilema del día');
    fireEvent.click(screen.getByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    for (const name of ['Ana', 'Marta']) {
      fireEvent.click(
        within(screen.getByRole('radiogroup', { name: `El voto de ${name}` })).getByRole('radio', {
          name: 'Decir la verdad',
        }),
      );
    }
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Act
    const offer = await screen.findByTestId('league-world-prediction');
    fireEvent.click(within(offer).getByRole('button', { name: 'Sumar a la clasificación' }));

    // Assert
    expect(offer.textContent).toContain(
      'Opcional. Si predices el reparto del mundo, tus puntos cuentan en la clasificación mundial.',
    );
    expect(worldPredictionOffered).toHaveBeenCalledWith(expect.any(String), 'classic');
    await waitFor(() =>
      expect(predictTheWorld).toHaveBeenCalledWith(
        expect.objectContaining({ ambience: 'classic' }),
      ),
    );
    await waitFor(() => expect(screen.queryByTestId('league-world-prediction')).toBeNull());
  });

  it.each([
    ['offers the daily reminder', true, 'available' as const, true],
    ['does not offer it', false, 'available' as const, false],
    ['offers it but the browser never takes notices', true, 'unavailable' as const, false],
  ])(
    'should offer the daily reminder after the answer when the room server %s',
    async (_, offerReminder, here, offered) => {
      // Arrange
      const notices = { here: () => here, ask: vi.fn(), subscribe: vi.fn() };
      const answerLeagueDay = vi.fn(async () => ({ offerReminder }));
      const { t } = await renderAtRoute(<LeagueScreen />, {
        api: fakeRoomApi({ ...asMember(), answerLeagueDay }),
        notices,
        at: '/league/league-1?dilemma=classic',
        path: '/league/:leagueId',
      });

      // Act
      fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
      for (const name of ['Ana', 'Marta']) {
        fireEvent.click(
          within(screen.getByRole('radiogroup', { name: `El voto de ${name}` })).getByRole(
            'radio',
            { name: 'Decir la verdad' },
          ),
        );
      }
      fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

      // Assert
      const offer = { name: t('dailyReminder.offer.title') };
      if (offered) expect(await screen.findByRole('dialog', offer)).toBeDefined();
      else {
        await waitFor(() => expect(answerLeagueDay).toHaveResolved());
        expect(screen.queryByRole('dialog', offer)).toBeNull();
      }
    },
  );

  it('should only predict with the vote of the day given alone, under the question', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => ({ offerReminder: false }));
    await renderLeague(
      fakeRoomApi({
        ...asMember({ today: [today({ yourVoteOfTheDay: 'truth' })] }),
        answerLeagueDay,
      }),
      '/league/league-1?dilemma=classic',
    );

    // Act
    expect(
      await screen.findByText('Es tu voto del día, también en la liga. Solo falta predecir.'),
    ).toBeDefined();
    expect(screen.getByTestId('dilemma-text').textContent).toBe(
      'Tu jefa te pregunta si tu amigo llegó tarde ayer.',
    );
    expect(screen.getByText('Lealtad')).toBeDefined();
    for (const name of ['Ana', 'Marta']) {
      fireEvent.click(
        within(screen.getByRole('radiogroup', { name: `El voto de ${name}` })).getByRole('radio', {
          name: 'Mentir por él',
        }),
      );
    }
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    expect(screen.queryByRole('button', { name: 'Volver a tu voto' })).toBeNull();
    await waitFor(() =>
      expect(answerLeagueDay).toHaveBeenCalledWith('league-1', {
        ambience: 'classic',
        optionId: null,
        votePredictions: [
          { playerId: 'ana', vote: 'lie' },
          { playerId: 'marta', vote: 'lie' },
        ],
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: 'es',
      }),
    );
  });

  it('should show the reveal so far once answered, with who is missing, and tell the league', async () => {
    // Arrange
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share });
    const remindLeague = vi.fn(async () => {});
    await renderLeague(
      fakeRoomApi({
        remindLeague,
        ...asMember({ today: [answeredToday({ answered: ['luis'], missing: ['ana', 'marta'] })] }),
      }),
      '/league/league-1?dilemma=classic',
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Avisar a la liga' }));

    // Assert
    expect(screen.getByText(headLabel('Los del insti · Revelación en curso'))).toBeDefined();
    expect(screen.getByText('por ahora')).toBeDefined();
    expect(screen.queryByTestId('reveal-did-not-vote')).toBeNull();
    const missing = screen.getByTestId('league-missing');
    expect(within(missing).getByText('Ana')).toBeDefined();
    expect(within(missing).getByText('Marta')).toBeDefined();
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Faltan Ana y Marta por el dilema de hoy en «Los del insti».',
        }),
      ),
    );
    await waitFor(() => expect(remindLeague).toHaveBeenCalledWith('league-1'));
  });

  it('should not count telling the league when the member closes the share sheet', async () => {
    // Arrange
    const share = vi.fn(() => Promise.reject(new DOMException('Share canceled', 'AbortError')));
    vi.stubGlobal('navigator', { ...navigator, share });
    const remindLeague = vi.fn(async () => {});
    await renderLeague(
      fakeRoomApi({
        remindLeague,
        ...asMember({ today: [answeredToday({ answered: ['luis'], missing: ['ana', 'marta'] })] }),
      }),
      '/league/league-1?dilemma=classic',
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Avisar a la liga' }));

    // Assert
    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    await act(async () => {});
    expect(remindLeague).not.toHaveBeenCalled();
  });

  it('should show on its home the reveal in progress of a dilemma answered, with who is missing', async () => {
    // Arrange
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share });
    await renderLeague(
      fakeRoomApi(
        asMember({
          dailyDilemmas: ['classic', 'spicy'],
          today: [answeredToday(), today({ ambience: 'spicy' })],
        }),
      ),
    );

    // Act
    const [classic, spicy] = await screen.findAllByTestId('league-today');
    fireEvent.click(within(classic!).getByRole('button', { name: 'Avisar a la liga' }));

    // Assert
    expect(classic!.dataset).toMatchObject({ ambience: 'classic', card: 'reveal' });
    expect(classic!.textContent).toContain('Revelación en curso');
    expect(
      within(classic!)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Marta']);
    expect(within(classic!).getByRole('button', { name: 'Ver la revelación' })).toBeDefined();
    expect(spicy!.dataset).toMatchObject({ ambience: 'spicy', card: 'answer' });
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({ text: 'Falta Marta por el dilema de hoy en «Los del insti».' }),
      ),
    );
  });

  it('should go from the reveal of one daily dilemma to the other still to answer, then back to the league', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => ({ offerReminder: false }));
    await renderLeague(
      fakeRoomApi({
        answerLeagueDay,
        ...asMember({
          dailyDilemmas: ['classic', 'spicy'],
          today: [answeredToday(), today({ ambience: 'spicy' })],
        }),
      }),
    );
    const [classic] = await screen.findAllByTestId('league-today');
    fireEvent.click(within(classic!).getByRole('button', { name: 'Ver la revelación' }));
    expect(await screen.findByText(headLabel('Los del insti · Revelación en curso'))).toBeDefined();

    // Act
    expect(screen.queryByRole('tab')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Responder el Picante' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    for (const name of ['Ana', 'Marta']) {
      fireEvent.click(
        within(screen.getByRole('radiogroup', { name: `El voto de ${name}` })).getByRole('radio', {
          name: 'Mentir por él',
        }),
      );
    }
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    await waitFor(() =>
      expect(answerLeagueDay).toHaveBeenCalledWith(
        'league-1',
        expect.objectContaining({ ambience: 'spicy', optionId: 'lie' }),
      ),
    );
  });

  it('should lead from the reveal back to the home of the league, back in the history if it opened it', async () => {
    // Arrange
    const { navigationType } = await renderLeague(
      fakeRoomApi(asMember({ today: [answeredToday()] })),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Ver la revelación' }));
    await screen.findByTestId('league-reveal');

    // Act
    fireEvent.click(screen.getAllByRole('button', { name: 'Volver a la liga' }).at(-1)!);

    // Assert
    expect(await screen.findByTestId('league-home')).toBeDefined();
    expect(navigationType()).toBe('POP');
  });

  it('should lead from a reveal opened by its address to the home of the league in its place', async () => {
    // Arrange
    const { navigationType } = await renderLeague(
      fakeRoomApi(asMember({ today: [answeredToday()] })),
      '/league/league-1?dilemma=classic',
    );
    await screen.findByTestId('league-reveal');

    // Act
    // The arrow of the header, which goes where the way on goes once nothing is left to answer.
    fireEvent.click(screen.getAllByRole('button', { name: 'Volver a la liga' })[0]!);

    // Assert
    expect(await screen.findByTestId('league-home')).toBeDefined();
    expect(navigationType()).toBe('REPLACE');
  });

  it('should predict who came in after answering, from its home, to see their vote', async () => {
    // Arrange
    const predictLeagueDay = vi.fn(async () => {});
    const pablo = member('pablo', 'Pablo');
    await renderLeague(
      fakeRoomApi({
        predictLeagueDay,
        ...asMember({
          members: [...league().members, pablo],
          today: [answeredToday({ answered: ['ana', 'luis', 'pablo'], toPredict: ['pablo'] })],
        }),
      }),
    );
    const card = await screen.findByTestId('league-today');
    expect(card.dataset.card).toBe('predict');
    expect(within(card).getByText('Pablo ha entrado en la liga')).toBeDefined();

    // Act
    fireEvent.click(within(card).getByRole('button', { name: 'Predecir a Pablo' }));
    fireEvent.click(
      within(await screen.findByRole('radiogroup', { name: 'El voto de Pablo' })).getByRole(
        'radio',
        { name: 'Decir la verdad' },
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ver su voto' }));

    // Assert
    expect(screen.getByRole('heading', { name: '¿Qué crees que votó Pablo?' })).toBeDefined();
    await waitFor(() =>
      expect(predictLeagueDay).toHaveBeenCalledWith('league-1', {
        day: '2026-12-03',
        ambience: 'classic',
        votePredictions: [{ playerId: 'pablo', vote: 'truth' }],
      }),
    );
  });

  it('should predict who came in after answering from the reveal, whose vote is locked till then', async () => {
    // Arrange
    const pablo = member('pablo', 'Pablo');
    await renderLeague(
      fakeRoomApi(
        asMember({
          members: [...league().members, pablo],
          today: [answeredToday({ answered: ['ana', 'luis', 'pablo'], toPredict: ['pablo'] })],
        }),
      ),
      '/league/league-1?dilemma=classic',
    );
    expect(await screen.findByText('Pablo ha entrado en la liga')).toBeDefined();
    expect(screen.getByTestId('league-locked').dataset.member).toBe('Pablo');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Predecir a Pablo' }));

    // Assert
    expect(await screen.findByRole('radiogroup', { name: 'El voto de Pablo' })).toBeDefined();
    expect(screen.getByTestId('dilemma-text').textContent).toBe(
      'Tu jefa te pregunta si tu amigo llegó tarde ayer.',
    );
  });

  it('should open the reveal of yesterday from its home, with its date, as that of a game', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember({ previous: [reveal()] })));
    const row = await screen.findByTestId('league-yesterday');
    expect(row.textContent).toContain('Clásico · Ver la revelación');
    expect(row.textContent).toContain('100 puntos');
    expect(screen.getByText('Miércoles, 2 de diciembre')).toBeDefined();

    // Act
    fireEvent.click(row);

    // Assert
    expect(
      await screen.findByText(headLabel('Los del insti · Revelación del 2 de diciembre')),
    ).toBeDefined();
    expect(screen.getByTestId('league-your-points').dataset.points).toBe('100');
    expect(screen.getByText('Acertaste a todos')).toBeDefined();
    expect(
      screen.getAllByTestId('reveal-vote').map(({ dataset }) => [dataset.member, dataset.option]),
    ).toEqual([
      ['Ana', 'lie'],
      ['Luis', 'lie'],
    ]);
    expect(screen.getByTestId('reveal-did-not-vote').textContent).toBe('No votó · Marta');
    expect(
      screen.getAllByTestId('league-guesses').map(({ dataset }) => [dataset.member, dataset.right]),
    ).toEqual([
      ['Luis', 'Ana'],
      ['Ana', ''],
    ]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Volver a la liga' }).at(-1)!);
    expect(await screen.findByTestId('league-home')).toBeDefined();
  });

  it('should like the dilemma of the reveal of the day', async () => {
    // Arrange
    const likeLeagueDilemma = vi.fn(async () => {});
    const member = asMember({ previous: [reveal()] });
    await renderLeague(
      fakeRoomApi({ ...member, likeLeagueDilemma }),
      '/league/league-1?dilemma=classic&day=yesterday',
    );
    const readsBefore = member.league.mock.calls.length;

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Buen dilema' }));

    // Assert
    await waitFor(() =>
      expect(likeLeagueDilemma).toHaveBeenCalledWith('league-1', {
        day: '2026-12-02',
        ambience: 'classic',
        liked: true,
      }),
    );
    await waitFor(() => expect(member.league.mock.calls.length).toBeGreaterThan(readsBefore));
  });

  it('should show on Monday the Mentalist of the week that closed, and its final ranking', async () => {
    // Arrange
    const lastWeek = {
      monday: '2026-11-23',
      sunday: '2026-11-29',
      ranking: [
        { playerId: 'marta', points: 412, position: 1, mentalist: true },
        { playerId: 'luis', points: 300, position: 2, mentalist: false },
      ],
      titles: [],
    };
    await renderLeague(fakeRoomApi(asMember({ lastWeek: { ...lastWeek, justClosed: true } })));
    const mentalist = await screen.findByTestId('league-mentalist');
    expect(mentalist.dataset.member).toBe('Marta');
    expect(within(mentalist).getByRole('button', { name: 'Compartir' })).toBeDefined();
    expect(screen.getByText(/Empieza hoy y se cierra el domingo a medianoche/)).toBeDefined();

    // Act
    fireEvent.click(within(mentalist).getByRole('button', { name: 'Ver la clasificación final' }));

    // Assert
    const week = await screen.findByTestId('league-week');
    expect(within(week).getByRole('heading', { level: 1, name: 'Marta' })).toBeDefined();
    expect(
      within(screen.getByTestId('league-last-week'))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['1.ºMarta412 puntos', '2.ºLuis (tú)300 puntos']);
    expect(
      within(screen.getByTestId('league-last-week')).getByRole('img', {
        name: 'Mentalista de la semana',
      }),
    ).toBeDefined();
    expect(screen.queryByTestId('league-this-week-ranking')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a la liga' }));
    expect(await screen.findByTestId('league-home')).toBeDefined();
  });

  it('should show the titles of the week that closed between its Mentalist and its final ranking', async () => {
    // Act
    await renderLeague(
      fakeRoomApi(
        asMember({
          lastWeek: {
            monday: '2026-11-23',
            sunday: '2026-11-29',
            ranking: [
              { playerId: 'marta', points: 412, position: 1, mentalist: true },
              { playerId: 'luis', points: 300, position: 2, mentalist: false },
            ],
            justClosed: true,
            titles: [
              {
                title: 'almas-gemelas',
                winners: [{ playerIds: ['ana', 'luis'], count: 9, of: 10 }],
                runnersUp: [],
              },
              {
                title: 'verso-suelto',
                winners: [{ playerIds: ['marta'], count: 4, of: 6 }],
                runnersUp: [{ playerIds: ['luis'], count: 1, of: 6 }],
              },
            ],
          },
        }),
      ),
      '/league/league-1?week=last',
    );

    // Assert
    const titles = await screen.findByTestId('league-week-titles');
    expect(within(titles).getByRole('heading', { name: 'Títulos de la semana' })).toBeDefined();
    expect(
      within(titles)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual([
      'Almas gemelasAna y Luis (tú)Se acertaron 9 de 10 votos',
      'Verso sueltoMartaCon la minoría en 4 de 6 dilemas',
    ]);
    const sections = [...screen.getByTestId('league-week').querySelectorAll('section')];
    expect(sections.map((section) => section.dataset.testid ?? section.className)).toEqual([
      'league-mentalist',
      'league-week-titles',
      expect.stringContaining('ranking'),
    ]);
  });

  it('should not show the Mentalist of the week once Monday is over', async () => {
    // Act
    await renderLeague(
      fakeRoomApi(
        asMember({
          lastWeek: {
            monday: '2026-11-23',
            sunday: '2026-11-29',
            ranking: [{ playerId: 'marta', points: 412, position: 1, mentalist: true }],
            justClosed: false,
            titles: [],
          },
        }),
      ),
    );

    // Assert
    await screen.findByTestId('league-home');
    expect(screen.queryByTestId('league-mentalist')).toBeNull();
  });

  it('should say on its home that there is no daily dilemma today, with the ranking of the week', async () => {
    // Act
    await renderLeague(fakeRoomApi(asMember({ today: [] })));

    // Assert
    expect((await screen.findByTestId('league-no-dilemma')).textContent).toBe(
      'Hoy no hay dilema del día.',
    );
    expect(screen.getByTestId('league-this-week-ranking')).toBeDefined();
  });

  it('should go back to the home of the app from its home', async () => {
    // Arrange
    const { location } = await renderLeague(fakeRoomApi(asMember()));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Volver al inicio' }));

    // Assert
    await waitFor(() => expect(location()).toBe(HOME_PATH));
  });

  it('should report today’s dilemma once from the menu, telling nobody in the league', async () => {
    // Arrange
    const reportLeagueDilemma = vi.fn(async () => {});
    const getLeague = vi
      .fn()
      .mockResolvedValueOnce(league())
      .mockResolvedValue(league({ today: [today({ reported: true })] }));
    await renderLeague(
      fakeRoomApi({ ...asMember(), league: getLeague, reportLeagueDilemma }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reportar este dilema' }));

    // Act
    expect(await screen.findByText('Nadie de la liga lo sabrá.')).toBeDefined();
    fireEvent.click(screen.getByRole('radio', { name: 'Ofensivo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    // Assert
    await waitFor(() =>
      expect(reportLeagueDilemma).toHaveBeenCalledWith('league-1', {
        ambience: 'classic',
        reason: 'offensive',
        language: 'es',
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    expect(await screen.findByText('Ya reportaste este dilema')).toBeDefined();
  });

  it('should offer on the menu of its home only what can be done with the league', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember()));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Assert
    const menu = screen.getByRole('dialog');
    expect(within(menu).getByRole('button', { name: 'Avisar a la liga' })).toBeDefined();
    expect(within(menu).queryByRole('button', { name: 'Reportar este dilema' })).toBeNull();
    expect(within(menu).queryByRole('button', { name: 'Volver a la liga' })).toBeNull();
    expect(within(menu).queryByRole('button', { name: 'Miembros' })).toBeNull();
  });

  it('should go back to the league from the menu of a daily dilemma', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember()), '/league/league-1?dilemma=classic');
    await screen.findByText('Los del insti · Dilema del día');
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));

    // Act
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Volver a la liga' }),
    );

    // Assert
    expect(await screen.findByTestId('league-home')).toBeDefined();
  });

  it('should say for a moment that the invitation was copied, on opening the league just created', async () => {
    // Arrange
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { locationState } = await renderLeague(fakeRoomApi(asMember()), {
      pathname: '/league/league-1',
      state: { copied: true },
    });
    const shown = await screen.findByText('Enlace copiado');
    // Gone from the history at once: coming back to the league does not say it again.
    await waitFor(() => expect(locationState()).toBeNull());

    // Act
    await vi.advanceTimersByTimeAsync(THANKS_MS);

    // Assert
    expect(shown).toBeDefined();
    await waitFor(() => expect(screen.queryByText('Enlace copiado')).toBeNull());
  });

  it('should take a report as made while it is on its way, and offer it again if it fails', async () => {
    // Arrange
    let fail: (reason: Error) => void = () => undefined;
    const reportLeagueDilemma = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    await renderLeague(
      fakeRoomApi({ ...asMember(), league: vi.fn(async () => league()), reportLeagueDilemma }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reportar este dilema' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Ofensivo' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    // Assert
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    expect(await screen.findByText('Ya reportaste este dilema')).toBeDefined();
    expect(screen.queryByText('Gracias, lo revisaremos.')).toBeNull();
    fail(new Error('offline'));
    expect(await screen.findByRole('button', { name: 'Reportar este dilema' })).toBeDefined();
    expect(await screen.findByText('Algo ha fallado. Inténtalo otra vez.')).toBeDefined();
  });

  it('should thank for a report only once it is sent, and say so when it fails', async () => {
    // Arrange
    const reportLeagueDilemma = vi.fn(async () => {
      throw new Error('offline');
    });
    await renderLeague(
      fakeRoomApi({ ...asMember(), league: vi.fn(async () => league()), reportLeagueDilemma }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reportar este dilema' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Ofensivo' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Algo ha fallado. Inténtalo otra vez.',
    );
    expect(screen.queryByText('Gracias, lo revisaremos.')).toBeNull();
  });

  it('should offer first in the menu to sign in, and go back to the league after it', async () => {
    // Arrange
    const { location, locationState } = await renderLeague(
      fakeRoomApi({ ...asMember(), league: vi.fn(async () => league()) }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    const items = within(screen.getByRole('dialog')).getAllByRole('button');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Entrar o crear cuenta' }));

    // Assert
    expect(items[0]?.getAttribute('aria-label')).toBe('Entrar o crear cuenta');
    await waitFor(() => expect(location()).toBe('/sign-in'));
    expect(locationState()).toEqual({ returnTo: '/league/league-1' });
  });

  it('should leave the league once confirmed, with staying as the main answer', async () => {
    // Arrange
    const leaveLeague = vi.fn(async () => {});
    const { location } = await renderLeague(fakeRoomApi({ ...asMember(), leaveLeague }));
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la liga' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Salir de «Los del insti»?' });
    const said = dialog.textContent;
    const answers = within(dialog)
      .getAllByRole('button')
      .map(({ textContent }) => textContent);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salir de la liga' }));

    // Assert
    expect(said).toContain('Pierdes tus puntos y la respuesta de hoy.');
    expect(said).not.toContain('pasará a gestionar la liga');
    expect(answers).toEqual(['Seguir en la liga', 'Descansar', 'Salir de la liga']);
    await waitFor(() => expect(leaveLeague).toHaveBeenCalledWith('league-1'));
    await waitFor(() => expect(location()).toBe(HOME_PATH));
  });

  it('should say who will manage the league when whoever manages it leaves', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember({ youId: 'ana' })));
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la liga' }));

    // Assert
    const dialog = await screen.findByRole('dialog', { name: '¿Salir de «Los del insti»?' });
    expect(within(dialog).getByText('Luis pasará a gestionar la liga.')).toBeDefined();
  });

  it('should rest from the menu at once, and say so on the home of the league', async () => {
    // Arrange
    const restInLeague = vi.fn(async () => {});
    const read = vi
      .fn<() => Promise<ReturnType<typeof league>>>()
      .mockResolvedValueOnce(league())
      .mockResolvedValue(resting());
    const { location } = await renderLeague(
      fakeRoomApi({ ...asMember(), league: read, restInLeague }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Descansar' }));

    // Assert
    expect((await screen.findByTestId('league-resting')).textContent).toContain(
      'Estás descansando',
    );
    expect(restInLeague).toHaveBeenCalledExactlyOnceWith('league-1');
    expect(location()).toBe('/league/league-1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should rest instead of leaving', async () => {
    // Arrange
    const restInLeague = vi.fn(async () => {});
    await renderLeague(fakeRoomApi({ ...asMember(), restInLeague }));
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la liga' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Salir de «Los del insti»?' });

    // Act
    fireEvent.click(within(dialog).getByRole('button', { name: 'Descansar' }));

    // Assert
    await waitFor(() => expect(restInLeague).toHaveBeenCalledWith('league-1'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('should not offer to rest to who already rests', async () => {
    // Arrange
    const alreadyResting = resting();
    await renderLeague(fakeRoomApi(asMember({ members: alreadyResting.members })));
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    const onMenu = screen.queryByRole('button', { name: 'Descansar' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la liga' }));

    // Assert
    const dialog = await screen.findByRole('dialog', { name: '¿Salir de «Los del insti»?' });
    expect(onMenu).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Descansar' })).toBeNull();
    expect(dialog.textContent).not.toContain('Si descansas');
  });

  it('should delete the league, once confirmed, when nobody else is in it', async () => {
    // Arrange
    const leaveLeague = vi.fn(async () => {});
    const { location } = await renderLeague(
      fakeRoomApi({
        ...asMember({ founderId: 'luis', members: [member('luis', 'Luis')] }),
        leaveLeague,
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    const others = ['Avisar a la liga', 'Descansar', 'Salir de la liga'].map((name) =>
      screen.queryByRole('button', { name }),
    );

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar la liga' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Eliminar «Los del insti»?' });
    const answers = within(dialog)
      .getAllByRole('button')
      .map(({ textContent }) => textContent);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar la liga' }));

    // Assert
    expect(others).toEqual([null, null, null]);
    expect(answers).toEqual(['Seguir en la liga', 'Eliminar la liga']);
    await waitFor(() => expect(leaveLeague).toHaveBeenCalledWith('league-1'));
    await waitFor(() => expect(location()).toBe(HOME_PATH));
  });

  it('should say who rests among the members, the member too', async () => {
    // Arrange
    await renderLeague(
      fakeRoomApi(
        asMember({
          members: [...resting().members, member('pablo', 'Pablo', { resting: true })],
        }),
      ),
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: /4 miembros/ }));

    // Assert
    const sheet = await screen.findByTestId('league-members');
    expect(sheet.querySelector('[data-member="Luis"]')?.textContent).toContain('Estás descansando');
    expect(sheet.querySelector('[data-member="Pablo"]')?.textContent).toContain('Descansa');
  });

  it('should let whoever manages it take a member out and bring them back, from its members', async () => {
    // Arrange
    const takeOutOfLeague = vi.fn(async () => {});
    const bringBackToLeague = vi.fn(async () => {});
    await renderLeague(
      fakeRoomApi({
        ...asMember({
          youId: 'ana',
          takenOut: [{ memberId: 'pablo', nickname: 'Pablo', avatar: league().members[0]!.avatar }],
        }),
        takeOutOfLeague,
        bringBackToLeague,
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: /3 miembros/ }));
    const members = await screen.findByTestId('league-members');

    // Act
    fireEvent.click(
      within(members.querySelector('[data-member="Luis"]') as HTMLElement).getByRole('button', {
        name: 'Sacar a Luis',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: '¿Sacar a Luis de la liga?' });
    expect(dialog.querySelector('[data-face]')).not.toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Sacar a Luis' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '¿Sacar a Luis de la liga?' })).toBeNull(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Volver a meter a Pablo' }));

    // Assert
    await waitFor(() => expect(takeOutOfLeague).toHaveBeenCalledWith('league-1', 'luis'));
    await waitFor(() => expect(bringBackToLeague).toHaveBeenCalledWith('league-1', 'pablo'));
  });

  it('should show everyone who has answered today, but let only whoever manages it take members out', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember({ today: [answeredToday()] })));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: /3 miembros/ }));

    // Assert
    const members = await screen.findByTestId('league-members');
    expect(members.querySelector('[data-member="Ana"]')?.textContent).toContain(
      'Ha respondido hoy',
    );
    expect(members.querySelector('[data-member="Marta"]')?.textContent).toContain(
      'Le falta responder hoy',
    );
    expect(within(members).queryByRole('button', { name: /^Sacar/ })).toBeNull();
    expect(within(members).queryByText('Solo lo ve quien gestiona la liga.')).toBeNull();
    expect(within(members).queryByText('En la liga')).toBeNull();
  });

  it('should show the member first, and when those who stopped playing last answered', async () => {
    // Arrange
    const members = league().members;
    await renderLeague(
      fakeRoomApi(
        asMember({
          today: [answeredToday()],
          members: [
            members[0]!,
            members[1]!,
            { ...members[2]!, inactive: true, lastAnsweredOn: '2026-11-24' },
            member('sara', 'Sara', { inactive: true }),
          ],
        }),
      ),
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: /4 miembros/ }));

    // Assert
    const sheet = await screen.findByTestId('league-members');
    const rows = [...sheet.querySelectorAll('[data-member]')];
    expect(rows.map((row) => row.getAttribute('data-member'))).toEqual([
      'Luis',
      'Ana',
      'Marta',
      'Sara',
    ]);
    expect(rows[0]?.textContent).toContain('Has respondido hoy');
    expect(rows[2]?.textContent).toContain('Respondió por última vez el 24 de noviembre');
    expect(rows[3]?.textContent).toContain('Aún no ha respondido ningún día');
  });

  it('should let the member change their nickname and avatar from their own row', async () => {
    // Arrange
    const changeLeagueProfile = vi.fn(async () => {});
    await renderLeague(fakeRoomApi({ ...asMember(), changeLeagueProfile }));
    fireEvent.click(await screen.findByRole('button', { name: /3 miembros/ }));
    const members = await screen.findByTestId('league-members');

    const ownRow = within(members).getByRole('button', {
      name: 'Luis (tú). Toca para cambiar tu nombre y tu avatar',
    });
    const described = document.getElementById(ownRow.getAttribute('aria-describedby') ?? '');

    // Act
    fireEvent.click(ownRow);
    const sheet = await screen.findByRole('dialog', { name: 'Tu nombre y avatar' });
    fireEvent.change(within(sheet).getByLabelText('Tu nombre'), { target: { value: 'Luisito' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Guardar' }));

    // Assert
    expect(described?.textContent).toBe('Te falta responder hoy');
    await waitFor(() =>
      expect(changeLeagueProfile).toHaveBeenCalledWith('league-1', 'Luisito', AVATAR),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Tu nombre y avatar' })).toBeNull(),
    );
  });

  it('should not let the member take the nickname of another member, nor one the league refuses', async () => {
    // Arrange
    const changeLeagueProfile = vi.fn(async () => {
      throw new RoomApiError('nickname-in-the-league');
    });
    await renderLeague(fakeRoomApi({ ...asMember(), changeLeagueProfile }));
    fireEvent.click(await screen.findByRole('button', { name: /3 miembros/ }));
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Luis (tú). Toca para cambiar tu nombre y tu avatar',
      }),
    );
    const sheet = await screen.findByRole('dialog', { name: 'Tu nombre y avatar' });
    const field = within(sheet).getByLabelText('Tu nombre');

    // Act
    fireEvent.change(field, { target: { value: 'ana' } });
    const withMember = within(sheet).getByRole('button', { name: 'Guardar' });
    const memberMessage = within(sheet).queryByRole('alert')?.textContent;
    fireEvent.change(field, { target: { value: 'Pablo' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Guardar' }));

    // Assert
    expect(withMember).toHaveProperty('disabled', true);
    expect(memberMessage).toBe('ana ya está en la liga.');
    expect(within(sheet).queryByText(/aparecen desactivados/)).toBeNull();
    expect(await within(sheet).findByRole('alert')).toHaveProperty(
      'textContent',
      'Pablo ya está en la liga.',
    );
    expect(changeLeagueProfile).toHaveBeenCalledTimes(1);
  });
});

describe('LeagueScreen, when the league changes while a member answers', () => {
  const PABLO = member('pablo', 'Pablo');

  function predict(name: string, option: string) {
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: `El voto de ${name}` })).getByRole('radio', {
        name: option,
      }),
    );
  }

  function predicted(name: string, option: string) {
    return within(screen.getByRole('radiogroup', { name: `El voto de ${name}` }))
      .getByRole('radio', { name: option })
      .getAttribute('aria-checked');
  }

  it('should keep the vote and the predictions when someone joined meanwhile, and ask only for theirs', async () => {
    // Arrange
    const answerLeagueDay = vi
      .fn<() => Promise<{ offerReminder: boolean }>>()
      .mockRejectedValueOnce(new RoomApiError('predictions-missing'))
      .mockResolvedValue({ offerReminder: false });
    const read = vi
      .fn<() => Promise<ReturnType<typeof league>>>()
      .mockResolvedValueOnce(league())
      .mockResolvedValue(league({ members: [...league().members, PABLO] }));
    await renderLeague(
      fakeRoomApi({
        leaguePreview: vi.fn(async () => preview({ member: true })),
        league: read,
        answerLeagueDay,
      }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    predict('Ana', 'Decir la verdad');
    predict('Marta', 'Mentir por él');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    expect(await screen.findByRole('radiogroup', { name: 'El voto de Pablo' })).toBeDefined();
    expect(predicted('Ana', 'Decir la verdad')).toBe('true');
    expect(predicted('Marta', 'Mentir por él')).toBe('true');
    expect(screen.getByRole('button', { name: 'Falta 1 respuesta' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(screen.queryByRole('alert')).toBeNull();

    predict('Pablo', 'Decir la verdad');
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));
    await waitFor(() =>
      expect(answerLeagueDay).toHaveBeenLastCalledWith(
        'league-1',
        expect.objectContaining({
          optionId: 'lie',
          votePredictions: [
            { playerId: 'ana', vote: 'truth' },
            { playerId: 'marta', vote: 'lie' },
            { playerId: 'pablo', vote: 'truth' },
          ],
        }),
      ),
    );
  });

  it('should keep the answer without who left meanwhile, ready to send again', async () => {
    // Arrange
    const answerLeagueDay = vi
      .fn<() => Promise<{ offerReminder: boolean }>>()
      .mockRejectedValueOnce(new RoomApiError('player-not-predictable'))
      .mockResolvedValue({ offerReminder: false });
    const read = vi
      .fn<() => Promise<ReturnType<typeof league>>>()
      .mockResolvedValueOnce(league())
      .mockResolvedValue(
        league({ members: league().members.filter(({ memberId }) => memberId !== 'marta') }),
      );
    await renderLeague(
      fakeRoomApi({
        leaguePreview: vi.fn(async () => preview({ member: true })),
        league: read,
        answerLeagueDay,
      }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    predict('Ana', 'Decir la verdad');
    predict('Marta', 'Mentir por él');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));
    await waitFor(() =>
      expect(screen.queryByRole('radiogroup', { name: 'El voto de Marta' })).toBeNull(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    expect(predicted('Ana', 'Decir la verdad')).toBe('true');
    await waitFor(() =>
      expect(answerLeagueDay).toHaveBeenLastCalledWith(
        'league-1',
        expect.objectContaining({
          optionId: 'lie',
          votePredictions: [{ playerId: 'ana', vote: 'truth' }],
        }),
      ),
    );
  });

  it('should keep the answer and say so when the server fails for anything else', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => {
      throw new Error('offline');
    });
    await renderLeague(
      fakeRoomApi({ ...asMember(), answerLeagueDay }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    predict('Ana', 'Decir la verdad');
    predict('Marta', 'Mentir por él');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(predicted('Ana', 'Decir la verdad')).toBe('true');
    expect(screen.getByRole('button', { name: 'Listo' })).toHaveProperty('disabled', false);
  });

  it('should keep the answer when the league cannot be read again either', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => {
      throw new Error('offline');
    });
    const read = vi
      .fn(async () => league())
      .mockResolvedValueOnce(league())
      .mockRejectedValue(new Error('offline'));
    await renderLeague(
      fakeRoomApi({ ...asMember(), league: read, answerLeagueDay }),
      '/league/league-1?dilemma=classic',
    );
    fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    predict('Ana', 'Decir la verdad');
    predict('Marta', 'Mentir por él');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    // Assert
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(predicted('Ana', 'Decir la verdad')).toBe('true');
    expect(predicted('Marta', 'Mentir por él')).toBe('true');
  });

  it('should ask what who came in will vote while they have not answered, with a way back to the reveal', async () => {
    // Arrange
    const predictLeagueDay = vi.fn(async () => {});
    await renderLeague(
      fakeRoomApi({
        predictLeagueDay,
        ...asMember({
          members: [...league().members, PABLO],
          today: [answeredToday({ missing: ['marta', 'pablo'], toPredict: ['pablo'] })],
        }),
      }),
    );
    const card = await screen.findByTestId('league-today');
    expect(
      within(card).getByText(
        'Aún no ha respondido. Predice su voto para sumar puntos cuando responda.',
      ),
    ).toBeDefined();

    // Act
    fireEvent.click(within(card).getByRole('button', { name: 'Predecir a Pablo' }));

    // Assert
    expect(
      await screen.findByRole('heading', { name: '¿Qué crees que votará Pablo?' }),
    ).toBeDefined();
    expect(
      screen.getByText(
        'Pablo ha entrado en la liga después de que respondieras. Predice su voto para sumar puntos cuando responda.',
      ),
    ).toBeDefined();
    predict('Pablo', 'Decir la verdad');
    expect(screen.queryByRole('button', { name: 'Ver su voto' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Listo' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Volver a la revelación' }));
    expect(await screen.findByText(headLabel('Los del insti · Revelación en curso'))).toBeDefined();
    expect(predictLeagueDay).not.toHaveBeenCalled();
  });

  it('should say that only some of those who came in have answered', async () => {
    // Arrange
    const quique = { ...PABLO, memberId: 'quique', nickname: 'Quique' };

    // Act
    await renderLeague(
      fakeRoomApi(
        asMember({
          members: [...league().members, PABLO, quique],
          today: [
            answeredToday({
              answered: ['ana', 'luis', 'quique'],
              missing: ['marta', 'pablo'],
              toPredict: ['pablo', 'quique'],
            }),
          ],
        }),
      ),
    );

    // Assert
    const card = await screen.findByTestId('league-today');
    expect(
      within(card).getByText(
        'Algunos ya han respondido. Predice sus votos para ver los suyos y sumar puntos.',
      ),
    ).toBeDefined();
  });

  it('should not say that a member guessed nobody while nobody they predicted has answered', async () => {
    // Arrange, Act
    await renderLeague(
      fakeRoomApi(
        asMember({
          today: [
            answeredToday({
              answered: ['luis'],
              missing: ['ana', 'marta'],
              reveal: reveal({
                day: '2026-12-03',
                final: false,
                votes: [{ memberId: 'luis', vote: 'lie' }],
                votePredictions: [],
                points: [{ memberId: 'luis', points: 0 }],
              }),
            }),
          ],
        }),
      ),
      '/league/league-1?dilemma=classic',
    );

    // Assert
    const guesses = await screen.findByTestId('league-guesses');
    expect(within(guesses).getByText('Aún no hay votos que acertar')).toBeDefined();
    expect(within(guesses).queryByText('No acertó a nadie')).toBeNull();
  });
});
