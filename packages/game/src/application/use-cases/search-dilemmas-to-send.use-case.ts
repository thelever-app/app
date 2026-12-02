import type { Category } from '../../domain/vos/category.vo.ts';
import type { CatalogPage, DilemmaCatalog } from '../ports/dilemma-catalog.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import { SEARCH_PAGE_SIZE } from './search-dilemmas.use-case.ts';

export interface SearchDilemmasToSendInput {
  /** Who searches, from their verified token: under 18, nothing for adults. */
  readonly identity: string;
  /** The language of the device of the sender, which the game takes. */
  readonly language: string;
  /** Whether the game the sender sets up has dilemmas for adults. */
  readonly adultsOnly: boolean;
  /** Whether it has compromising dilemmas: only an anonymous one. */
  readonly compromisingDilemmas: boolean;
  readonly category?: Category;
  readonly text?: string;
  readonly after?: string;
}

/**
 * The dilemmas of the general catalog that suit the game the sender sets up, to choose the dilemma
 * of a specific round, twenty at a time, as the settings of a room search them; without a room,
 * from what the sender set.
 */
export class SearchDilemmasToSendUseCase {
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #sealProvider: SealProvider;

  constructor(dilemmaCatalog: DilemmaCatalog, sealProvider: SealProvider) {
    this.#dilemmaCatalog = dilemmaCatalog;
    this.#sealProvider = sealProvider;
  }

  async execute({
    identity,
    language,
    adultsOnly,
    compromisingDilemmas,
    category,
    text,
    after,
  }: SearchDilemmasToSendInput): Promise<CatalogPage> {
    const { underEighteen } = await this.#sealProvider.sealFor(identity);
    return this.#dilemmaCatalog.search(
      {
        ...(category && { categories: [category] }),
        ...(text && { text }),
        maximumMinimumAge: adultsOnly && !underEighteen ? 18 : 16,
        status: 'in-catalog',
        language,
        includeCompromising: compromisingDilemmas,
      },
      { size: SEARCH_PAGE_SIZE, ...(after !== undefined && { after }) },
    );
  }
}
