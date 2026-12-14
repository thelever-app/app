import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '../../src/components/confirm-dialog.tsx';
import { renderWithProviders } from '../support/render.tsx';

async function renderDialog(text: string | readonly string[] = 'TestText') {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  await renderWithProviders(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="TestTitle"
      text={text}
      avatar={{ face: 'face-01', hair: 'hair-01', color: 'turquoise' }}
      confirm="TestConfirm"
      onConfirm={onConfirm}
      cancel="TestCancel"
    />,
  );
  return { onConfirm, onOpenChange };
}

describe('ConfirmDialog', () => {
  it('should ask with the face of the person it is about and do the action once confirmed', async () => {
    // Arrange
    const { onConfirm } = await renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'TestTitle' });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'TestConfirm' }));

    // Assert
    expect(dialog.querySelector('[data-face="face-01"]')).not.toBeNull();
    expect(screen.getByText('TestText')).toBeDefined();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('should close without doing anything when the player goes back', async () => {
    // Arrange
    const { onConfirm, onOpenChange } = await renderDialog();

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'TestCancel' }));

    // Assert
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('should say what it does in several paragraphs', async () => {
    // Act
    await renderDialog(['TestFirst', 'TestSecond']);

    // Assert
    expect(screen.getByText('TestFirst')).toBeDefined();
    expect(screen.getByText('TestSecond')).toBeDefined();
  });
});
