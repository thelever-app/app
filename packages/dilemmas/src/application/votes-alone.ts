import type { WorldResultRepository } from './ports/world-result-repository.port.ts';

/**
 * The votes alone to every version of an original up to the current one, which its translations
 * count for too.
 */
export async function votesAloneTo(
  worldResults: WorldResultRepository,
  originalId: string,
  currentVersion: number,
): Promise<number> {
  const versions = Array.from({ length: currentVersion }, (_, index) => index + 1);
  const answers = await Promise.all(
    versions.map((version) => worldResults.answersOf(originalId, version)),
  );
  return answers.reduce((sum, count) => sum + count, 0);
}
