import { render, screen, within } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it, vi } from 'vitest';
import { today } from '../../src/daily/device-day.ts';
import { DailyWidget, type DailyClassic } from '../../src/embed/daily-widget.tsx';
import { widgetLinks } from '../../src/embed/widget-links.ts';
import { createI18n } from '../../src/i18n/i18n.ts';

const CLASSIC: DailyClassic = {
  language: 'es',
  text: '¿Mentirías para salvar el trabajo de un amigo?',
  options: [
    { optionId: 'lie', text: 'Sí, mentiría por él' },
    { optionId: 'truth', text: 'No, diría la verdad' },
  ],
};

async function renderWidget(
  dailyClassic: (day: string, language: string) => Promise<DailyClassic | null>,
  language = 'es',
) {
  const i18n = await createI18n(language);
  return render(
    <I18nextProvider i18n={i18n}>
      <DailyWidget
        dailyClassic={dailyClassic}
        links={widgetLinks('https://thelever.app', '?source=eldiestro')}
      />
    </I18nextProvider>,
  );
}

describe('DailyWidget', () => {
  it("should show today's classic dilemma of the device and its options, each opening it chosen in the app", async () => {
    // Arrange
    const dailyClassic = vi.fn(async () => CLASSIC);

    // Act
    await renderWidget(dailyClassic);

    // Assert
    const widget = screen.getByRole('region', { name: 'Dilema del día de TheLever' });
    expect(await within(widget).findByText(CLASSIC.text)).toBeDefined();
    expect(within(widget).getByText('Vota y adivina cuántos piensan como tú.')).toBeDefined();
    const options = within(widget).getAllByRole('link', { name: /mentiría|verdad/ });
    expect(options.map(({ textContent }) => textContent)).toEqual([
      'Sí, mentiría por él',
      'No, diría la verdad',
    ]);
    expect(options[0]!.getAttribute('href')).toBe(
      'https://thelever.app/daily/classic?option=1&lang=es&utm_source=eldiestro&utm_medium=widget',
    );
    expect(
      options.map((option) => [option.getAttribute('target'), option.getAttribute('rel')]),
    ).toEqual([
      ['_blank', 'noopener'],
      ['_blank', 'noopener'],
    ]);
    expect(widget.textContent).not.toMatch(/%/);
    expect(dailyClassic).toHaveBeenCalledWith(today(), 'es');
  });

  it('should ask and link in the language it is embedded with, even when the dilemma has no translation to it', async () => {
    // Arrange
    const dailyClassic = vi.fn(async () => ({ ...CLASSIC, language: 'es' as const }));

    // Act
    await renderWidget(dailyClassic, 'fr');

    // Assert
    const widget = screen.getByRole('region', { name: 'Dilemme du jour de TheLever' });
    const [option] = await within(widget).findAllByRole('link', { name: /mentiría/ });
    expect(new URL(option!.getAttribute('href')!).searchParams.get('lang')).toBe('fr');
    expect(within(widget).getByText('Vote et devine combien pensent comme toi.')).toBeDefined();
    expect(dailyClassic).toHaveBeenCalledWith(today(), 'fr');
  });

  it('should say there is no daily dilemma today and open TheLever, on a day without one', async () => {
    // Act
    await renderWidget(async () => null);

    // Assert
    expect(await screen.findByText('Hoy no hay dilema del día.')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Jugar en TheLever.app' }).getAttribute('href')).toBe(
      'https://thelever.app/app?lang=es&utm_source=eldiestro&utm_medium=widget',
    );
  });

  it('should say the same when the dilemma cannot be asked for', async () => {
    // Act
    await renderWidget(async () => {
      throw new Error('offline');
    });

    // Assert
    expect(await screen.findByText('Hoy no hay dilema del día.')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Jugar en TheLever.app' })).toBeDefined();
  });
});
