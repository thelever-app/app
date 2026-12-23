import type { Dilemma, FilterOutcome } from '../domain/entities/dilemma.ts';
import { hasGap } from '../domain/vos/gap.ts';
import { CreatorBlockedError } from './errors/creator-blocked.error.ts';
import type { BlockedCreators } from './ports/blocked-creators.port.ts';
import type { DilemmaRepository } from './ports/dilemma-repository.port.ts';
import type { DilemmaReviewer, Review, ReviewReason } from './ports/dilemma-reviewer.port.ts';
import type { DoubtfulDilemmas } from './ports/doubtful-dilemmas.port.ts';

/** CreatorBlockedError if the curation team blocked that player from creating dilemmas. */
export async function ensureNotBlocked(
  blockedCreators: BlockedCreators,
  identity: string,
): Promise<void> {
  const reasons = await blockedCreators.find(identity);
  if (reasons) throw new CreatorBlockedError(reasons);
}

/** Whether what the filter read is for older players, or more compromising, than the dilemma says. */
export function isStricterThan({ classification }: Review, dilemma: Dilemma): boolean {
  return (
    classification.minimumAge > dilemma.minimumAge ||
    (classification.compromising && !dilemma.compromising)
  );
}

/** Whether only one of them is about someone in the group: a translation is only if its original is. */
export function differsInTheGap(
  { text, options }: { readonly text: string; readonly options: readonly string[] },
  original: Dilemma,
): boolean {
  const originalTexts = [original.text, ...original.options.map((option) => option.text)];
  return hasGap([text, ...options]) !== hasGap(originalTexts);
}

/** A translation of a dilemma that is going public, with what the automatic filter said of it. */
export interface ReviewedTranslation {
  readonly translation: Dilemma;
  readonly outcome: FilterOutcome;
  readonly reasons: readonly ReviewReason[];
}

/**
 * What the automatic filter says of each translation of a dilemma that is going public. A person
 * decides on one it does not approve, since its original already passed the filter, and on one
 * about someone in the group when its original is not.
 */
export async function reviewTranslations(
  reviewer: DilemmaReviewer,
  translations: readonly Dilemma[],
  original: Dilemma,
): Promise<ReviewedTranslation[]> {
  return Promise.all(
    translations.map(async (translation) => {
      const content = {
        text: translation.text,
        options: translation.options.map(({ text }) => text),
      };
      const review = await reviewer.review({ ...content, readerLanguage: original.language });
      const passes =
        review.verdict === 'approved' &&
        !isStricterThan(review, translation) &&
        !differsInTheGap(content, original);
      return {
        translation,
        outcome: passes ? ('approved' as const) : ('doubtful' as const),
        reasons: review.reasons,
      };
    }),
  );
}

/**
 * Keeps the translations where their public original is, and hands the doubtful ones to the
 * curation team. To run in the transaction that keeps the original.
 */
export async function publishTranslations(
  original: Dilemma,
  reviewed: readonly ReviewedTranslation[],
  {
    repository,
    doubtful,
    identity,
    at,
  }: {
    readonly repository: DilemmaRepository;
    readonly doubtful: DoubtfulDilemmas;
    readonly identity: string;
    readonly at: Date;
  },
): Promise<void> {
  for (const { translation, outcome, reasons } of reviewed) {
    translation.followPublicationOf(original, outcome);
    await repository.save(translation);
    if (translation.status !== 'in-review') continue;
    await doubtful.send({
      dilemmaId: translation.id,
      version: translation.version,
      purpose: 'translation',
      reasons: reasons.map(({ rule, facts }) => ({ rule, facts })),
      language: original.language,
      identity,
      flaggedAt: at,
    });
  }
}
