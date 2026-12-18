import { Dilemma } from '../domain/entities/dilemma.ts';
import type { IdGenerator } from '../domain/ports/id-generator.port.ts';
import type { Translator } from './ports/translator.port.ts';
import type { DilemmaRepository } from './ports/dilemma-repository.port.ts';
import type { DilemmaReviewer, Review } from './ports/dilemma-reviewer.port.ts';
import type { RecentReviews } from './ports/recent-reviews.port.ts';
import { DilemmaNotFoundError } from './errors/dilemma-not-found.error.ts';
import { DailyLimitReachedError } from './errors/daily-limit-reached.error.ts';
import type { Clock } from './ports/clock.port.ts';
import type { DailyRequestKind, DailyRequests } from './ports/daily-requests.port.ts';

/** What identifies the content of a dilemma a player wrote, for the review of its preview. */
export function contentKey(text: string, options: readonly string[]): string {
  return JSON.stringify([text.trim(), ...options.map((option) => option.trim())]);
}

/**
 * The review of what a player wrote: the one of the preview they just saw, or a new one if there
 * is none. A new one is kept also for its spelling corrected, which is what the preview shows.
 */
export async function reviewOf(
  { reviewer, recentReviews }: { reviewer: DilemmaReviewer; recentReviews: RecentReviews },
  identity: string,
  content: {
    readonly text: string;
    readonly options: readonly string[];
    readonly readerLanguage: string;
  },
): Promise<Review> {
  const key = contentKey(content.text, content.options);
  const recent = recentReviews.find(identity, key);
  if (recent) return recent;
  const review = await reviewer.review(content);
  recentReviews.keep(identity, key, review);
  if (review.corrected) {
    recentReviews.keep(
      identity,
      contentKey(review.corrected.text, review.corrected.options),
      review,
    );
  }
  return review;
}

/**
 * Counts a preview or a save of the player today (UTC); DailyLimitReachedError if they already
 * asked for `limit` of that kind today.
 */
export async function takeDailyRequest(
  { dailyRequests, clock }: { dailyRequests: DailyRequests; clock: Clock },
  identity: string,
  kind: DailyRequestKind,
  limit: number,
): Promise<void> {
  const today = clock.now().toISOString().slice(0, 10);
  if (!(await dailyRequests.take(identity, kind, today, limit))) {
    throw new DailyLimitReachedError(kind);
  }
}

/** The language a dilemma is written in, as the filter read it, if the app has it; if not, the player's. */
export function languageOf(
  review: Review,
  readerLanguage: string,
  languages: readonly string[],
): string {
  return languages.includes(review.classification.language)
    ? review.classification.language
    : readerLanguage;
}

/** A dilemma that player created, private or public, as an original; DilemmaNotFoundError for anyone else's. */
export async function ownDilemmaOf(
  repository: DilemmaRepository,
  identity: string,
  dilemmaId: string,
): Promise<Dilemma> {
  const dilemma = await repository.findById(dilemmaId);
  if (!dilemma?.isCreatedBy(identity) || dilemma.translationOf) {
    throw new DilemmaNotFoundError(dilemmaId);
  }
  return dilemma;
}

/** A private dilemma of that player, as an original; DilemmaNotFoundError for anyone else's. */
export async function privateDilemmaOf(
  repository: DilemmaRepository,
  identity: string,
  dilemmaId: string,
): Promise<Dilemma> {
  const dilemma = await repository.findById(dilemmaId);
  if (!dilemma?.isPrivateOf(identity) || dilemma.translationOf) {
    throw new DilemmaNotFoundError(dilemmaId);
  }
  return dilemma;
}

/**
 * The translations of a private dilemma at its current version, into every other language of the
 * app: those it has, translated again, and those it lacks, new. The translator is asked once.
 */
export async function translationsOf(
  original: Dilemma,
  {
    repository,
    translator,
    idGenerator,
    languages,
  }: {
    readonly repository: DilemmaRepository;
    readonly translator: Translator;
    readonly idGenerator: IdGenerator;
    readonly languages: readonly string[];
  },
): Promise<Dilemma[]> {
  const others = languages.filter((language) => language !== original.language);
  const existing = await repository.findTranslationsOf(original.id);
  const translated = await translator.translate(
    {
      // A private dilemma has no name: the public web never shows it.
      name: '',
      text: original.text,
      options: original.options.map(({ text }) => text),
      tags: original.tags,
    },
    original.language,
    others,
  );
  return others.flatMap((language) => {
    const content = translated.get(language);
    if (!content) return [];
    const { text, options, tags } = content;
    const translation = existing.find((dilemma) => dilemma.language === language);
    if (!translation) {
      return [Dilemma.translate(original, { language, text, options, tags }, idGenerator)];
    }
    translation.retranslate(original, { text, options, tags }, idGenerator);
    return [translation];
  });
}
