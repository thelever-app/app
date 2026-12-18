import type { DilemmaStatus } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import { hasGap } from '../../domain/vos/gap.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { openFromCatalog } from '../open-by-link.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';
import { topReactionsOf } from '../top-reactions.ts';
import { votesAloneTo } from '../votes-alone.ts';

export interface GetCatalogDilemmaInput {
  /** The dilemma, by the public id its row of the catalog carries. */
  readonly publicId: string;
  /** Who opens it, if they have an identity: whether it is theirs and whether they liked it. */
  readonly identity?: string;
  /** Someone under 18 never sees a dilemma for adults. */
  readonly underEighteen: boolean;
}

export interface CatalogDilemma {
  readonly dilemmaId: string;
  readonly publicId: string;
  readonly language: string;
  readonly name?: string;
  /** With the gap "someone in the group" as Dilemmas keeps it. */
  readonly text: string;
  readonly options: readonly { readonly optionId: string; readonly text: string }[];
  readonly category: Category;
  readonly tags: readonly string[];
  readonly minimumAge: MinimumAge;
  readonly compromising: boolean;
  /** A dilemma with the gap needs a group: it is not voted alone. */
  readonly hasGap: boolean;
  /** In the general catalog, or in exploration. */
  readonly status: DilemmaStatus;
  /** Whether the player who opens it created it, or its original. */
  readonly own: boolean;
  /** Of the curation team, or of the community: never who in it. */
  readonly byTheCurationTeam: boolean;
  /** Where the player who opens it liked it; null if they did not. */
  readonly liked: 'game' | 'catalog' | null;
  /** Of the dilemma and its translations, of every version: never how people voted it. */
  readonly statistics: {
    /** The games of the rooms and the sent games that revealed it. */
    readonly games: number;
    /** The answers of those games and the votes alone. */
    readonly answers: number;
    /** Wherever they were given, each counted once. */
    readonly likes: number;
    readonly topReactions: readonly { readonly reaction: string; readonly count: number }[];
  };
}

/**
 * A dilemma of the catalog as a player opens it: its content and how it is doing, in all its
 * languages, but never how people voted it nor who created it. Only one the catalog shows
 * (DilemmaNotFoundError), and never one for adults to someone under 18 (DilemmaOnlyForAdultsError).
 */
export class GetCatalogDilemmaUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #played: PlayedDilemmas;
  readonly #worldResults: WorldResultRepository;

  constructor(
    dilemmaRepository: DilemmaRepository,
    played: PlayedDilemmas,
    worldResults: WorldResultRepository,
  ) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#played = played;
    this.#worldResults = worldResults;
  }

  async execute({
    publicId,
    identity,
    underEighteen,
  }: GetCatalogDilemmaInput): Promise<CatalogDilemma> {
    const dilemma = await openFromCatalog(this.#dilemmaRepository, publicId, underEighteen);
    const original = dilemma.translationOf
      ? await this.#dilemmaRepository.findById(dilemma.translationOf.dilemmaId)
      : dilemma;
    const originalId = original?.id ?? dilemma.id;
    const family = [
      ...(original ? [original] : [dilemma]),
      ...(await this.#dilemmaRepository.findTranslationsOf(originalId)),
    ];
    const versions = family.map(({ id, version }) => ({ dilemmaId: id, version }));
    const [counts, likesAndAnswers, votesAlone, likes] = await Promise.all([
      this.#played.countsOf(versions),
      this.#played.likesAndAnswersOf(family.map(({ id }) => id)),
      votesAloneTo(this.#worldResults, originalId, original?.version ?? dilemma.version),
      identity === undefined ? Promise.resolve([]) : this.#played.likesOf(identity),
    ]);
    return {
      dilemmaId: dilemma.id,
      publicId: dilemma.publicId,
      language: dilemma.language,
      ...(dilemma.name !== undefined && { name: dilemma.name }),
      text: dilemma.text,
      options: dilemma.options.map(({ id, text }) => ({ optionId: id, text })),
      category: dilemma.category,
      tags: dilemma.tags,
      minimumAge: dilemma.minimumAge,
      compromising: dilemma.compromising,
      hasGap: hasGap([dilemma.text, ...dilemma.options.map(({ text }) => text)]),
      status: dilemma.status,
      own: identity !== undefined && dilemma.isCreatedBy(identity),
      byTheCurationTeam: dilemma.creator.type === 'curation-team',
      liked: likes.find(({ dilemmaId }) => dilemmaId === dilemma.id)?.givenIn ?? null,
      statistics: {
        games: counts.games,
        answers: counts.answers + votesAlone,
        likes: likesAndAnswers.reduce(
          (sum, { gameLikes, catalogLikes }) => sum + gameLikes + catalogLikes,
          0,
        ),
        topReactions: topReactionsOf(counts.reactions),
      },
    };
  }
}
