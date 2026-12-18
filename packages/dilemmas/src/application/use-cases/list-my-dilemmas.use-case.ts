import type { Dilemma, Visibility } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { hasGap } from '../../domain/vos/gap.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';

/** How a player sees each of their dilemmas: a public one, where it is in the catalog. */
export type MyDilemmaStatus =
  | 'rejected'
  | 'in-review'
  | 'private'
  | 'in-exploration'
  | 'in-catalog'
  | 'out-of-exploration'
  | 'hidden-by-reports'
  | 'withdrawn';

export interface MyDilemmaSummary {
  readonly dilemmaId: string;
  readonly visibility: Visibility;
  readonly language: string;
  readonly text: string;
  readonly status: MyDilemmaStatus;
  /** Whether changes wait in review while games play the version before them. */
  readonly changesInReview: boolean;
  readonly category: Category;
  readonly tags: readonly string[];
  readonly minimumAge: MinimumAge;
  readonly compromising: boolean;
  readonly hasGap: boolean;
  /** Of a public one, in every language: its games and its likes; none of a private one. */
  readonly figures: { readonly games: number; readonly likes: number } | null;
}

/** The status a player sees: a private dilemma games play is just private. */
export function myStatusOf(dilemma: Dilemma): MyDilemmaStatus {
  switch (dilemma.status) {
    case 'rejected':
    case 'in-review':
    case 'hidden-by-reports':
    case 'withdrawn':
      return dilemma.status;
    case 'in-exploration':
    case 'in-catalog':
    case 'out-of-exploration':
      return dilemma.visibility === 'public' ? dilemma.status : 'private';
    default:
      return 'private';
  }
}

/** What needs the player first: rejected, then in review, then the rest. */
const ORDER: readonly MyDilemmaStatus[] = [
  'rejected',
  'in-review',
  'private',
  'in-exploration',
  'in-catalog',
  'out-of-exploration',
  'hidden-by-reports',
  'withdrawn',
];

/**
 * The dilemmas a player created, private and public, in the language they wrote each one in: those
 * that need their attention first, then the newest first.
 */
export class ListMyDilemmasUseCase {
  readonly #repository: DilemmaRepository;
  readonly #played: PlayedDilemmas;

  constructor(repository: DilemmaRepository, played: PlayedDilemmas) {
    this.#repository = repository;
    this.#played = played;
  }

  async execute({ identity }: { readonly identity: string }): Promise<MyDilemmaSummary[]> {
    const created = await this.#repository.findCreatedBy(identity);
    const figures = new Map(
      await Promise.all(
        created
          .filter(({ visibility }) => visibility === 'public')
          .map(async (dilemma) => [dilemma.id, await this.#figuresOf(dilemma)] as const),
      ),
    );
    return created
      .map((dilemma) => ({
        dilemmaId: dilemma.id,
        visibility: dilemma.visibility,
        language: dilemma.language,
        text: dilemma.text,
        status: myStatusOf(dilemma),
        changesInReview: dilemma.pending !== undefined,
        category: dilemma.category,
        tags: dilemma.tags,
        minimumAge: dilemma.minimumAge,
        compromising: dilemma.compromising,
        hasGap: hasGap([dilemma.text, ...dilemma.options.map(({ text }) => text)]),
        figures: figures.get(dilemma.id) ?? null,
      }))
      .map((summary, index) => ({ summary, index }))
      .sort(
        (a, b) =>
          ORDER.indexOf(a.summary.status) - ORDER.indexOf(b.summary.status) || a.index - b.index,
      )
      .map(({ summary }) => summary);
  }

  /** The games and the likes of a public dilemma and its translations. */
  async #figuresOf(dilemma: Dilemma): Promise<{ games: number; likes: number }> {
    const family = [dilemma, ...(await this.#repository.findTranslationsOf(dilemma.id))];
    const [counts, likes] = await Promise.all([
      this.#played.countsOf(family.map(({ id, version }) => ({ dilemmaId: id, version }))),
      this.#played.likesAndAnswersOf(family.map(({ id }) => id)),
    ]);
    return {
      games: counts.games,
      likes: likes.reduce((sum, { gameLikes, catalogLikes }) => sum + gameLikes + catalogLikes, 0),
    };
  }
}
