import {
  type DilemmaQueries,
  type DilemmaRepository,
  ExploreCatalogUseCase,
  GetCatalogDilemmaUseCase,
  type WorldResultRepository,
} from '@thelever-app/dilemmas';
import {
  type Clock,
  type DilemmaCatalog,
  type DilemmaLikes,
  type DilemmaPlayQueries,
  LikeFromCatalogUseCase,
  ReportFromCatalogUseCase,
  type SealProvider,
} from '@thelever-app/game';
import { ModerationDilemmaReports } from '@thelever-app/integrations/game';
import type { ReceiveDilemmaReport } from '@thelever-app/moderation/published';
import { playedDilemmas } from './my-dilemmas.ts';

/** What the catalog needs, on the storage of the room server. */
export interface CatalogDependencies {
  readonly dilemmaRepository: DilemmaRepository;
  readonly dilemmaQueries: DilemmaQueries;
  /** The votes alone, which the answers of a dilemma count. */
  readonly worldResults: WorldResultRepository;
  readonly dilemmaPlays: DilemmaPlayQueries;
  /** The likes, which outlive the rooms. */
  readonly likes: DilemmaLikes;
  /** The dilemmas as Game reads them, which tells which ones are liked from the catalog. */
  readonly catalog: DilemmaCatalog;
  readonly sealProvider: SealProvider;
  readonly clock: Clock;
  /** Where the reports go. */
  readonly moderation: { readonly receiveDilemmaReport: ReceiveDilemmaReport };
}

/** The use cases of the catalog (glossary, «Catálogo»). */
export interface CatalogUseCases {
  readonly exploreCatalog: ExploreCatalogUseCase;
  readonly getCatalogDilemma: GetCatalogDilemmaUseCase;
  readonly likeFromCatalog: LikeFromCatalogUseCase;
  readonly reportFromCatalog: ReportFromCatalogUseCase;
}

export function catalogUseCases(dependencies: CatalogDependencies): CatalogUseCases {
  const { dilemmaRepository, likes, catalog, sealProvider, clock } = dependencies;
  const played = playedDilemmas(dependencies);
  return {
    exploreCatalog: new ExploreCatalogUseCase(
      dependencies.dilemmaQueries,
      dilemmaRepository,
      played,
    ),
    getCatalogDilemma: new GetCatalogDilemmaUseCase(
      dilemmaRepository,
      played,
      dependencies.worldResults,
    ),
    likeFromCatalog: new LikeFromCatalogUseCase(catalog, likes, sealProvider, clock),
    reportFromCatalog: new ReportFromCatalogUseCase(
      catalog,
      new ModerationDilemmaReports(dependencies.moderation.receiveDilemmaReport),
      clock,
    ),
  };
}
