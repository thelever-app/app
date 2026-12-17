import { familyOf } from './catalog-number.ts';
import type { DilemmaRepository } from './ports/dilemma-repository.port.ts';

/**
 * The dilemmas that go with one when Moderation hides, restores or withdraws it: a dilemma of the
 * curated catalog with every language of its number, and a dilemma of a player with its original
 * and every translation of it.
 */
export async function familyIdsOf(
  repository: DilemmaRepository,
  dilemmaId: string,
  languages: readonly string[],
): Promise<string[]> {
  const catalog = familyOf(dilemmaId, languages);
  if (catalog.length > 1) return catalog;
  const dilemma = await repository.findById(dilemmaId);
  if (!dilemma || dilemma.creator.type === 'curation-team') return catalog;
  const originalId = dilemma.translationOf?.dilemmaId ?? dilemma.id;
  const translations = await repository.findTranslationsOf(originalId);
  return [originalId, ...translations.map(({ id }) => id)];
}
