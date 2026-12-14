import './embed.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { loadWebConfig } from '../config/web-config.ts';
import { createI18n, languageOfTheLink } from '../i18n/i18n.ts';
import { httpDailyClassic } from './daily-classic-api.ts';
import { DailyWidget } from './daily-widget.tsx';
import { widgetLinks } from './widget-links.ts';

const container = document.getElementById('widget');
if (!container) throw new Error('Missing #widget element in embed.html');
const root = createRoot(container);

/**
 * Composition root of the widget other websites embed (`/embed/daily?lang=es&source=eldiestro`):
 * the language it is embedded with, else the browser's, and the public route of the room server.
 * Nothing of the app starts here, neither the player nor the first access, and nothing is kept on
 * the device of the visitor.
 */
async function start(): Promise<void> {
  const i18n = await createI18n(languageOfTheLink(window.location.search));
  // Without the config, the widget says there is no dilemma and still opens TheLever.
  const route = loadWebConfig().then((config) => httpDailyClassic(config.realtimeUrl));
  const dailyClassic = async (day: string, language: string) => (await route)(day, language);
  root.render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <DailyWidget
          dailyClassic={dailyClassic}
          links={widgetLinks(window.location.origin, window.location.search)}
        />
      </I18nextProvider>
    </StrictMode>,
  );
}

start().catch((error: unknown) => {
  console.error(error);
});
