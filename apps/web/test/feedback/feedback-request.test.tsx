import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeedbackRequest } from '../../src/feedback/feedback-request.tsx';
import { rememberFinishedExperience } from '../../src/feedback/feedback-request-state.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

afterEach(() => {
  localStorage.clear();
});

/** The end of that game, which makes another offer or not. */
async function endOf(game: string, waits = false) {
  const feedbackOffered = vi.fn(async () => undefined);
  const rendered = await renderAtRoute(
    <FeedbackRequest
      key={game}
      experience={game}
      moment="game-end"
      ambience="classic"
      waits={waits}
    />,
    { api: fakeRoomApi({ feedbackOffered }) },
  );
  return { ...rendered, feedbackOffered };
}

describe('FeedbackRequest', () => {
  it('should not ask at the end of the first game of the device', async () => {
    // Act
    const { t } = await endOf('game-1');

    // Assert
    expect(screen.queryByRole('dialog', { name: t('feedback.title') })).toBeNull();
  });

  it('should ask at the end of the second game, and count that it asked', async () => {
    // Arrange
    rememberFinishedExperience('game-1');

    // Act
    const { t, feedbackOffered } = await endOf('game-2');

    // Assert
    expect(screen.getByRole('dialog', { name: t('feedback.title') })).toBeTruthy();
    expect(feedbackOffered).toHaveBeenCalledTimes(1);
    expect(feedbackOffered).toHaveBeenCalledWith('game-end');
  });

  it('should wait for an end without another offer', async () => {
    // Arrange
    rememberFinishedExperience('game-1');

    // Act
    const { t, feedbackOffered } = await endOf('game-2', true);

    // Assert
    expect(screen.queryByRole('dialog', { name: t('feedback.title') })).toBeNull();
    expect(feedbackOffered).not.toHaveBeenCalled();
  });

  it('should ask only once, whatever the player answered', async () => {
    // Arrange
    rememberFinishedExperience('game-1');
    const { t, unmount } = await endOf('game-2');
    fireEvent.click(screen.getByRole('button', { name: t('feedback.notNow') }));
    unmount();

    // Act
    await endOf('game-3');

    // Assert
    expect(screen.queryByRole('dialog', { name: t('feedback.title') })).toBeNull();
  });
});
