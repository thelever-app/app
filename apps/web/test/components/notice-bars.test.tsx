import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AnswerNotSaved } from '../../src/components/answer-not-saved.tsx';
import { FailedNotice } from '../../src/components/failed-notice.tsx';
import { PausedBar } from '../../src/components/paused-bar.tsx';
import { ReconnectingBar } from '../../src/components/reconnecting-bar.tsx';
import { renderWithProviders } from '../support/render.tsx';

describe('ReconnectingBar', () => {
  it('should tell, politely, that the answers are kept while it reconnects', async () => {
    // Act
    const { t } = await renderWithProviders(<ReconnectingBar />);

    // Assert
    expect(screen.getByRole('status').textContent).toBe(t('notices.reconnecting'));
  });

  it('should show the mascot without the network it is waiting for', async () => {
    // Act
    const { container } = await renderWithProviders(<ReconnectingBar />);

    // Assert
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
  });
});

describe('PausedBar', () => {
  it('should tell that the link is paused and that a touch brings it back', async () => {
    // Act
    const { t } = await renderWithProviders(<PausedBar />);

    // Assert
    expect(screen.getByRole('status').textContent).toBe(t('notices.paused'));
  });

  it('should show the mascot without the network it lets go', async () => {
    // Act
    const { container } = await renderWithProviders(<PausedBar />);

    // Assert
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
  });
});

describe('AnswerNotSaved', () => {
  it('should alert at once that the last answer was not saved', async () => {
    // Act
    const { t } = await renderWithProviders(<AnswerNotSaved onDismiss={() => {}} />);

    // Assert
    expect(screen.getByRole('alert').textContent).toContain(t('notices.answerNotSaved'));
  });

  it('should be dismissed with its button', async () => {
    // Arrange
    const onDismiss = vi.fn();
    const { t } = await renderWithProviders(<AnswerNotSaved onDismiss={onDismiss} />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('notices.dismiss') }));

    // Assert
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe('FailedNotice', () => {
  it('should alert that something failed and can be tried again, unless told what', async () => {
    // Act
    const { t } = await renderWithProviders(<FailedNotice onDismiss={() => {}} />);

    // Assert
    expect(screen.getByRole('alert').textContent).toContain(t('roomErrors.unknown'));
  });
});
