import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RequestToComeBackSheet } from '../../src/room/request-to-come-back-sheet.tsx';
import { fakeConnection } from '../support/fake-connection.ts';
import { aGame } from '../support/game.ts';
import { renderWithProviders, roomThatSent } from '../support/render.tsx';

const SARA = {
  playerId: 'test-sara-id',
  nickname: 'Sara',
  avatar: { face: 'face-05', hair: 'hair-05', color: 'coral' },
} as const;

/** Ana hosts the game, and Sara, whom she expelled, asks to come back. */
const ASKED = aGame({ requestsToComeBack: [SARA] });

describe('RequestToComeBackSheet', () => {
  it.each([
    [true, 'requestToComeBack.letIn'],
    [false, 'requestToComeBack.refuse'],
  ] as const)(
    'should ask the host whether to let back in who was expelled, and send the answer (%s)',
    async (letIn, button) => {
      // Arrange
      const send = vi.fn();
      const { t } = await renderWithProviders(<RequestToComeBackSheet />, {
        connection: roomThatSent(ASKED, send),
      });
      expect(
        screen.getByRole('alertdialog', { name: t('requestToComeBack.title', { name: 'Sara' }) }),
      ).toBeDefined();

      // Act
      fireEvent.click(screen.getByRole('button', { name: t(button) }));

      // Assert
      expect(send).toHaveBeenCalledWith({
        type: 'answer-request-to-come-back',
        playerId: 'test-sara-id',
        letIn,
      });
    },
  );

  it('should say that who comes back joins the round in progress', async () => {
    // Act
    const { t } = await renderWithProviders(<RequestToComeBackSheet />, { game: ASKED });

    // Assert
    expect(screen.getByText(t('requestToComeBack.inGame', { name: 'Sara' }))).toBeDefined();
  });

  it('should show nothing without anyone asking', async () => {
    // Act
    await renderWithProviders(<RequestToComeBackSheet />, { game: aGame() });

    // Assert
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('should say why the room did not take the answer, and keep asking', async () => {
    // Arrange
    const fake = fakeConnection();
    const { t } = await renderWithProviders(<RequestToComeBackSheet />, {
      connection: fake.connection,
    });
    act(() => fake.deliver(ASKED));

    // Act
    act(() =>
      fake.deliver({ type: 'error', command: 'answer-request-to-come-back', code: 'room-full' }),
    );

    // Assert
    expect(screen.getByRole('alert').textContent).toBe(t('roomErrors.room-full'));
    expect(screen.getByRole('button', { name: t('requestToComeBack.refuse') })).toBeDefined();
  });
});
