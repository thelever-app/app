import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DilemmaFilterUnavailableError } from '@thelever-app/moderation';
import { describe, expect, it } from 'vitest';
import { FileScriptedDilemmaFilter } from '../../moderation/file-scripted-dilemma-filter.ts';

const DILEMMA = {
  text: '¿Le dirías a tu amigo que su pareja le engaña?',
  options: ['Sí', 'No'],
  gapMarker: '{gap}',
  categories: ['honesty'],
  languages: ['es', 'en'],
  readerLanguage: 'es',
};

async function scriptFile(content?: unknown): Promise<string> {
  const path = join(await mkdtemp(join(tmpdir(), 'filter-script-')), 'script.json');
  if (content !== undefined) await writeFile(path, JSON.stringify(content));
  return path;
}

describe('FileScriptedDilemmaFilter', () => {
  it('should approve a dilemma for everyone while there is no script', async () => {
    // Arrange
    const filter = new FileScriptedDilemmaFilter(await scriptFile());

    // Act
    const result = await filter.review(DILEMMA);

    // Assert
    expect(result).toMatchObject({
      verdict: 'approved',
      reasons: [],
      classification: { minimumAge: 16, compromising: false, language: 'es' },
    });
  });

  it('should say what the script says of a dilemma with its word', async () => {
    // Arrange
    const filter = new FileScriptedDilemmaFilter(
      await scriptFile([
        {
          word: 'engaña',
          result: {
            verdict: 'rejected',
            reasons: [{ rule: 'offensive-content', facts: 'Insulta a alguien.' }],
          },
        },
      ]),
    );

    // Act
    const result = await filter.review(DILEMMA);

    // Assert
    expect(result).toMatchObject({
      verdict: 'rejected',
      reasons: [{ rule: 'offensive-content', facts: 'Insulta a alguien.' }],
    });
  });

  it('should read the script again for each dilemma', async () => {
    // Arrange
    const path = await scriptFile([]);
    const filter = new FileScriptedDilemmaFilter(path);
    await filter.review(DILEMMA);
    await writeFile(
      path,
      JSON.stringify([{ word: 'pareja', result: { classification: { minimumAge: 18 } } }]),
    );

    // Act
    const result = await filter.review(DILEMMA);

    // Assert
    expect(result.classification.minimumAge).toBe(18);
  });

  it('should be unavailable for every dilemma while the script says so', async () => {
    // Arrange
    const filter = new FileScriptedDilemmaFilter(await scriptFile([{ unavailable: true }]));

    // Act & Assert
    await expect(filter.review(DILEMMA)).rejects.toThrow(DilemmaFilterUnavailableError);
  });
});
