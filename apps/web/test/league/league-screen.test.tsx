import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NICKNAME_MAX_LENGTH } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { HOME_PATH } from '../../src/home-path.ts';
import { THANKS_MS } from '../../src/game/report-thanks.tsx';
import { CreateLeagueScreen } from '../../src/league/create-league-screen.tsx';
import { LeagueScreen } from '../../src/league/league-screen.tsx';
import { RoomApiError } from '../../src/room/room-api.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { AVATAR, league, preview, reveal, today } from './league-fixtures.ts';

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

  it('should tell whoever was taken out who took them out', async () => {
    // Act
    await renderLeague(fakeRoomApi({ leaguePreview: async () => preview({ takenOut: true }) }));

    // Assert
    expect(
      await screen.findByRole('heading', { name: 'Ana te ha sacado de «Los del insti»' }),
    ).toBeDefined();
  });
});

describe('LeagueScreen, for a member', () => {
  it('should vote and predict every other member who plays, and answer the day', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => {});
    await renderLeague(fakeRoomApi({ ...asMember(), answerLeagueDay }));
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
      }),
    );
  });

  it('should only predict with the vote of the day given alone, under the question', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => {});
    await renderLeague(
      fakeRoomApi({
        ...asMember({ today: [today({ yourVoteOfTheDay: 'truth' })] }),
        answerLeagueDay,
      }),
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

  it('should predict who came in after answering, under the question, to see their vote', async () => {
    // Arrange
    const predictLeagueDay = vi.fn(async () => {});
    const pablo = { memberId: 'pablo', nickname: 'Pablo', avatar: AVATAR, inactive: false };
    await renderLeague(
      fakeRoomApi({
        predictLeagueDay,
        ...asMember({
          members: [...league().members, pablo],
          today: [answeredToday({ answered: ['ana', 'luis', 'pablo'], toPredict: ['pablo'] })],
        }),
      }),
    );
    expect(await screen.findByText('Pablo ha entrado en la liga')).toBeDefined();
    expect(screen.getByTestId('league-locked').dataset.member).toBe('Pablo');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Predecir a Pablo' }));
    fireEvent.click(
      within(await screen.findByRole('radiogroup', { name: 'El voto de Pablo' })).getByRole(
        'radio',
        { name: 'Decir la verdad' },
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ver su voto' }));

    // Assert
    expect(screen.getByRole('heading', { name: '¿Qué crees que votó Pablo?' })).toBeDefined();
    expect(screen.getByTestId('dilemma-text').textContent).toBe(
      'Tu jefa te pregunta si tu amigo llegó tarde ayer.',
    );
    await waitFor(() =>
      expect(predictLeagueDay).toHaveBeenCalledWith('league-1', {
        day: '2026-12-03',
        ambience: 'classic',
        votePredictions: [{ playerId: 'pablo', vote: 'truth' }],
      }),
    );
  });

  it('should go from the reveal of one daily dilemma to the other still to answer', async () => {
    // Arrange
    const answerLeagueDay = vi.fn(async () => {});
    await renderLeague(
      fakeRoomApi({
        answerLeagueDay,
        ...asMember({
          dailyDilemmas: ['classic', 'spicy'],
          today: [answeredToday(), today({ ambience: 'spicy' })],
        }),
      }),
      '/league/league-1?dilemma=classic',
    );
    expect(await screen.findByText(headLabel('Los del insti · Revelación en curso'))).toBeDefined();

    // Act
    fireEvent.click(screen.getByRole('tab', { name: 'Picante · Por responder' }));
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

  it('should show the reveal of the day before as that of a game: votes, who guessed whom and the points', async () => {
    // Act
    await renderLeague(fakeRoomApi(asMember({ previous: [reveal()] })));

    // Assert
    expect(await screen.findByText(headLabel('Los del insti · Revelación del día'))).toBeDefined();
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
    expect(screen.queryByText('Aún hay pocas respuestas')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Jugar el dilema de hoy' }));
    expect(await screen.findByText('Los del insti · Dilema del día')).toBeDefined();
  });

  it('should show the reveal of the day before also when the home opens it on a daily dilemma', async () => {
    // Act
    await renderLeague(
      fakeRoomApi(asMember({ previous: [reveal()] })),
      '/league/league-1?dilemma=classic',
    );

    // Assert
    expect(await screen.findByText(headLabel('Los del insti · Revelación del día'))).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Jugar el dilema de hoy' }));
    expect(await screen.findByText('Los del insti · Dilema del día')).toBeDefined();
  });

  it('should like the dilemma of the reveal of the day', async () => {
    // Arrange
    const likeLeagueDilemma = vi.fn(async () => {});
    const member = asMember({ previous: [reveal()] });
    await renderLeague(fakeRoomApi({ ...member, likeLeagueDilemma }));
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

  it('should show the Mentalist of the week that closed and the ranking of the new one', async () => {
    // Arrange
    await renderLeague(
      fakeRoomApi(
        asMember({
          today: [answeredToday()],
          lastWeek: {
            monday: '2026-11-23',
            sunday: '2026-11-29',
            ranking: [
              { playerId: 'marta', points: 412, position: 1, mentalist: true },
              { playerId: 'luis', points: 300, position: 2, mentalist: false },
            ],
          },
          week: {
            monday: '2026-11-30',
            sunday: '2026-12-06',
            ranking: [{ playerId: 'luis', points: 0, position: 1, mentalist: false }],
          },
        }),
      ),
    );

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Clasificación de la semana' }));

    // Assert
    expect(screen.getByTestId('league-mentalist').dataset.member).toBe('Marta');
    expect(screen.getByRole('heading', { level: 1, name: 'Marta' })).toBeDefined();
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
    expect(screen.getByTestId('league-this-week-ranking').textContent).toContain('0 puntos');
    expect(screen.getByRole('button', { name: 'Compartir' })).toBeDefined();
  });

  it('should go back from the week to the day with the arrow, with nothing that closes it twice', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember({ today: [answeredToday()] })));
    fireEvent.click(await screen.findByRole('button', { name: 'Clasificación de la semana' }));
    await screen.findByTestId('league-week');

    // Act
    expect(screen.queryByRole('button', { name: 'Cerrar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));

    // Assert
    expect(await screen.findByTestId('league-reveal')).toBeDefined();
    expect(screen.queryByTestId('league-week')).toBeNull();
  });

  it('should report today’s dilemma once from the menu, telling nobody in the league', async () => {
    // Arrange
    const reportLeagueDilemma = vi.fn(async () => {});
    const getLeague = vi
      .fn()
      .mockResolvedValueOnce(league())
      .mockResolvedValue(league({ today: [today({ reported: true })] }));
    await renderLeague(fakeRoomApi({ ...asMember(), league: getLeague, reportLeagueDilemma }));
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

  it('should open the ranking of the week from the menu before answering the day', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember()));
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Clasificación de la semana' }));

    // Assert
    expect(await screen.findByTestId('league-week')).toBeDefined();
  });

  it('should leave the league once confirmed', async () => {
    // Arrange
    const leaveLeague = vi.fn(async () => {});
    const { location } = await renderLeague(fakeRoomApi({ ...asMember(), leaveLeague }));
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la liga' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Salir de la liga' }));

    // Assert
    await waitFor(() => expect(leaveLeague).toHaveBeenCalledWith('league-1'));
    await waitFor(() => expect(location()).toBe(HOME_PATH));
  });

  it('should let whoever manages it take a member out and bring them back', async () => {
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
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Miembros' }));
    const members = await screen.findByTestId('league-members');

    // Act
    fireEvent.click(
      within(members.querySelector('[data-member="Luis"]') as HTMLElement).getByRole('button', {
        name: 'Sacar',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: '¿Sacar a Luis de la liga?' });
    expect(dialog.querySelector('[data-face]')).not.toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Sacar a Luis' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '¿Sacar a Luis de la liga?' })).toBeNull(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Volver a meter' }));

    // Assert
    await waitFor(() => expect(takeOutOfLeague).toHaveBeenCalledWith('league-1', 'luis'));
    await waitFor(() => expect(bringBackToLeague).toHaveBeenCalledWith('league-1', 'pablo'));
  });

  it('should not offer the members to whoever does not manage it', async () => {
    // Arrange
    await renderLeague(fakeRoomApi(asMember()));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));

    // Assert
    expect(screen.queryByRole('button', { name: 'Miembros' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Avisar a la liga' })).toBeDefined();
  });
});
