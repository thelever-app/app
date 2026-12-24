import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnderEighteenProvider } from '../../src/first-access/device-age.tsx';
import { RoomApiError, type RoomApi } from '../../src/room/room-api.ts';
import { SendScreen } from '../../src/sent-game/send-screen.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { aSentGame } from '../support/sent-game.ts';

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function renderSend(
  api = fakeRoomApi(),
  at: string | { pathname: string; state: unknown } = '/send',
) {
  return renderAtRoute(
    <UnderEighteenProvider underEighteen={false}>
      <SendScreen />
    </UnderEighteenProvider>,
    { api, at },
  );
}

function addMember(nickname: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Apodo de otra persona' }), {
    target: { value: nickname },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));
}

describe('SendScreen', () => {
  it('should ask who plays first, with the nickname of the sender and those of the others', async () => {
    // Arrange
    await renderSend();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    const disabledBefore = (
      screen.getByRole('button', { name: 'Añade al menos a una persona' }) as HTMLButtonElement
    ).disabled;

    // Act
    addMember('Luis');

    // Assert
    expect(screen.getByRole('heading', { name: '¿Quién juega?' })).toBeDefined();
    expect(disabledBefore).toBe(true);
    expect(screen.getByRole('button', { name: 'Quitar a Luis' })).toBeDefined();
    expect((screen.getByRole('button', { name: 'Siguiente' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('should say why a nickname already in the group cannot be added', async () => {
    // Arrange
    await renderSend();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');

    // Act
    fireEvent.change(screen.getByRole('textbox', { name: 'Apodo de otra persona' }), {
      target: { value: ' luis ' },
    });

    // Assert
    const add = screen.getByRole('button', { name: 'Añadir' }) as HTMLButtonElement;
    const notice = screen.getByText('Ya está en el grupo');
    expect(add.disabled).toBe(true);
    expect(notice.getAttribute('role')).toBe('status');
    expect(add.getAttribute('aria-describedby')).toBe(notice.id);
  });

  it('should lock the switch «Sin filtros» for two people', async () => {
    // Arrange
    await renderSend();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Assert
    expect(screen.getByRole('heading', { name: '¿Qué ambiente queréis?' })).toBeDefined();
    expect(
      (screen.getByRole('switch', { name: /^Sin filtros/ }) as HTMLInputElement).disabled,
    ).toBe(true);
    expect((screen.getByRole('radio', { name: /^Picante/ }) as HTMLInputElement).disabled).toBe(
      false,
    );
    expect(screen.getByText('Necesita 3 personas')).toBeDefined();
  });

  it('should send the ambience as it is, share its link and ask the sender to vote', async () => {
    // Arrange
    // At 9:00 on the device, the deadline of 3 days ends on Sunday, at 9:00.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 3, 9, 0));
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    const { location } = await renderSend(fakeRoomApi({ sendGame }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame).toHaveBeenCalledWith(
      expect.objectContaining({
        nickname: 'Ana',
        members: ['Luis'],
        ambience: 'classic',
        deadlineHours: 72,
        predictions: 'everyone',
        deadlineText: 'el domingo a las 9:00',
        dilemmaLanguage: 'es',
      }),
    );
    expect(sendGame.mock.calls[0]![0]).not.toHaveProperty('settings');
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0]![0]).toMatch(
      /^Ana os ha enviado una partida de TheLever\. Votad antes del domingo a las 9:00\n.+\/sent\/test-sent-game-id$/,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Votar ahora' }));
    expect(location()).toBe('/sent/test-sent-game-id');
  });

  it('should send Spicy no filter with the switch turned on before the tone', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    await renderSend(fakeRoomApi({ sendGame }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    addMember('Marta');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('switch', { name: /^Sin filtros/ }));
    const waitsForTheTone = (
      screen.getByRole('button', { name: 'Elige un ambiente' }) as HTMLButtonElement
    ).disabled;
    fireEvent.click(screen.getByRole('radio', { name: /^Picante/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    expect(waitsForTheTone).toBe(true);
    await waitFor(() => expect(sendGame).toHaveBeenCalled());
    expect(sendGame).toHaveBeenCalledWith(expect.objectContaining({ ambience: 'spicy-no-filter' }));
  });

  it('should let the sender manage the game from the menu as soon as it is sent', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    }));
    let closed = false;
    const sentGame = vi.fn(async () => aSentGame({ closed }));
    const stopWaiting = vi.fn(async () => {});
    const closeNow = vi.fn(async () => {
      closed = true;
    });
    const { location } = await renderSend(
      fakeRoomApi({ sendGame, sentGame, stopWaiting, closeNow }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    addMember('Marta');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    await waitFor(() => expect(sentGame).toHaveBeenCalled());
    const openManaging = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Gestionar la partida' }));
      return screen.findByRole('dialog', { name: 'Gestionar la partida' });
    };

    // Act
    const manage = await openManaging();
    fireEvent.click(within(manage).getByRole('button', { name: 'Dejar de esperar a Luis' }));
    await waitFor(() =>
      expect(stopWaiting).toHaveBeenCalledWith('test-sent-game-id', 'test-luis', false),
    );
    const close = within(manage).getByRole('button', { name: 'Cerrar ya y ver el resultado' });
    await waitFor(() => expect(close).toHaveProperty('disabled', false));
    fireEvent.click(close);
    const closeDialog = await screen.findByRole('dialog', { name: '¿Cerrar la partida ya?' });
    fireEvent.click(within(closeDialog).getByRole('button', { name: 'Cerrar y ver el resultado' }));

    // Assert
    expect(sentGame.mock.calls.length).toBeGreaterThanOrEqual(3);
    await waitFor(() => expect(closeNow).toHaveBeenCalledWith('test-sent-game-id'));
    await waitFor(() => expect(location()).toBe('/sent/test-sent-game-id'));
  });

  it('should say the link was copied where the device has no share sheet', async () => {
    // Arrange
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    await renderSend(fakeRoomApi({ sendGame }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(await screen.findByRole('button', { name: 'Enlace copiado' })).toBeDefined();
  });

  it('should send the name of the game, and say it in the message to the group', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 3, 9, 0));
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    await renderSend(fakeRoomApi({ sendGame }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre de la partida (opcional)' }), {
      target: { value: 'Cena del viernes ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame).toHaveBeenCalledWith(expect.objectContaining({ name: 'Cena del viernes' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0]![0]).toMatch(
      /^Ana os ha enviado «Cena del viernes», una partida de TheLever\. Votad antes del domingo a las 9:00\n/,
    );
  });

  it('should go back a step with what was written, as the gesture of the phone does', async () => {
    // Arrange
    await renderSend();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByRole('radio', { name: /^Clásico/ });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Paso anterior' }));

    // Assert
    expect(await screen.findByRole('textbox', { name: 'Tu apodo' })).toHaveProperty('value', 'Ana');
    expect(screen.getByRole('list', { name: 'Los demás' }).textContent).toContain('Luis');
  });

  it('should send the settings once the sender changes them, with the deadline chosen', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    }));
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
    await renderSend(fakeRoomApi({ sendGame }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('radio', { name: '1 semana' }));
    fireEvent.click(screen.getByRole('switch', { name: /Incluir dilemas nuevos/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame).toHaveBeenCalledWith(
      expect.objectContaining({
        deadlineHours: 168,
        settings: expect.objectContaining({ newDilemmas: false, variant: 'nominal' }),
      }),
    );
  });

  /** Ana writes that many others and goes on to the settings of a Classic game. */
  async function toTheSettingsWith(others: number, api = fakeRoomApi()) {
    await renderSend(api);
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    for (let number = 1; number <= others; number++) addMember(`Persona ${number}`);
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  }

  it.each([
    [5, 'Todos'],
    [6, '3 por dilema'],
  ])(
    'should have a game of %i others predict as the settings come, «%s»',
    async (others, chosen) => {
      // Act
      await toTheSettingsWith(others);

      // Assert
      const group = screen.getByRole('group', { name: 'Predicciones de cada persona' });
      expect(screen.getByRole('radio', { name: chosen, checked: true })).toBeDefined();
      expect(group.textContent).toContain('En grupos grandes se recomienda 3 por dilema.');
    },
  );

  it('should send how many each one predicts, and have no such setting in an anonymous game', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
    await toTheSettingsWith(3, fakeRoomApi({ sendGame }));

    // Act
    fireEvent.click(screen.getByRole('radio', { name: '3 por dilema' }));
    fireEvent.click(screen.getByRole('radio', { name: /Anónimo/ }));
    const hidden = screen.queryByRole('group', { name: 'Predicciones de cada persona' });
    fireEvent.click(screen.getByRole('radio', { name: /Nominal/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    expect(hidden).toBeNull();
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame).toHaveBeenCalledWith(
      expect.objectContaining({ predictions: 'three-per-dilemma' }),
    );
  });

  it('should play 5 dilemmas, and let the sender add up to 8', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
    await renderSend(fakeRoomApi({ sendGame }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    const opened = screen.getByText('Rondas · 5');

    // Act
    for (let added = 0; added < 3; added++) {
      fireEvent.click(screen.getByRole('button', { name: 'Añadir ronda' }));
    }
    const full = screen.getByRole('button', { name: '8 rondas, el máximo' });
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    expect(opened).toBeDefined();
    expect(screen.getByText('De 1 a 8')).toBeDefined();
    expect(full).toHaveProperty('disabled', true);
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame.mock.calls[0]![0].settings?.rounds).toHaveLength(8);
  });

  it('should say that choosing the ambience again goes back to the 5 dilemmas of a sent game', async () => {
    // Arrange
    await renderSend();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: /Cambiar/ }));

    // Assert
    expect(
      screen.getByText('Vuelve a 5 rondas aleatorias; el plazo y los dilemas nuevos se quedan.'),
    ).toBeDefined();
  });

  it('should offer no rounds of the players, nor anonymous for two', async () => {
    // Arrange
    await renderSend();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('radio', { name: /^Clásico/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getAllByRole('button', { name: /Ronda 1/ })[0]!);

    // Assert
    expect(screen.getByRole('heading', { name: 'Ajustes de la partida' })).toBeDefined();
    expect(screen.queryByRole('radio', { name: /Jugadores/ })).toBeNull();
    expect((screen.getByRole('radio', { name: /Anónimo/ }) as HTMLInputElement).disabled).toBe(
      true,
    );
    expect(screen.getAllByText('Necesita 3 personas y sois 2.').length).toBeGreaterThan(0);
  });

  it('should open with nobody else, the ambience of a result and its dilemma first, and send where it came from', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
    await renderSend(fakeRoomApi({ sendGame }), {
      pathname: '/send',
      state: {
        ambience: 'classic',
        dilemma: { dilemmaId: 'test-dilemma', text: '¿Mentirías por un amigo?', from: 'daily' },
      },
    });
    const nobodyElse = screen.queryByRole('button', { name: /^Quitar a/ });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    const classic = screen.getByRole('radio', { name: /^Clásico/, checked: true });
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    const firstRound = screen.getByText(/¿Mentirías por un amigo\?/);
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(nobodyElse).toBeNull();
    expect(classic).toBeDefined();
    expect(firstRound).toBeDefined();
    expect(sendGame).toHaveBeenCalledWith(
      expect.objectContaining({
        ambience: 'classic',
        fromDilemma: 'daily',
        settings: expect.objectContaining({
          rounds: expect.arrayContaining([{ origin: 'specific', dilemmaId: 'test-dilemma' }]),
        }),
      }),
    );
    expect(sendGame.mock.calls[0]![0].settings?.rounds[0]).toEqual({
      origin: 'specific',
      dilemmaId: 'test-dilemma',
    });
    expect(sendGame.mock.calls[0]![0].settings?.rounds).toHaveLength(5);
  });

  it('should send the dilemmas in the language of the one it opened with', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
    await renderSend(fakeRoomApi({ sendGame }), {
      pathname: '/send',
      state: {
        ambience: 'classic',
        dilemma: {
          dilemmaId: 'test-dilemma',
          text: 'Would you lie for a friend?',
          from: 'catalog',
          language: 'en',
        },
      },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame).toHaveBeenCalledWith(expect.objectContaining({ dilemmaLanguage: 'en' }));
  });

  it('should not say a result whose dilemma the sender took out of the first round', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => ({
      sentGameId: 'test-sent-game-id',
      deadlineAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }));
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn(async () => {}) });
    await renderSend(fakeRoomApi({ sendGame }), {
      pathname: '/send',
      state: {
        ambience: 'classic',
        dilemma: { dilemmaId: 'test-dilemma', text: '¿Mentirías por un amigo?', from: 'room' },
      },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getAllByRole('button', { name: /Ronda 1/ })[0]!);
    fireEvent.click(screen.getAllByRole('radio', { name: /^Aleatorio/ })[0]!);

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    await screen.findByRole('heading', { name: 'Ahora vota tú' });
    expect(sendGame.mock.calls[0]![0].settings?.rounds[0]).toMatchObject({ origin: 'random' });
    expect(sendGame.mock.calls[0]![0].fromDilemma).toBeUndefined();
  });

  it('should say how to go on when the dilemma of a result does not fit the settings', async () => {
    // Arrange
    const sendGame = vi.fn<RoomApi['sendGame']>(async () => {
      throw new RoomApiError('dilemma-not-suitable');
    });
    await renderSend(fakeRoomApi({ sendGame }), {
      pathname: '/send',
      state: {
        ambience: 'spicy',
        dilemma: { dilemmaId: 'test-dilemma', text: '¿Mentirías por un amigo?', from: 'room' },
      },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Tu apodo' }), {
      target: { value: 'Ana' },
    });
    addMember('Luis');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Crear y enviar al grupo' }));

    // Assert
    expect(
      await screen.findByText(
        'Uno de los dilemas no encaja con estos ajustes. Cámbialo o cambia los ajustes.',
      ),
    ).toBeDefined();
  });

  it('should open with the same group from another sent game', async () => {
    // Act
    await renderSend(fakeRoomApi(), {
      pathname: '/send',
      state: {
        nickname: 'Luis',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        members: ['Ana', 'Marta'],
      },
    });

    // Assert
    expect((screen.getByRole('textbox', { name: 'Tu apodo' }) as HTMLInputElement).value).toBe(
      'Luis',
    );
    expect(screen.getByRole('button', { name: 'Quitar a Ana' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Quitar a Marta' })).toBeDefined();
  });
});
