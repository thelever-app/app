import { readFile } from 'node:fs/promises';
import type { DilemmaFilter, FilteredDilemma, FilterResult } from '@thelever-app/moderation';
import { ScriptedDilemmaFilter, type ScriptedResult } from '@thelever-app/moderation/in-memory';

/** What the script says of the dilemmas whose text or options have a word, or that it cannot review any. */
type ScriptLine =
  { readonly word: string; readonly result: ScriptedResult } | { readonly unavailable: true };

/**
 * The automatic filter of the room server without the key of Anthropic, locally and in the e2e:
 * what the JSON file says of the dilemmas with each word, read again for each dilemma so whoever
 * writes it changes the answers while the server runs, and approved for everyone otherwise. A line
 * that says it is unavailable makes it unavailable for every dilemma.
 */
export class FileScriptedDilemmaFilter implements DilemmaFilter {
  readonly #path: string;

  constructor(path: string) {
    this.#path = path;
  }

  async review(dilemma: FilteredDilemma): Promise<FilterResult> {
    const filter = new ScriptedDilemmaFilter();
    for (const line of await this.#script()) {
      if ('unavailable' in line) filter.unavailable();
      else filter.when(line.word, line.result);
    }
    return filter.review(dilemma);
  }

  async #script(): Promise<readonly ScriptLine[]> {
    try {
      return JSON.parse(await readFile(this.#path, 'utf8')) as ScriptLine[];
    } catch (error) {
      if ((error as { code?: unknown }).code === 'ENOENT') return [];
      throw error;
    }
  }
}
