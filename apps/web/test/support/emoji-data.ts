import { vi } from 'vitest';

/**
 * Test data: a few emojis of two groups of Emojibase, in Spanish. Without the sizes of a screen,
 * the list shows only its first row: the unicorn is in it.
 */
const DATA = [
  {
    label: 'cara riendo',
    hexcode: '1F600',
    tags: ['cara'],
    emoji: '😀',
    group: 0,
    order: 1,
    version: 1,
  },
  {
    label: 'unicornio',
    hexcode: '1F984',
    tags: ['caballo'],
    emoji: '🦄',
    group: 0,
    order: 2,
    version: 1,
  },
  {
    label: 'perro',
    hexcode: '1F436',
    tags: ['mascota'],
    emoji: '🐶',
    group: 3,
    order: 3,
    version: 1,
  },
];

const MESSAGES = {
  groups: [
    { key: 'smileys-emotion', message: 'emoticonos y emoción', order: 0 },
    { key: 'component', message: 'componentes', order: 2 },
    { key: 'animals-nature', message: 'animales y la naturaleza', order: 3 },
  ],
  subgroups: [],
  skinTones: [],
};

/**
 * The data of the emojis as the build serves it, from our domain: the picker asks for each file of
 * the language, and for whether it changed. It returns where the picker asked.
 */
export function serveEmojiData(): string[] {
  const asked: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      asked.push(url);
      const body = url.endsWith('/messages.json') ? MESSAGES : DATA;
      return new Response(JSON.stringify(body), { headers: { etag: 'TestEtag' } });
    }),
  );
  return asked;
}

/** The list of emojis measures the screen as it changes, which jsdom does not do. */
export function measureNothing(): void {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
}
