import type {
  Dilemma,
  OptionSnapshot,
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

export interface MyDilemma extends MyDilemmaVersion {
  readonly dilemmaId: string;
  readonly visibility: Visibility;
  readonly language: string;
  readonly status: MyDilemmaStatus;
  /** The changes waiting in review, if any. */
  readonly changesInReview: MyDilemmaVersion | null;
  /** Why the curation team rejected it, in the language of the player; only when rejected. */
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
    /**
     * Of the current version of a private one, in every language; none until it can be shown, nor
     * of a public one yet.
     */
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

/** A dilemma a player created, as they open it: its content, its status and how it is doing. */
export class GetMyDilemmaUseCase {
  readonly #repository: DilemmaRepository;
  readonly #played: PlayedDilemmas;
  readonly #worldResults: WorldResultRepository;

  constructor(
    repository: DilemmaRepository,
    played: PlayedDilemmas,
    worldResults: WorldResultRepository,
  ) {
    this.#repository = repository;
    this.#played = played;
    this.#worldResults = worldResults;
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
    const { rejection } = dilemma;
    return {
      dilemmaId: dilemma.id,
      visibility: dilemma.visibility,
      language: dilemma.language,
      ...versionOf(version),
      status: myStatusOf(dilemma),
      changesInReview: pending ? versionOf(pending) : null,
      rejection:
        rejection && (dilemma.status === 'rejected' || dilemma.status === 'withdrawn')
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
        voteSplit: isPublic ? null : voteSplitOf(counts.currentAnswers, dilemma.options.length),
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
      this.#played.likesAndAnswersOf(family.map(({ id }) => id)),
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
