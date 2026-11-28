import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllEmojis } from '../../src/reveal/all-emojis.tsx';
import { measureNothing, serveEmojiData } from '../support/emoji-data.ts';
import { providersFor } from '../support/render.tsx';

describe('AllEmojis', () => {
  beforeEach(() => {
    measureNothing();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // The first one: once read, the picker keeps the data in memory for the next ones.
  it('should read the data of the emojis from our own domain, in the language of the player', async () => {
    // Arrange
    const asked = serveEmojiData();
    const { Providers } = await providersFor({});

    // Act
    render(<AllEmojis current={null} onChoose={() => {}} />, { wrapper: Providers });
    await screen.findByRole('gridcell', { name: 'Unicornio' });

    // Assert
    expect(asked).toContain('/emojibase/es/data.json');
    expect(asked).toContain('/emojibase/es/messages.json');
  });

  it('should give the emoji the player chooses from the list', async () => {
    // Arrange
    serveEmojiData();
    const { Providers } = await providersFor({});
    const onChoose = vi.fn();
    render(<AllEmojis current={null} onChoose={onChoose} />, { wrapper: Providers });

    // Act
    fireEvent.click(await screen.findByRole('gridcell', { name: 'Unicornio' }));

    // Assert
    expect(onChoose).toHaveBeenCalledWith('🦄');
  });

  it('should offer a tab for each category, and a search that is not focused by itself', async () => {
    // Arrange
    serveEmojiData();
    const { Providers, t } = await providersFor({});

    // Act
    render(<AllEmojis current={null} onChoose={() => {}} />, { wrapper: Providers });
    await screen.findByRole('gridcell', { name: 'Unicornio' });

    // Assert
    expect(screen.getAllByRole('tab').map((tab) => tab.getAttribute('aria-label'))).toEqual(
      ['faces', 'people', 'nature', 'food', 'activity', 'travel', 'objects', 'symbols'].map((key) =>
        t(`react.groups.${key}` as 'react.groups.faces'),
      ),
    );
    expect(screen.getByRole('searchbox', { name: t('react.search') })).not.toBe(
      document.activeElement,
    );
  });

  it('should mark the reaction the player already has', async () => {
    // Arrange
    serveEmojiData();
    const { Providers } = await providersFor({});

    // Act
    render(<AllEmojis current="🦄" onChoose={() => {}} />, { wrapper: Providers });

    // Assert
    expect(
      (await screen.findByRole('gridcell', { name: 'Unicornio' })).getAttribute('aria-current'),
    ).toBe('true');
  });
});
