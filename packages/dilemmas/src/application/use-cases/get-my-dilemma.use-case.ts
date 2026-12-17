import type { OptionSnapshot, VersionSnapshot } from '../../domain/entities/dilemma.ts';
import type { Category } from '../../domain/vos/category.vo.ts';
import type { DilemmaType } from '../../domain/vos/dilemma-type.vo.ts';
import type { MinimumAge } from '../../domain/vos/minimum-age.vo.ts';
import type { Scale } from '../../domain/vos/scale.vo.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { PlayedDilemmas } from '../ports/played-dilemmas.port.ts';
import { privateDilemmaOf } from '../private-dilemmas.ts';
import { voteSplitOf } from '../vote-split.ts';
import { type MyDilemmaStatus, myStatusOf } from './list-my-dilemmas.use-case.ts';

/** How many reactions the statistics show, the most sent first. */
const TOP_REACTIONS = 3;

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

export interface MyDilemma extends MyDilemmaVersion {
  readonly dilemmaId: string;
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
    readonly answers: number;
    readonly topReactions: readonly { readonly reaction: string; readonly count: number }[];
    /** Of the current version, in every language; none until it can be shown. */
    readonly voteSplit: {
      readonly answers: number;
      readonly percentages: readonly number[];
    } | null;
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

  constructor(repository: DilemmaRepository, played: PlayedDilemmas) {
    this.#repository = repository;
    this.#played = played;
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
    const dilemma = await privateDilemmaOf(this.#repository, identity, dilemmaId);
    const translations = await this.#repository.findTranslationsOf(dilemma.id);
    const counts = await this.#played.countsOf(
      [dilemma, ...translations].map(({ id, version }) => ({ dilemmaId: id, version })),
    );
    const { version, pending } = dilemma.toSnapshot();
    const { rejection } = dilemma;
    return {
      dilemmaId: dilemma.id,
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
        answers: counts.answers,
        topReactions: [...counts.reactions]
          .sort((a, b) => b.count - a.count || a.reaction.localeCompare(b.reaction))
          .slice(0, TOP_REACTIONS),
        voteSplit: voteSplitOf(counts.currentAnswers, dilemma.options.length),
      },
    };
  }
}
