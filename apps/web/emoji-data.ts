import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';

/** Where the picker of emojis reads the data of Emojibase from, on our own domain. */
export const EMOJI_DATA_PATH = 'emojibase';

/** The languages of the app that Emojibase has; in Catalan, the picker searches in Spanish. */
export const EMOJI_DATA_LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'pt'] as const;

/** What the picker asks for of each language. */
const FILES = ['data.json', 'messages.json'] as const;

/** Each file the picker may ask for, by where it is served, and where emojibase-data keeps it. */
export function emojiDataFiles(
  packageDir: string,
): readonly { readonly served: string; readonly source: string }[] {
  return EMOJI_DATA_LANGUAGES.flatMap((language) =>
    FILES.map((file) => ({
      served: `${EMOJI_DATA_PATH}/${language}/${file}`,
      source: path.join(packageDir, language, file),
    })),
  );
}

/**
 * Copies the data of the emojis next to the build, and serves it while developing, so the picker
 * reads it from our domain and the browser of the player asks no other site for it.
 */
export function emojiData(): Plugin {
  const packageDir = path.dirname(
    createRequire(import.meta.url).resolve('emojibase-data/package.json'),
  );
  const files = emojiDataFiles(packageDir);
  return {
    name: 'emoji-data',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const file = files.find(({ served }) => request.url === `/${served}`);
        if (!file) {
          next();
          return;
        }
        response.setHeader('Content-Type', 'application/json');
        response.end(readFileSync(file.source));
      });
    },
    generateBundle() {
      for (const { served, source } of files) {
        this.emitFile({ type: 'asset', fileName: served, source: readFileSync(source) });
      }
    },
  };
}
