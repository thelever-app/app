import type { Rejection } from '../../domain/entities/dilemma.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { Dilemma } from '../../domain/entities/dilemma.ts';
import type { Clock } from '../ports/clock.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { DilemmaReviewer } from '../ports/dilemma-reviewer.port.ts';
import type { DoubtfulDilemmas } from '../ports/doubtful-dilemmas.port.ts';
import type { Translator } from '../ports/translator.port.ts';
import { translationsOf } from '../private-dilemmas.ts';
import { publishTranslations, reviewTranslations } from '../publishing.ts';

export interface DecideDilemmaVersionInput {
  readonly dilemmaId: string;
  readonly version: number;
}

/** How Moderation tells that the curation team approved a version of a dilemma of a player. */
export interface ApproveDilemmaVersion {
  /** False if that version no longer waits for it. */
  execute(input: DecideDilemmaVersionInput): Promise<boolean>;
}

/** How Moderation tells that the curation team rejected a version of a dilemma of a player. */
export interface RejectDilemmaVersion {
  /** False if that version no longer waits for it. */
  execute(input: DecideDilemmaVersionInput & { readonly rejection: Rejection }): Promise<boolean>;
}

/**
 * The curation team approves a version of a dilemma of a player: a private one is played from then
 * on, in every language, since changes approved are translated then; one its creator published, or
 * its changes, enters the exploration, with the translations the automatic filter approves; and a
 * translation joins its original where it is.
 */
export class ApproveDilemmaVersionUseCase implements ApproveDilemmaVersion {
  readonly #repository: DilemmaRepository;
  readonly #translator: Translator;
  readonly #reviewer: DilemmaReviewer;
  readonly #doubtful: DoubtfulDilemmas;
  readonly #idGenerator: IdGenerator;
  readonly #clock: Clock;
  readonly #languages: readonly string[];

  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly translator: Translator;
    readonly reviewer: DilemmaReviewer;
    readonly doubtful: DoubtfulDilemmas;
    readonly idGenerator: IdGenerator;
    readonly clock: Clock;
    readonly languages: readonly string[];
  }) {
    this.#repository = ports.repository;
    this.#translator = ports.translator;
    this.#reviewer = ports.reviewer;
    this.#doubtful = ports.doubtful;
    this.#idGenerator = ports.idGenerator;
    this.#clock = ports.clock;
    this.#languages = ports.languages;
  }

  async execute({ dilemmaId, version }: DecideDilemmaVersionInput): Promise<boolean> {
    const dilemma = await this.#repository.findById(dilemmaId);
    if (!dilemma) return false;
    const before = dilemma.pending;
    if (!dilemma.approveVersion(version)) return false;
    if (dilemma.translationOf) {
      const original = await this.#repository.findById(dilemma.translationOf.dilemmaId);
      if (original) dilemma.followPublicationOf(original, 'approved');
      await this.#repository.save(dilemma);
      return true;
    }
    // Changes approved are translated now; a first version was translated when it was saved.
    const translations =
      before === undefined
        ? await this.#repository.findTranslationsOf(dilemma.id)
        : await translationsOf(dilemma, {
            repository: this.#repository,
            translator: this.#translator,
            idGenerator: this.#idGenerator,
            languages: this.#languages,
          });
    if (dilemma.visibility === 'public') await this.#publish(dilemma, translations);
    else await this.#play(dilemma, translations);
    return true;
  }

  async #play(dilemma: Dilemma, translations: readonly Dilemma[]): Promise<void> {
    await this.#repository.save(dilemma);
    for (const translation of translations) {
      translation.followStatusOf(dilemma);
      await this.#repository.save(translation);
    }
  }

  async #publish(dilemma: Dilemma, translations: readonly Dilemma[]): Promise<void> {
    const reviewed = await reviewTranslations(this.#reviewer, translations, dilemma);
    await this.#repository.save(dilemma);
    await publishTranslations(dilemma, reviewed, {
      repository: this.#repository,
      doubtful: this.#doubtful,
      identity: dilemma.creator.type === 'player' ? dilemma.creator.identity : '',
      at: this.#clock.now(),
    });
  }
}

/**
 * The curation team rejects a version of a dilemma of a player: changes are discarded; a dilemma
 * never approved stays rejected, with the reasons, in every language; one its creator published
 * stays private and in play; and a translation stays out alone.
 */
export class RejectDilemmaVersionUseCase implements RejectDilemmaVersion {
  readonly #repository: DilemmaRepository;

  constructor(repository: DilemmaRepository) {
    this.#repository = repository;
  }

  async execute({
    dilemmaId,
    version,
    rejection,
  }: DecideDilemmaVersionInput & { readonly rejection: Rejection }): Promise<boolean> {
    const dilemma = await this.#repository.findById(dilemmaId);
    if (!dilemma?.rejectVersion(version, rejection)) return false;
    await this.#repository.save(dilemma);
    if (dilemma.status !== 'rejected' || dilemma.translationOf) return true;
    for (const translation of await this.#repository.findTranslationsOf(dilemma.id)) {
      translation.followStatusOf(dilemma);
      await this.#repository.save(translation);
    }
    return true;
  }
}
