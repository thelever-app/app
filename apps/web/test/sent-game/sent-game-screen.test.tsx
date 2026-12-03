import type { SentGameDto } from '@thelever-app/protocol';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoomApiError } from '../../src/room/room-api.ts';
import { SentGameScreen } from '../../src/sent-game/sent-game-screen.tsx';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { aSentGame, asLuis, closedAsLuis } from '../support/sent-game.ts';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

/** The link of the sent game, opened on a device whose server answers these states in turn. */
function openLink(states: readonly (SentGameDto | Error)[], overrides = {}) {
  let call = 0;
  const sentGame = vi.fn(async () => {
    const state = states[Math.min(call++, states.length - 1)]!;
    if (state instanceof Error) throw state;
    return state;
  });
  const api = fakeRoomApi({ sentGame, ...overrides });
  return {
    api,
    sentGame,
    rendered: renderAtRoute(<SentGameScreen />, {
      api,
      at: '/sent/test-sent-game-id',
      path: '/sent/:sentGameId',
    }),
  };
}

describe('SentGameScreen', () => {
  it('should ask who you are, with the nicknames already chosen locked, and start once chosen', async () => {
    // Arrange
    const claimNickname = vi.fn(async () => {});
    const { rendered } = openLink([aSentGame(), asLuis()], { claimNickname });
    await rendered;
    await screen.findByRole('heading', { name: 'Partida de Ana' });

    // Act
    const who = screen.getByRole('radiogroup', { name: '¿Quién eres?' });
    expect(within(who).getByRole('radio', { name: 'Ana, ya elegido' })).toHaveProperty(
      'disabled',
      true,
    );
    fireEvent.click(within(who).getByRole('radio', { name: 'Luis' }));
    fireEvent.click(screen.getByRole('button', { name: 'Empezar a votar' }));

    // Assert
    await screen.findByText('Dilema 1 de 2');
    expect(claimNickname).toHaveBeenCalledWith('test-sent-game-id', 'test-luis', {
      face: 'face-01',
      color: 'teal',
    });
  });

  it('should let who chooses a nickname change its avatar before starting', async () => {
    // Arrange
    const claimNickname = vi.fn(async () => {});
    const { rendered } = openLink([aSentGame(), asLuis()], { claimNickname });
    await rendered;
    fireEvent.click(await screen.findByRole('radio', { name: 'Luis' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: /^Cambiar avatar/ }));
    const picker = await screen.findByRole('dialog');
    fireEvent.click(within(picker).getByRole('button', { name: 'Cara 7' }));
    fireEvent.click(within(picker).getByRole('button', { name: 'Óxido' }));
    fireEvent.click(within(picker).getByRole('button', { name: 'Usar este' }));
    fireEvent.click(screen.getByRole('button', { name: 'Empezar a votar' }));

    // Assert
    await screen.findByText('Dilema 1 de 2');
    expect(claimNickname).toHaveBeenCalledWith('test-sent-game-id', 'test-luis', {
      face: 'face-07',
      color: 'rust',
    });
  });

  it('should ask for another nickname when someone chose that one at the same moment', async () => {
    // Arrange
    const taken = asLuis();
    const claimNickname = vi.fn(async () => {
      throw new RoomApiError('member-claimed');
    });
    const { rendered } = openLink([aSentGame(), { ...taken, you: null }], { claimNickname });
    await rendered;
    fireEvent.click(await screen.findByRole('radio', { name: 'Luis' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Empezar a votar' }));

    // Assert
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Alguien acaba de elegir ese apodo. Elige otro.',
    );
    expect(screen.getByRole('radio', { name: 'Luis, ya elegido' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('should say every nickname is taken to a device that chose none', async () => {
    // Arrange
    const game = aSentGame();
    const { rendered } = openLink([
      { ...game, members: game.members.map((member) => ({ ...member, claimed: true })) },
    ]);

    // Act
    await rendered;

    // Assert
    expect(await screen.findByRole('heading', { name: 'Ya han elegido todos' })).toBeDefined();
  });

  it('should say the game is gone, or that it is for adults', async () => {
    // Act
    const gone = openLink([new RoomApiError('sent-game-not-found')]);
    await gone.rendered;
    const goneTitle = await screen.findByRole('heading', { name: 'Esta partida ya no está' });
    (await gone.rendered).unmount();
    const adults = openLink([new RoomApiError('adults-only-sent-game')]);
    await adults.rendered;

    // Assert
    expect(goneTitle).toBeDefined();
    expect(
      await screen.findByRole('heading', { name: 'Esta partida tiene dilemas +18' }),
    ).toBeDefined();
  });

  it('should send each answer whole once confirmed, and go on to the next dilemma', async () => {
    // Arrange
    const answerSentDilemma = vi.fn(async () => {});
    const next = asLuis();
    const { rendered } = openLink([asLuis(), { ...next, you: { ...next.you!, nextPosition: 1 } }], {
      answerSentDilemma,
    });
    await rendered;
    fireEvent.click(await screen.findByRole('radio', { name: 'Opción 1A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    for (const name of ['Ana', 'Marta']) {
      const group = screen.getByRole('radiogroup', { name: `El voto de ${name}` });
      fireEvent.click(within(group).getByRole('radio', { name: 'Opción 1A' }));
    }

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente dilema' }));

    // Assert
    await screen.findByText('Dilema 2 de 2');
    expect(answerSentDilemma).toHaveBeenCalledTimes(1);
    expect(answerSentDilemma).toHaveBeenCalledWith('test-sent-game-id', 'test-dilemma-1', {
      vote: 'test-option-1a',
      votePredictions: [
        { playerId: 'test-ana', vote: 'test-option-1a' },
        { playerId: 'test-marta', vote: 'test-option-1a' },
      ],
      language: 'es',
    });
  });

  it('should stay on the dilemma whose change failed while changing the answers', async () => {
    // Arrange
    const answerSentDilemma = vi.fn(async () => {
      throw new Error('offline');
    });
    const luis = asLuis();
    const answered = (dilemmaId: string, vote: string) => ({
      dilemmaId,
      vote,
      votePredictions: [
        { playerId: 'test-ana', vote },
        { playerId: 'test-marta', vote },
      ],
      distributionPrediction: null,
      ready: false,
    });
    const finished: SentGameDto = {
      ...luis,
      you: {
        ...luis.you!,
        nextPosition: null,
        answers: [
          answered('test-dilemma-1', 'test-option-1a'),
          answered('test-dilemma-2', 'test-option-2a'),
        ],
      },
    };
    const { rendered, sentGame } = openLink([finished], { answerSentDilemma });
    await rendered;
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar mis respuestas' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'Opción 1B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente dilema' }));

    // Assert
    await waitFor(() => expect(answerSentDilemma).toHaveBeenCalledTimes(1));
    // Once the game is read again after the failure, the screen is still on that dilemma.
    await waitFor(() => expect(sentGame).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Dilema 1 de 2')).toBeDefined();
  });

  it('should say who is missing once finished, and remind them with the link', async () => {
    // Arrange
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    const shareSentGame = vi.fn(async () => {});
    const luis = asLuis();
    const finished: SentGameDto = {
      ...luis,
      members: luis.members.map((member) =>
        member.memberId === 'test-luis' ? { ...member, finished: true } : member,
      ),
      you: { ...luis.you!, nextPosition: null },
    };
    const { rendered } = openLink([finished], { shareSentGame });
    await rendered;
    await screen.findByRole('heading', { name: 'Has terminado' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Recordar al grupo' }));

    // Assert
    const missing = screen.getByRole('region', { name: 'Falta por votar' });
    expect(
      within(missing)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Ana', 'Marta']);
    await waitFor(() =>
      expect(shareSentGame).toHaveBeenCalledWith('test-sent-game-id', 'reminder'),
    );
    expect(writeText.mock.calls[0]![0]).toMatch(
      /^Faltan Ana y Marta por votar la partida de Ana\. Cierra .+\n.+\/sent\/test-sent-game-id$/,
    );
  });

  it('should tell whoever closed the game to tell the group before seeing the result', async () => {
    // Arrange
    const answerSentDilemma = vi.fn(async () => {});
    const last = asLuis();
    const { rendered } = openLink(
      [{ ...last, you: { ...last.you!, nextPosition: 1 } }, closedAsLuis()],
      { answerSentDilemma },
    );
    await rendered;
    fireEvent.click(await screen.findByRole('radio', { name: 'Opción 2A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    for (const name of ['Ana', 'Marta']) {
      const group = screen.getByRole('radiogroup', { name: `El voto de ${name}` });
      fireEvent.click(within(group).getByRole('radio', { name: 'Opción 2A' }));
    }

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));

    // Assert
    expect(await screen.findByRole('heading', { name: 'Ya está el resultado' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Avisar al grupo' })).toBeDefined();
  });

  it('should open the result at its end once seen, with another game to the same group', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    const { rendered } = openLink([closedAsLuis()]);
    const { location, locationState } = await rendered;
    await screen.findByRole('heading', { name: 'Fin de trayecto' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Enviar otra al grupo' }));

    // Assert
    expect(location()).toBe('/send');
    expect(locationState()).toMatchObject({ nickname: 'Luis', members: ['Ana', 'Marta'] });
  });

  it('should show the reveals of the result one after another, after one passage', async () => {
    // Arrange
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { rendered } = openLink([closedAsLuis()]);
    await rendered;
    expect(await screen.findByText('Votasteis 3 de 3.', { exact: false })).toBeDefined();

    // Act
    await vi.advanceTimersByTimeAsync(2000);

    // Assert
    expect(await screen.findByText('Dilema 1 de 2 · Revelación')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente dilema' }));
    expect(screen.getByText('Dilema 2 de 2 · Revelación')).toBeDefined();
    vi.useRealTimers();
  });
});
