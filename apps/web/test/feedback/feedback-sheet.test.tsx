import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackSheet } from '../../src/feedback/feedback-sheet.tsx';
import type { RoomApi } from '../../src/room/room-api.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

/** The sheet, asked at the end of a game of that ambience or opened from Settings. */
async function renderSheet(
  from: 'game-end' | 'settings',
  overrides: Partial<RoomApi> = {},
  onClose = vi.fn(),
) {
  const giveFeedback = vi.fn(async () => undefined);
  const api = fakeRoomApi({ giveFeedback, ...overrides });
  const rendered = await renderAtRoute(
    <FeedbackSheet
      moment={from}
      ambience={from === 'settings' ? null : 'classic'}
      onClose={onClose}
    />,
    { api },
  );
  return { ...rendered, giveFeedback, onClose };
}

describe('FeedbackSheet', () => {
  it('should ask what the player thinks, and why, when it asks at the end of a game', async () => {
    // Act
    const { t } = await renderSheet('game-end');

    // Assert
    expect(screen.getByRole('dialog', { name: t('feedback.title') })).toBeTruthy();
    expect(screen.getByText(t('feedback.why'))).toBeTruthy();
    expect(screen.getByRole('button', { name: t('feedback.notNow') })).toBeTruthy();
  });

  it('should send nothing until the player chooses a face', async () => {
    // Arrange
    const { t, giveFeedback } = await renderSheet('game-end');

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));

    // Assert
    expect(giveFeedback).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: t('feedback.send') }).getAttribute('aria-disabled'),
    ).toBe('true');
  });

  it('should show no comment until the player marks something else', async () => {
    // Arrange
    const { t } = await renderSheet('game-end');
    expect(screen.queryByLabelText(t('feedback.comment'))).toBeNull();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.other') }));

    // Assert
    expect(screen.getByLabelText(t('feedback.comment'))).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: t('feedback.improvements.other') })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('should send the face, the improvements and the comment, and thank the player with where to write', async () => {
    // Arrange
    const { t, giveFeedback } = await renderSheet('game-end');
    fireEvent.click(screen.getByRole('button', { name: t('feedback.faces.4') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.other') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.dilemmas') }));
    fireEvent.change(screen.getByLabelText(t('feedback.comment')), {
      target: { value: '  Que se pueda jugar con más gente ' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));

    // Assert
    await screen.findByText(t('feedback.thanks'));
    expect(giveFeedback).toHaveBeenCalledWith({
      rating: 4,
      improvements: ['dilemmas', 'other'],
      comment: 'Que se pueda jugar con más gente',
      moment: 'game-end',
      language: 'es',
      ambience: 'classic',
      webVersion: null,
    });
    expect(
      screen.getByText(t('feedback.reply', { email: 'privacidad@thelever.app' })),
    ).toBeTruthy();
  });

  it('should send neither an improvement unmarked again nor the comment once something else is unmarked', async () => {
    // Arrange
    const { t, giveFeedback } = await renderSheet('game-end');
    fireEvent.click(screen.getByRole('button', { name: t('feedback.faces.3') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.errors') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.rules') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.other') }));
    fireEvent.change(screen.getByLabelText(t('feedback.comment')), {
      target: { value: 'Que vaya más rápido' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.rules') }));
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.other') }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));

    // Assert
    await waitFor(() =>
      expect(giveFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ rating: 3, improvements: ['errors'], comment: null }),
      ),
    );
  });

  it('should send no comment when the player wrote none', async () => {
    // Arrange
    const { t, giveFeedback } = await renderSheet('settings');
    fireEvent.click(screen.getByRole('button', { name: t('feedback.faces.5') }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));

    // Assert
    await waitFor(() =>
      expect(giveFeedback).toHaveBeenCalledWith(
        expect.objectContaining({
          rating: 5,
          improvements: [],
          comment: null,
          moment: 'settings',
          ambience: null,
        }),
      ),
    );
  });

  it('should count what the player writes, up to 500 characters', async () => {
    // Arrange
    const { t } = await renderSheet('game-end');
    fireEvent.click(screen.getByRole('button', { name: t('feedback.improvements.other') }));
    const comment = screen.getByLabelText(t('feedback.comment'));

    // Act
    fireEvent.change(comment, { target: { value: 'Más dilemas' } });

    // Assert
    expect(comment.getAttribute('maxlength')).toBe('500');
    expect(screen.getByText('11/500')).toBeTruthy();
  });

  it('should open from Settings with its title and an X that closes it', async () => {
    // Arrange
    const { t, onClose } = await renderSheet('settings');
    expect(screen.queryByRole('button', { name: t('feedback.notNow') })).toBeNull();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.close') }));

    // Assert
    expect(onClose).toHaveBeenCalled();
  });

  it('should say so when the room server fails, and keep what the player wrote', async () => {
    // Arrange
    const { t } = await renderSheet('game-end', {
      giveFeedback: vi.fn(async () => Promise.reject(new Error('down'))),
    });
    fireEvent.click(screen.getByRole('button', { name: t('feedback.faces.2') }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('feedback.send') }));

    // Assert
    expect(await screen.findByText(t('roomErrors.unknown'))).toBeTruthy();
    expect(
      screen.getByRole('button', { name: t('feedback.faces.2') }).getAttribute('aria-pressed'),
    ).toBe('true');
  });
});
