import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { embedPage } from './embed-page.ts';
import { emojiData } from './emoji-data.ts';
import { licenceNotices } from './licence-notices.ts';

export default defineConfig({
  plugins: [react(), licenceNotices(), emojiData(), embedPage()],
  // The app and the widget other websites embed, each with its own page and its own React root.
  build: { rolldownOptions: { input: ['index.html', 'embed.html'] } },
  test: {
    name: 'web',
    environment: 'jsdom',
    setupFiles: ['./test/animation-event.ts', './test/setup.ts'],
  },
});
