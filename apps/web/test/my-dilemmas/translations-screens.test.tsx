import { fireEvent, screen, waitFor } from '@testing-library/react';
import { GAP_MARKER, type MyDilemmaResponseDto } from '@thelever-app/protocol';
import { describe, expect, it, vi } from 'vitest';
import {
  TranslationScreen,
  TranslationsScreen,
} from '../../src/my-dilemmas/translations-screens.tsx';
import { type RoomApi, RoomApiError } from '../../src/room/room-api.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

/** «La cartera», a private dilemma translated into English and, reviewed by the player, French. */
const WALLET: MyDilemmaResponseDto = {
  dilemmaId: 'test-wallet',
  visibility: 'private',
  language: 'es',
  status: 'private',
  category: 'honesty',
  tags: [],
  minimumAge: 16,
  compromising: false,
  scale: 'everyday',
  type: 'standard',
  fixedOrder: false,
  version: 1,
  text: `¿Devuelves la cartera de ${GAP_MARKER}?`,
  options: [
    { id: 'test-yes', text: 'Sí' },
    { id: 'test-no', text: 'No' },
  ],
  changesInReview: null,
  canBePublished: true,
  translations: [
    {
      language: 'en',
      text: `Do you return the wallet of ${GAP_MARKER}?`,
      options: ['Yes', 'No'],
      translation: 'automatic',
      review: null,
    },
    {
      language: 'fr',
      text: `Tu rends le portefeuille de ${GAP_MARKER} ?`,
      options: ['Oui', 'Non'],
      translation: 'reviewed',
      review: null,
    },
  ],
  exploration: null,
  rejection: null,
  statistics: { games: 0, answers: 0, topReactions: [], voteSplit: null, byLanguage: [] },
};

describe('TranslationsScreen', () => {
  it('should list each language in its own name, and whether the player reviewed it', async () => {
    // Act
    const { t } = await renderAtRoute(<TranslationsScreen />, {
      api: fakeRoomApi({ myDilemma: vi.fn(async () => WALLET) }),
      at: '/my-dilemmas/test-wallet/translations',
      path: '/my-dilemmas/:dilemmaId/translations',
    });

    // Assert
    const english = await screen.findByRole('link', { name: /English/ });
    expect(english.textContent).toContain(t('myDilemmas.translations.automatic'));
    expect(english.getAttribute('href')).toBe('/my-dilemmas/test-wallet/translations/en');
    expect(screen.getByRole('link', { name: /Français/ }).textContent).toContain(
      t('myDilemmas.translations.reviewed'),
    );
  });

  it('should list the languages in the order the app lists them', async () => {
    // Arrange
    const translations = [...WALLET.translations].reverse();

    // Act
    await renderAtRoute(<TranslationsScreen />, {
      api: fakeRoomApi({ myDilemma: vi.fn(async () => ({ ...WALLET, translations })) }),
      at: '/my-dilemmas/test-wallet/translations',
      path: '/my-dilemmas/:dilemmaId/translations',
    });

    // Assert
    const rows = await screen.findAllByRole('link', { name: /English|Français/ });
    expect(rows.map((row) => row.getAttribute('href')?.split('/').pop())).toEqual(['en', 'fr']);
  });
});

describe('TranslationScreen', () => {
  async function renderTranslation(
    correctMyTranslation: RoomApi['correctMyTranslation'],
    language = 'en',
    dilemma = WALLET,
  ) {
    const rendered = await renderAtRoute(<TranslationScreen />, {
      api: fakeRoomApi({ myDilemma: vi.fn(async () => dilemma), correctMyTranslation }),
      at: `/my-dilemmas/test-wallet/translations/${language}`,
      path: '/my-dilemmas/:dilemmaId/translations/:translation',
    });
    return rendered;
  }

  it('should save the translation as the player corrects it, with the gap as its marker', async () => {
    // Arrange
    const correctMyTranslation = vi.fn(async () => ({ result: 'saved' as const }));
    const { t, location } = await renderTranslation(correctMyTranslation);
    const question = await screen.findByLabelText<HTMLTextAreaElement>(
      t('myDilemmas.editor.question'),
    );
    expect(question.value).toBe('Do you return the wallet of {alguien del grupo}?');

    // Act
    fireEvent.change(question, {
      target: { value: 'Would you give {alguien del grupo} the wallet back?' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.translations.save') }));

    // Assert
    await waitFor(() => expect(location()).toBe('/my-dilemmas/test-wallet/translations'));
    expect(correctMyTranslation).toHaveBeenCalledWith('test-wallet', 'en', {
      text: `Would you give ${GAP_MARKER} the wallet back?`,
      options: ['Yes', 'No'],
      language: 'es',
    });
  });

  it('should not ask again for one already reviewed and unchanged', async () => {
    // Arrange
    const correctMyTranslation = vi.fn();
    const { t, location } = await renderTranslation(correctMyTranslation, 'fr');

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('myDilemmas.translations.save') }));

    // Assert
    expect(location()).toBe('/my-dilemmas/test-wallet/translations');
    expect(correctMyTranslation).not.toHaveBeenCalled();
  });

  it('should keep what the player wrote and give the reasons when the filter rejects it', async () => {
    // Arrange
    const { t } = await renderTranslation(async () => ({
      result: 'rejected',
      reasons: [{ rule: 'offensive-content', facts: 'TestFacts', termsSection: '4.2' }],
    }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Opción 1' }), {
      target: { value: 'Yep' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.translations.save') }));
    fireEvent.click(
      await screen.findByRole('button', { name: t('myDilemmas.editor.reasonsLink') }),
    );

    // Assert
    expect(
      screen.getByRole('dialog', { name: t('myDilemmas.reasons.translationTitle') }).textContent,
    ).toContain('TestFacts');
    expect(screen.getByDisplayValue('Yep')).toBeDefined();
  });

  it('should say when the changes would make it another dilemma', async () => {
    // Arrange
    const { t } = await renderTranslation(async () => {
      throw new RoomApiError('translation-changes-the-dilemma');
    });

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('myDilemmas.translations.save') }));

    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe(
      t('myDilemmas.translations.changes', { someone: t('pickDilemmas.someone') }),
    );
  });

  it('should ask before leaving what the player wrote', async () => {
    // Arrange
    const { t, location } = await renderTranslation(vi.fn());
    fireEvent.change(await screen.findByRole('textbox', { name: 'Opción 1' }), {
      target: { value: 'Yep' },
    });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.back') }));

    // Assert
    expect(screen.getByRole('dialog', { name: t('myDilemmas.editor.discardTitle') })).toBeDefined();
    expect(location()).toBe('/my-dilemmas/test-wallet/translations/en');
  });

  it('should go to the dilemma when it is public, whose translations no longer change', async () => {
    // Act
    const { location } = await renderTranslation(vi.fn(), 'en', {
      ...WALLET,
      visibility: 'public',
      status: 'in-catalog',
    });

    // Assert
    await waitFor(() => expect(location()).toBe('/my-dilemmas/test-wallet'));
  });
});
