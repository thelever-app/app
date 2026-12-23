import type { Dilemma, Publication, Visibility } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { hasGap } from '../../domain/vos/gap.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import { type ExplorationProgress, explorationOf, publicCountsOf } from '../public-counts.ts';

/**
 * How a player sees each of their dilemmas: a public one, where it is in the catalog; and a private
 * one they published, what came of it: in review, not published by the curation team, or out of the
 * exploration because the players did not like it enough.
 */
export type MyDilemmaStatus =
  | 'rejected'
  | 'publication-rejected'
  | 'in-review'
  | 'publication-in-review'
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
  /** Only of one in exploration. */
  readonly exploration: ExplorationProgress | null;
}

const STATUS_OF_PUBLICATION: Readonly<Record<Publication, MyDilemmaStatus>> = {
  'in-review': 'publication-in-review',
  rejected: 'publication-rejected',
  'not-liked-enough': 'out-of-exploration',
};

/** The status a player sees: a private dilemma games play is just private, or what came of publishing it. */
export function myStatusOf(dilemma: Dilemma): MyDilemmaStatus {
  switch (dilemma.status) {
    case 'rejected':
    case 'in-review':
    case 'hidden-by-reports':
    case 'withdrawn':
      return dilemma.status;
    case 'in-exploration':
    case 'in-catalog':
      return dilemma.visibility === 'public' ? dilemma.status : 'private';
    case 'approved':
      return dilemma.publication ? STATUS_OF_PUBLICATION[dilemma.publication] : 'private';
  }
}

/** What needs the player first: rejected, then in review, then the rest. */
const ORDER: readonly MyDilemmaStatus[] = [
  'rejected',
  'publication-rejected',
  'in-review',
  'publication-in-review',
  'out-of-exploration',
  'private',
  'in-exploration',
  'in-catalog',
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
  readonly #explorationPlayers: number;

  /** `explorationPlayers`: how many players have to play a dilemma before its exploration ends. */
  constructor(repository: DilemmaRepository, played: PlayedDilemmas, explorationPlayers: number) {
    this.#repository = repository;
    this.#played = played;
    this.#explorationPlayers = explorationPlayers;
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
        figures: figures.get(dilemma.id)?.figures ?? null,
        exploration: figures.get(dilemma.id)?.exploration ?? null,
      }))
      .map((summary, index) => ({ summary, index }))
      .sort(
        (a, b) =>
          ORDER.indexOf(a.summary.status) - ORDER.indexOf(b.summary.status) || a.index - b.index,
      )
      .map(({ summary }) => summary);
  }

  /** The games and the likes of a public dilemma and its translations, and how its exploration goes. */
  async #figuresOf(
    dilemma: Dilemma,
  ): Promise<Required<Pick<MyDilemmaSummary, 'figures' | 'exploration'>>> {
    const family = [dilemma, ...(await this.#repository.findTranslationsOf(dilemma.id))];
    const [counts, rated] = await Promise.all([
      this.#played.countsOf(family.map(({ id, version }) => ({ dilemmaId: id, version }))),
      publicCountsOf(this.#played, family),
    ]);
    return {
      figures: { games: counts.games, likes: rated.gameLikes + rated.catalogLikes },
      exploration: explorationOf(dilemma, rated, this.#explorationPlayers),
    };
  }
}
