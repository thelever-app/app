import type {
  Dilemma,
  OptionSnapshot,
  Translation,
  VersionSnapshot,
  Visibility,
} from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { DilemmaType } from '../../domain/vos/dilemma-type.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import type { Scale } from '../../domain/vos/scale.vo.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import type { WorldResultRepository } from '../ports/world-result-repository.port.ts';
import { ownDilemmaOf } from '../private-dilemmas.ts';
import {
  countedOf,
  type ExplorationProgress,
  explorationOf,
  publicCountsOf,
} from '../public-counts.ts';
import { topReactionsOf } from '../top-reactions.ts';
import { voteSplitOf } from '../vote-split.ts';
import { votesAloneTo } from '../votes-alone.ts';
import { type MyDilemmaStatus, myStatusOf } from './list-my-dilemmas.use-case.ts';

export interface MyDilemmaVersion {
  readonly version: number;
  readonly text: string;
  readonly options: readonly OptionSnapshot[];
  readonly category: Category;
  readonly tags: readonly string[];
  readonly minimumAge: MinimumAge;
  readonly compromising: boolean;
  readonly type: DilemmaType;
  readonly scale: Scale;
  readonly fixedOrder: boolean;
}

/** How a public dilemma is doing in one of its languages. */
export interface LanguageStatistics {
  readonly language: string;
  readonly games: number;
  readonly answers: number;
  /** Wherever they were given, each counted once. */
  readonly likes: number;
  readonly topReactions: readonly { readonly reaction: string; readonly count: number }[];
}

/** One of the languages the app translated a dilemma of a player into. */
export interface MyTranslation {
  readonly language: string;
  readonly text: string;
  /** In the order of the options of the dilemma. */
  readonly options: readonly string[];
  /** Automatic, or reviewed by the player. */
  readonly translation: Translation;
  /**
   * Of a public dilemma, whether a person still has to review it, or did not approve it: until
   * then its readers get the original.
   */
  readonly review: 'in-review' | 'rejected' | null;
}

export interface MyDilemma extends MyDilemmaVersion {
  readonly dilemmaId: string;
  readonly visibility: Visibility;
  readonly language: string;
  readonly status: MyDilemmaStatus;
  /** The changes waiting in review, if any. */
  readonly changesInReview: MyDilemmaVersion | null;
  /** Whether the player may publish it now. */
  readonly canBePublished: boolean;
  /** The languages it is translated into, for a dilemma games play. */
  readonly translations: readonly MyTranslation[];
  /** Only of one in exploration. */
  readonly exploration: ExplorationProgress | null;
  /**
   * Why the curation team rejected it, did not publish it or withdrew it, in the language of the
   * player.
   */
  readonly rejection: {
    readonly facts: string;
    readonly rule: string;
    readonly decidedAt: Date;
  } | null;
  readonly statistics: {
    /** Of every version and language. */
    readonly games: number;
    /** Of the games and, of a public one, the votes alone. */
    readonly answers: number;
    readonly topReactions: readonly { readonly reaction: string; readonly count: number }[];
    /** Of the current version, in every language; none until it can be shown. */
    readonly voteSplit: {
      readonly answers: number;
      readonly percentages: readonly number[];
    } | null;
    /** Of a public one, the original first: the games of each language and its likes; none of a private one. */
    readonly byLanguage: readonly LanguageStatistics[];
  };
}

function versionOf(version: Omit<VersionSnapshot, 'status'>): MyDilemmaVersion {
  return {
    version: version.number,
    text: version.text,
    options: version.options,
    category: version.category,
    tags: version.tags,
    minimumAge: version.minimumAge,
    compromising: version.compromising,
    type: version.type,
    scale: version.scale,
    fixedOrder: version.fixedOrder,
  };
}

/** The statuses whose reasons the creator reads. */
const DECIDED_BY_THE_TEAM: readonly MyDilemmaStatus[] = [
  'rejected',
  'publication-rejected',
  'withdrawn',
];

function translationOf(dilemma: Dilemma): MyTranslation {
  const { language, text, options, translation, status, visibility } = dilemma;
  return {
    language,
    text,
    options: options.map((option) => option.text),
    translation: translation ?? 'automatic',
    review:
      visibility === 'public' && (status === 'in-review' || status === 'rejected') ? status : null,
  };
}

/** A dilemma a player created, as they open it: its content, its status and how it is doing. */
export class GetMyDilemmaUseCase {
  readonly #repository: DilemmaRepository;
  readonly #played: PlayedDilemmas;
  readonly #worldResults: WorldResultRepository;
  readonly #explorationPlayers: number;

  /** `explorationPlayers`: how many players have to play a dilemma before its exploration ends. */
  constructor(
    repository: DilemmaRepository,
    played: PlayedDilemmas,
    worldResults: WorldResultRepository,
    explorationPlayers: number,
  ) {
    this.#repository = repository;
    this.#played = played;
    this.#worldResults = worldResults;
    this.#explorationPlayers = explorationPlayers;
  }

  async execute({
    identity,
    dilemmaId,
    readerLanguage,
  }: {
    readonly identity: string;
    readonly dilemmaId: string;
    /** The language of the app of the player, which the reasons of a rejection are read in. */
    readonly readerLanguage: string;
  }): Promise<MyDilemma> {
    const dilemma = await ownDilemmaOf(this.#repository, identity, dilemmaId);
    const translations = await this.#repository.findTranslationsOf(dilemma.id);
    const family = [dilemma, ...translations];
    const counts = await this.#played.countsOf(
      family.map(({ id, version }) => ({ dilemmaId: id, version })),
    );
    const isPublic = dilemma.visibility === 'public';
    const { version, pending } = dilemma.toSnapshot();
    const status = myStatusOf(dilemma);
    const { rejection } = dilemma;
    return {
      dilemmaId: dilemma.id,
      visibility: dilemma.visibility,
      language: dilemma.language,
      ...versionOf(version),
      status,
      changesInReview: pending ? versionOf(pending) : null,
      canBePublished: dilemma.canBePublished(),
      translations: translations.map(translationOf),
      exploration: explorationOf(
        dilemma,
        await publicCountsOf(this.#played, family),
        this.#explorationPlayers,
      ),
      rejection:
        rejection && DECIDED_BY_THE_TEAM.includes(status)
          ? {
              facts: rejection.facts[readerLanguage] ?? rejection.facts[dilemma.language] ?? '',
              rule: rejection.rule,
              decidedAt: rejection.decidedAt,
            }
          : null,
      statistics: {
        games: counts.games,
        answers:
          counts.answers +
          (isPublic ? await votesAloneTo(this.#worldResults, dilemma.id, dilemma.version) : 0),
        topReactions: topReactionsOf(counts.reactions),
        voteSplit: voteSplitOf(counts.currentAnswers, dilemma.options.length),
        byLanguage: isPublic ? await this.#byLanguage(family) : [],
      },
    };
  }

  /** How each language of a public dilemma is doing, in the order of the family. */
  async #byLanguage(family: readonly Dilemma[]): Promise<LanguageStatistics[]> {
    const [counts, likes] = await Promise.all([
      Promise.all(
        family.map(({ id, version }) => this.#played.countsOf([{ dilemmaId: id, version }])),
      ),
      this.#played.likesAndAnswersOf(family.map(countedOf)),
    ]);
    return family.map((member, index) => ({
      language: member.language,
      games: counts[index]?.games ?? 0,
      answers: counts[index]?.answers ?? 0,
      likes: (likes[index]?.gameLikes ?? 0) + (likes[index]?.catalogLikes ?? 0),
      topReactions: topReactionsOf(counts[index]?.reactions ?? []),
    }));
  }
}
