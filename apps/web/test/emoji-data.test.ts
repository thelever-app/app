import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { emojiDataFiles } from '../emoji-data.ts';

describe('emojiDataFiles', () => {
  it('should serve the data and the messages of each language of the app that Emojibase has, from the package', () => {
    // Act
    const files = emojiDataFiles('/test/emojibase-data');

    // Assert
    expect(files.map(({ served }) => served)).toEqual([
      'emojibase/es/data.json',
      'emojibase/es/messages.json',
      'emojibase/en/data.json',
      'emojibase/en/messages.json',
      'emojibase/fr/data.json',
      'emojibase/fr/messages.json',
      'emojibase/de/data.json',
      'emojibase/de/messages.json',
      'emojibase/it/data.json',
      'emojibase/it/messages.json',
      'emojibase/pt/data.json',
      'emojibase/pt/messages.json',
    ]);
    expect(files[0]?.source).toBe(path.join('/test/emojibase-data', 'es', 'data.json'));
  });

  it('should find every file in the installed package', () => {
    // Arrange
    const packageDir = path.dirname(
      createRequire(import.meta.url).resolve('emojibase-data/package.json'),
    );

    // Act
    const files = emojiDataFiles(packageDir);

    // Assert
    expect(files.filter(({ source }) => !existsSync(source))).toEqual([]);
  });
});
