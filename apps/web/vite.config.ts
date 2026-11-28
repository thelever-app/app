import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { emojiData } from './emoji-data.ts';
import { licenceNotices } from './licence-notices.ts';

export default defineConfig({
  plugins: [react(), licenceNotices(), emojiData()],
  test: {
    name: 'web',
    environment: 'jsdom',
    setupFiles: ['./test/animation-event.ts', './test/setup.ts'],
  },
});
