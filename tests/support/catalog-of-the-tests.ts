import type {
  CandidateDilemma,
  CandidateSearch,
  CatalogPage,
  DilemmaCatalog,
  DilemmaContent,
  DilemmaSearch,
  GameDilemma,
  SearchPage,
} from '@thelever-app/game';
import type {
  InMemoryDilemma,
  InMemoryDilemmaCatalog,
  InMemoryDilemmaStatus,
} from '@thelever-app/game/in-memory';

/**
 * What Game plays from in the scenarios: the dilemmas of the tests, which play the part of the
 * catalog, and the private dilemmas players create, which Dilemmas keeps and Game reads through
 * what Dilemmas publishes, as in the room server.
 */
export class CatalogOfTheTests implements DilemmaCatalog {
  readonly #tests: InMemoryDilemmaCatalog;
  readonly #created: DilemmaCatalog;

  constructor(tests: InMemoryDilemmaCatalog, created: DilemmaCatalog) {
    this.#tests = tests;
    this.#created = created;
  }

  /** Dilemmas brought a dilemma into the catalog: the tests play the part of Dilemmas. */
  add(dilemma: InMemoryDilemma): void {
    this.#tests.add(dilemma);
  }

  /** Where that dilemma of the tests is now. */
  statusOf(dilemmaId: string): InMemoryDilemmaStatus {
    return this.#tests.statusOf(dilemmaId);
  }

  async findOptionIds(dilemmaIds: readonly string[]): Promise<readonly GameDilemma[]> {
    return this.#inOrder(dilemmaIds, (catalog, ids) => catalog.findOptionIds(ids));
  }

  async findContents(
    dilemmas: readonly { readonly dilemmaId: string; readonly version: number }[],
    language: string,
  ): Promise<readonly DilemmaContent[]> {
    const tests = dilemmas.filter(({ dilemmaId }) => this.#isOfTheTests(dilemmaId));
    const created = dilemmas.filter(({ dilemmaId }) => !this.#isOfTheTests(dilemmaId));
    const found = [
      ...(tests.length > 0 ? await this.#tests.findContents(tests, language) : []),
      ...(created.length > 0 ? await this.#created.findContents(created, language) : []),
    ];
    return dilemmas.map(({ dilemmaId }) =>
      found.find((dilemma) => dilemma.dilemmaId === dilemmaId)!,
    );
  }

  /** Those of the tests: the games of a scenario never draw what its players publish. */
  async findCandidates(criteria: CandidateSearch): Promise<readonly CandidateDilemma[]> {
    return this.#tests.findCandidates(criteria);
  }

  /**
   * The private ones in Dilemmas; the public ones among the dilemmas of the tests, but those a
   * search by id asks for that a scenario added to the curated catalog, which Dilemmas keeps.
   */
  async search(criteria: DilemmaSearch, page: SearchPage): Promise<CatalogPage> {
    if (criteria.status === 'own') return this.#created.search(criteria, page);
    const { dilemmaIds } = criteria;
    const created = dilemmaIds?.filter((dilemmaId) => !this.#isOfTheTests(dilemmaId)) ?? [];
    if (!dilemmaIds || created.length === 0) return this.#tests.search(criteria, page);
    const tests = dilemmaIds.filter((dilemmaId) => this.#isOfTheTests(dilemmaId));
    const found = [
      ...(tests.length > 0
        ? (await this.#tests.search({ ...criteria, dilemmaIds: tests }, page)).dilemmas
        : []),
      ...(await this.#created.search({ ...criteria, dilemmaIds: created }, page)).dilemmas,
    ];
    return { dilemmas: found };
  }

  async likeableFromCatalog(dilemmaId: string, identity: string): Promise<number | null> {
    return this.#isOfTheTests(dilemmaId)
      ? this.#tests.likeableFromCatalog(dilemmaId, identity)
      : this.#created.likeableFromCatalog(dilemmaId, identity);
  }

  async #inOrder<T extends { readonly dilemmaId: string }>(
    dilemmaIds: readonly string[],
    find: (catalog: DilemmaCatalog, ids: readonly string[]) => Promise<readonly T[]>,
  ): Promise<T[]> {
    const tests = dilemmaIds.filter((dilemmaId) => this.#isOfTheTests(dilemmaId));
    const created = dilemmaIds.filter((dilemmaId) => !this.#isOfTheTests(dilemmaId));
    const found = [
      ...(tests.length > 0 ? await find(this.#tests, tests) : []),
      ...(created.length > 0 ? await find(this.#created, created) : []),
    ];
    return dilemmaIds.map((dilemmaId) => found.find((dilemma) => dilemma.dilemmaId === dilemmaId)!);
  }

  #isOfTheTests(dilemmaId: string): boolean {
    try {
      this.#tests.statusOf(dilemmaId);
      return true;
    } catch {
      return false;
    }
  }
}
