import type { SentGameDto } from '@thelever-app/protocol';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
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

/** «Gestionar la partida», from the menu of the screen. */
async function openManaging(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Más opciones' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Gestionar la partida' }));
  return screen.findByRole('dialog', { name: 'Gestionar la partida' });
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
    expect(within(who).getByRole('radio', { name: 'Ana, apodo ya elegido' })).toHaveProperty(
      'disabled',
      true,
    );
    fireEvent.click(within(who).getByRole('radio', { name: 'Luis' }));
    fireEvent.click(screen.getByRole('button', { name: 'Empezar a votar' }));

    // Assert
    await screen.findByText('Dilema 1 de 2');
    expect(claimNickname).toHaveBeenCalledWith('test-sent-game-id', 'test-luis', {
      face: 'face-01',
      hair: 'hair-01',
      color: 'turquoise',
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
    fireEvent.click(within(picker).getByRole('tab', { name: 'Pelo' }));
    fireEvent.click(within(picker).getByRole('button', { name: 'Pelo 7' }));
    fireEvent.click(within(picker).getByRole('button', { name: 'Coral' }));
    fireEvent.click(within(picker).getByRole('button', { name: 'Usar este' }));
    fireEvent.click(screen.getByRole('button', { name: 'Empezar a votar' }));

    // Assert
    await screen.findByText('Dilema 1 de 2');
    expect(claimNickname).toHaveBeenCalledWith('test-sent-game-id', 'test-luis', {
      face: 'face-07',
      hair: 'hair-07',
      color: 'coral',
    });
  });

  it('should go straight in with the nickname kept for the device, without asking who you are', async () => {
    // Arrange
    const claimNickname = vi.fn(async () => {});
    const kept = { ...aSentGame(), keptForYou: 'test-luis' };

    // Act
    const { rendered } = openLink([kept, asLuis()], { claimNickname });
    await rendered;

    // Assert
    await screen.findByText('Dilema 1 de 2');
    expect(claimNickname).toHaveBeenCalledExactlyOnceWith('test-sent-game-id', 'test-luis', {
      face: 'face-01',
      hair: 'hair-01',
      color: 'turquoise',
    });
    expect(screen.queryByRole('radiogroup', { name: '¿Quién eres?' })).toBeNull();
  });

  it('should ask who you are if the nickname kept for the device could not be claimed', async () => {
    // Arrange
    const claimNickname = vi.fn(async () => {
      throw new RoomApiError('member-claimed');
    });
    const kept = { ...aSentGame(), keptForYou: 'test-luis' };

    // Act
    const { rendered } = openLink([kept, aSentGame()], { claimNickname });
    await rendered;

    // Assert
    expect(await screen.findByRole('radiogroup', { name: '¿Quién eres?' })).toBeDefined();
    expect(claimNickname).toHaveBeenCalledOnce();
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
    expect(screen.getByRole('radio', { name: 'Luis, apodo ya elegido' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('should say the game has closed to who has not chosen, and lead to the result', async () => {
    // Arrange
    const claimNickname = vi.fn(async () => closedAsLuis());
    const { rendered } = openLink([{ ...aSentGame(), closed: true }], { claimNickname });
    await rendered;

    // Act
    fireEvent.click(await screen.findByRole('radio', { name: /Luis/ }));

    // Assert
    expect(screen.getByRole('heading', { name: 'Partida de Ana · Cerrada' })).toBeDefined();
    expect(screen.queryByText('Tu avatar en esta partida')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ver el resultado' }));
    await waitFor(() => expect(claimNickname).toHaveBeenCalled());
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
      await screen.findByRole('heading', { name: 'Esta partida tiene dilemas\u00a0+18' }),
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

  it('should say whom of how many the member predicts when the game predicts 3 per dilemma', async () => {
    // Arrange
    const luis = asLuis(
      aSentGame({
        settings: { ...aSentGame().settings, predictions: 'three-per-dilemma' },
        members: ['Ana', 'Luis', 'Marta', 'Pablo', 'Sara'].map((nickname) => ({
          memberId: `test-${nickname.toLowerCase()}`,
          nickname,
          avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
          claimed: nickname !== 'Pablo',
          finished: false,
          dilemmasLeft: 2,
        })),
      }),
    );
    const { rendered } = openLink([
      {
        ...luis,
        you: {
          ...luis.you!,
          dilemmas: luis.you!.dilemmas.map((dilemma) => ({
            ...dilemma,
            playersToPredict: ['test-ana', 'test-marta', 'test-sara'],
          })),
        },
      },
    ]);
    await rendered;

    // Act
    fireEvent.click(await screen.findByRole('radio', { name: 'Opción 1A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    // Assert
    expect(screen.getByText('3 de los 4 en este dilema. Cambian en cada dilema.')).toBeDefined();
    expect(screen.queryByRole('radiogroup', { name: 'El voto de Pablo' })).toBeNull();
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
    expect(screen.getByText('Dilema 1 de 2 · Cambiando')).toBeDefined();
  });

  it('should say the member is changing the answers, and stop changing from the menu', async () => {
    // Arrange
    const luis = asLuis();
    const finished: SentGameDto = {
      ...luis,
      members: luis.members.map((member) =>
        member.memberId === 'test-luis' ? { ...member, finished: true } : member,
      ),
      you: {
        ...luis.you!,
        nextPosition: null,
        answers: luis.you!.dilemmas.map(({ dilemmaId, options }) => ({
          dilemmaId,
          vote: options[0]!.optionId,
          votePredictions: [
            { playerId: 'test-ana', vote: options[0]!.optionId },
            { playerId: 'test-marta', vote: options[0]!.optionId },
          ],
          distributionPrediction: null,
          ready: false,
        })),
      },
    };
    const { rendered } = openLink([finished]);
    await rendered;
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar mis respuestas' }));
    expect(await screen.findByText('Dilema 1 de 2 · Cambiando')).toBeDefined();

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: /Dejar de cambiar/ }));

    // Assert
    expect(await screen.findByRole('heading', { name: 'Has terminado' })).toBeDefined();
  });

  it('should let go of a nickname that is not yours, once confirmed, and ask who you are again', async () => {
    // Arrange
    const letGoOfNickname = vi.fn(async () => {});
    const { rendered } = openLink([asLuis(), aSentGame()], { letGoOfNickname });
    await rendered;
    await screen.findByText('Dilema 1 de 2');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'No soy Luis' }));
    const sheet = await screen.findByRole('dialog', { name: '¿No eres Luis?' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Elegir otro apodo' }));

    // Assert
    expect(await screen.findByRole('radiogroup', { name: '¿Quién eres?' })).toBeDefined();
    expect(letGoOfNickname).toHaveBeenCalledWith('test-sent-game-id');
  });

  it('should offer no letting go once the member played with the nickname', async () => {
    // Arrange
    const luis = asLuis();
    const { rendered } = openLink([{ ...luis, you: { ...luis.you!, canLetGoOfNickname: false } }]);
    await rendered;
    await screen.findByText('Dilema 1 de 2');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));

    // Assert
    expect(await screen.findByRole('button', { name: 'No voy a jugar' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'No soy Luis' })).toBeNull();
  });

  it('should sit out once confirmed, and play again where it was left', async () => {
    // Arrange
    const sitOut = vi.fn(async () => {});
    const playAgain = vi.fn(async () => {});
    const luis = asLuis();
    const sittingOut: SentGameDto = { ...luis, you: { ...luis.you!, sittingOut: true } };
    const { rendered } = openLink([luis, sittingOut, luis], { sitOut, playAgain });
    await rendered;
    await screen.findByText('Dilema 1 de 2');
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'No voy a jugar' }));
    const sheet = await screen.findByRole('dialog', { name: '¿No vas a jugar?' });

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: 'No voy a jugar' }));
    await screen.findByRole('heading', { name: 'No juegas esta partida' });
    fireEvent.click(screen.getByRole('button', { name: 'Volver a jugar' }));

    // Assert
    await screen.findByText('Dilema 1 de 2');
    expect(sitOut).toHaveBeenCalledWith('test-sent-game-id');
    expect(playAgain).toHaveBeenCalledWith('test-sent-game-id');
  });

  it('should say the answer was not saved when sending it fails, and show the dilemma again', async () => {
    // Arrange
    const answerSentDilemma = vi.fn(async () => {
      throw new Error('offline');
    });
    const { rendered } = openLink([asLuis()], { answerSentDilemma });
    await rendered;
    fireEvent.click(await screen.findByRole('radio', { name: 'Opción 1A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    for (const card of screen.getAllByRole('radiogroup').slice(-2)) {
      fireEvent.click(within(card).getAllByRole('radio')[0]!);
    }

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente dilema' }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toContain(
      'No se ha guardado tu última respuesta. Elígela otra vez.',
    );
    expect(screen.getByText('Dilema 1 de 2')).toBeDefined();
  });

  it('should say sitting out failed, and stay on the dilemma', async () => {
    // Arrange
    const sitOut = vi.fn(async () => {
      throw new Error('offline');
    });
    const { rendered } = openLink([asLuis()], { sitOut });
    await rendered;
    await screen.findByText('Dilema 1 de 2');
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'No voy a jugar' }));
    const sheet = await screen.findByRole('dialog', { name: '¿No vas a jugar?' });

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: 'No voy a jugar' }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Algo ha fallado. Inténtalo otra vez.',
    );
    expect(screen.getByText('Dilema 1 de 2')).toBeDefined();
  });

  it('should thank for a report only once it is sent, and say so when it fails', async () => {
    // Arrange
    const reportSentDilemma = vi.fn(async () => {
      throw new Error('offline');
    });
    const { rendered } = openLink([asLuis()], { reportSentDilemma });
    await rendered;
    await screen.findByText('Dilema 1 de 2');
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reportar este dilema' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Confuso' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Algo ha fallado. Inténtalo otra vez.',
    );
    expect(screen.queryByText('Gracias, lo revisaremos.')).toBeNull();
  });

  it('should take a report as made while it is on its way, and offer it again if it fails', async () => {
    // Arrange
    let fail: (reason: Error) => void = () => undefined;
    const reportSentDilemma = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    const { rendered } = openLink([asLuis()], { reportSentDilemma });
    await rendered;
    await screen.findByText('Dilema 1 de 2');
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reportar este dilema' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Confuso' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    // Assert
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    expect(await screen.findByText('Ya reportaste este dilema')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Reportar este dilema' })).toBeNull();
    fail(new Error('offline'));
    expect(await screen.findByRole('button', { name: 'Reportar este dilema' })).toBeDefined();
    expect(reportSentDilemma).toHaveBeenCalledOnce();
  });

  it('should take a report from a reveal as made while it is on its way, and offer it again if it fails', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    let fail: (reason: Error) => void = () => undefined;
    const reportSentDilemma = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    const { rendered } = openLink([closedAsLuis()], { reportSentDilemma });
    await rendered;
    fireEvent.click(await screen.findByRole('button', { name: 'Repasar los dilemas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reportar este dilema' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Confuso' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Enviar reporte' }));

    // Assert
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));
    expect(await screen.findByText('Ya reportaste este dilema')).toBeDefined();
    expect(screen.queryByText('Gracias, lo revisaremos.')).toBeNull();
    fail(new Error('offline'));
    expect(await screen.findByRole('button', { name: 'Reportar este dilema' })).toBeDefined();
  });

  it('should offer no sitting out while the member changes the answers', async () => {
    // Arrange
    const luis = asLuis();
    const answers = luis.you!.dilemmas.map(({ dilemmaId, options }) => ({
      dilemmaId,
      vote: options[0]!.optionId,
      votePredictions: [
        { playerId: 'test-ana', vote: options[0]!.optionId },
        { playerId: 'test-marta', vote: options[0]!.optionId },
      ],
      distributionPrediction: null,
      ready: false,
    }));
    const { rendered } = openLink([
      { ...luis, you: { ...luis.you!, nextPosition: null, canLetGoOfNickname: false, answers } },
    ]);
    await rendered;
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar mis respuestas' }));
    await screen.findByText('Dilema 1 de 2 · Cambiando');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Más opciones' }));

    // Assert
    expect(await screen.findByRole('button', { name: 'Compartir enlace' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'No voy a jugar' })).toBeNull();
  });

  it('should show the name of the game, and who sent it, to who opens its link', async () => {
    // Act
    const { rendered } = openLink([aSentGame({ name: 'Cena del viernes' })]);
    await rendered;

    // Assert
    expect(await screen.findByRole('heading', { name: 'Cena del viernes' })).toBeDefined();
    expect(screen.getByText('Partida de Ana')).toBeDefined();
  });

  it('should let the sender take out who is missing and close the game now, each once confirmed', async () => {
    // Arrange
    const takeOut = vi.fn(async () => {});
    const closeNow = vi.fn(async () => {});
    const game = aSentGame();
    const anaFinished: SentGameDto = {
      ...game,
      members: game.members.map((member) =>
        member.memberId === 'test-ana' ? { ...member, finished: true, dilemmasLeft: 0 } : member,
      ),
      you: {
        ...asLuis().you!,
        memberId: 'test-ana',
        nextPosition: null,
        canLetGoOfNickname: false,
      },
    };
    const { rendered } = openLink([anaFinished], { takeOut, closeNow });
    await rendered;
    await screen.findByRole('heading', { name: 'Has terminado' });

    // Act
    const manage = await openManaging();
    fireEvent.click(within(manage).getByRole('button', { name: 'Sacar a Luis' }));
    const takeOutDialog = await screen.findByRole('dialog', {
      name: '¿Sacar a Luis de la partida?',
    });
    const takeOutFace = takeOutDialog.querySelector('[data-face]');
    fireEvent.click(within(takeOutDialog).getByRole('button', { name: 'Sacar a Luis' }));
    await waitFor(() => expect(takeOut).toHaveBeenCalledWith('test-sent-game-id', 'test-luis'));
    fireEvent.click(
      within(await openManaging()).getByRole('button', { name: 'Cerrar ya y ver el resultado' }),
    );
    const closeDialog = await screen.findByRole('dialog', { name: '¿Cerrar la partida ya?' });
    const waitedFor = closeDialog.textContent;
    fireEvent.click(within(closeDialog).getByRole('button', { name: 'Cerrar y ver el resultado' }));

    // Assert
    expect(takeOutFace).not.toBeNull();
    expect(waitedFor).toContain('Luis y Marta');
    await waitFor(() => expect(closeNow).toHaveBeenCalledWith('test-sent-game-id'));
  });

  it('should close the sheet to manage the game without doing anything', async () => {
    // Arrange
    const game = aSentGame();
    const { rendered } = openLink([
      {
        ...game,
        members: game.members.map((member) =>
          member.memberId === 'test-ana' ? { ...member, finished: true, dilemmasLeft: 0 } : member,
        ),
        you: { ...asLuis().you!, memberId: 'test-ana', nextPosition: null },
      },
    ]);
    await rendered;
    await screen.findByRole('heading', { name: 'Has terminado' });
    const manage = await openManaging();

    // Act
    fireEvent.click(within(manage).getByRole('button', { name: 'Cerrar' }));

    // Assert
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Gestionar la partida' })).toBeNull(),
    );
  });

  it('should tell who was taken out, without playing again, and lead home', async () => {
    // Arrange
    const luis = asLuis();
    const { rendered } = openLink([
      { ...luis, you: { ...luis.you!, sittingOut: true, takenOut: true } },
    ]);
    const { location } = await rendered;
    await screen.findByRole('heading', { name: 'Ana te ha sacado de la partida' });

    // Act
    fireEvent.click(screen.getAllByRole('button', { name: 'Volver al inicio' }).at(-1)!);

    // Assert
    expect(screen.queryByRole('button', { name: 'Volver a jugar' })).toBeNull();
    expect(location()).toBe('/app');
  });

  it('should say who is missing once finished, and remind them with the link, copied without a share sheet', async () => {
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
    const missing = screen.getByRole('region', { name: 'Faltan por votar · 2' });
    expect(
      within(missing)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Ana', 'Marta']);
    const voted = screen.getByRole('region', { name: 'Ha votado · 1' });
    expect(within(voted).getByRole('listitem').textContent).toBe('Luis (tú)');
    await waitFor(() =>
      expect(shareSentGame).toHaveBeenCalledWith('test-sent-game-id', 'reminder'),
    );
    expect(writeText.mock.calls[0]![0]).toMatch(
      /^Faltan Ana y Marta por votar la partida de Ana\. Cierra .+\n.+\/sent\/test-sent-game-id$/,
    );
    expect(await screen.findByRole('button', { name: 'Enlace copiado' })).toBeDefined();
  });

  it('should not count the reminder when the member closes the share sheet', async () => {
    // Arrange
    const share = vi.fn(() => Promise.reject(new DOMException('Share canceled', 'AbortError')));
    vi.stubGlobal('navigator', { ...navigator, share });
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
    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    await act(async () => {});
    expect(shareSentGame).not.toHaveBeenCalled();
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

  it('should tell the member their place at the end, with every title they won', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    const closed = closedAsLuis();
    const { rendered } = openLink([
      {
        ...closed,
        result: {
          ...closed.result!,
          titles: [
            {
              title: 'verso-suelto',
              winners: [{ playerIds: ['test-luis'], count: 2, of: 2 }],
              runnersUp: [],
            },
          ],
        },
      },
    ]);

    // Act
    await rendered;
    await screen.findByRole('heading', { name: 'Fin de trayecto' });

    // Assert
    expect(screen.getByTestId('end-place').textContent).toBe('Quedaste 2.º de 3, con 9 puntos.');
    expect(within(screen.getByTestId('end-my-titles')).getByText('Verso suelto')).toBeDefined();
  });

  it('should let the member send one of its dilemmas to another group from the end of the result', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    const { rendered } = openLink([closedAsLuis()]);
    const { location, locationState } = await rendered;
    await screen.findByRole('heading', { name: 'Fin de trayecto' });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar un dilema a otro grupo' }));
    const sheet = screen.getByRole('dialog', { name: 'Elige un dilema' });

    // Act
    fireEvent.click(within(sheet).getByRole('button', { name: /Texto del dilema 2/ }));

    // Assert
    expect(location()).toBe('/send');
    expect(locationState()).toEqual({
      ambience: 'classic',
      dilemma: { dilemmaId: 'test-dilemma-2', text: 'Texto del dilema 2', from: 'sent-game' },
    });
  });

  it('should invite the group at the end of the result to play live when they are together', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    const { rendered } = openLink([closedAsLuis()]);
    await rendered;

    // Act
    const notice = await screen.findByRole('heading', {
      name: 'Cuando estéis juntos, jugad en vivo',
    });

    // Assert
    expect(notice).toBeDefined();
    expect(screen.getByText('Se empieza desde el inicio.', { exact: false })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Jugar en vivo' })).toBeNull();
  });

  it('should take the member back from the end of a result already seen to its ranking and any title', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    const { rendered } = openLink([closedAsLuis()]);
    await rendered;
    await screen.findByRole('heading', { name: 'Fin de trayecto' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Ver títulos y clasificación' }));
    const ranking = screen.queryByRole('heading', { name: 'Clasificación' });
    const strip = within(screen.getByRole('navigation', { name: 'Pantallas de los resultados' }));
    fireEvent.click(strip.getAllByRole('button')[0]!);

    // Assert
    expect(ranking).not.toBeNull();
    expect(screen.getByText('Resultados · 1 de', { exact: false })).toBeDefined();
  });

  it('should take the member from the end to the reveals, to move freely between them', async () => {
    // Arrange
    localStorage.setItem('thelever.sentGameSeen.test-sent-game-id', '1');
    const { rendered } = openLink([closedAsLuis()]);
    await rendered;
    await screen.findByRole('heading', { name: 'Fin de trayecto' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Repasar los dilemas' }));
    const first = screen.getByRole('heading', { name: 'Texto del dilema 1' });
    const strip = within(screen.getByRole('navigation', { name: 'Dilemas de la partida' }));
    fireEvent.click(strip.getByRole('button', { name: 'Dilema 2' }));

    // Assert
    expect(first).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Texto del dilema 2' })).toBeDefined();
    expect(screen.getByText('Dilema 2 de 2 · Revelación')).toBeDefined();
    const shown = within(screen.getByRole('navigation', { name: 'Dilemas de la partida' }));
    expect(shown.getByRole('button', { name: 'Dilema 2' }).getAttribute('aria-current')).toBe(
      'page',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByRole('heading', { name: 'Texto del dilema 1' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente dilema' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver títulos y clasificación' }));
    expect(screen.getByRole('heading', { name: 'Clasificación' })).toBeDefined();
    const results = within(screen.getByRole('navigation', { name: 'Pantallas de los resultados' }));
    fireEvent.click(results.getAllByRole('button')[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByRole('navigation', { name: 'Dilemas de la partida' })).toBeDefined();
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
