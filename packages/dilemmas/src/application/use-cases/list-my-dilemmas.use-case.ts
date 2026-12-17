import type { Dilemma } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import { hasGap } from '../../domain/vos/gap.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';

/** How a player sees each of their dilemmas. */
export type MyDilemmaStatus =
  'rejected' | 'in-review' | 'private' | 'hidden-by-reports' | 'withdrawn';

export interface MyDilemmaSummary {
  readonly dilemmaId: string;
  readonly language: string;
  readonly text: string;
  readonly status: MyDilemmaStatus;
  /** Whether changes wait in review while games play the version before them. */
  readonly changesInReview: boolean;
  readonly category: Category;
  readonly minimumAge: MinimumAge;
  readonly compromising: boolean;
  readonly hasGap: boolean;
}

/** The status a player sees: a private dilemma games play is just private. */
export function myStatusOf(dilemma: Dilemma): MyDilemmaStatus {
  switch (dilemma.status) {
    case 'rejected':
    case 'in-review':
    case 'hidden-by-reports':
    case 'withdrawn':
      return dilemma.status;
    default:
      return 'private';
  }
}

/** What needs the player first: rejected, then in review, then the rest. */
const ORDER: readonly MyDilemmaStatus[] = [
  'rejected',
  'in-review',
  'private',
  'hidden-by-reports',
  'withdrawn',
];

/**
 * The dilemmas a player created, in the language they wrote each one in: those that need their
 * attention first, then the newest first.
 */
export class ListMyDilemmasUseCase {
  readonly #repository: DilemmaRepository;

  constructor(repository: DilemmaRepository) {
    this.#repository = repository;
  }

  async execute({ identity }: { readonly identity: string }): Promise<MyDilemmaSummary[]> {
    const created = await this.#repository.findCreatedBy(identity);
    return created
      .filter((dilemma) => dilemma.visibility === 'private')
      .map((dilemma) => ({
        dilemmaId: dilemma.id,
        language: dilemma.language,
        text: dilemma.text,
        status: myStatusOf(dilemma),
        changesInReview: dilemma.pending !== undefined,
        category: dilemma.category,
        minimumAge: dilemma.minimumAge,
        compromising: dilemma.compromising,
        hasGap: hasGap([dilemma.text, ...dilemma.options.map(({ text }) => text)]),
      }))
      .map((summary, index) => ({ summary, index }))
      .sort(
        (a, b) =>
          ORDER.indexOf(a.summary.status) - ORDER.indexOf(b.summary.status) || a.index - b.index,
      )
      .map(({ summary }) => summary);
  }
}
