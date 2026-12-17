import type { Rejection } from '../../domain/entities/dilemma.ts';
import type { IdGenerator } from '../../domain/ports/id-generator.port.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { Translator } from '../ports/translator.port.ts';
import { translationsOf } from '../private-dilemmas.ts';

export interface DecideDilemmaVersionInput {
  readonly dilemmaId: string;
  readonly version: number;
}

/** How Moderation tells that the curation team approved a doubtful version of a private dilemma. */
export interface ApproveDilemmaVersion {
  /** False if that version no longer waits for it. */
  execute(input: DecideDilemmaVersionInput): Promise<boolean>;
}

/** How Moderation tells that the curation team rejected a doubtful version of a private dilemma. */
export interface RejectDilemmaVersion {
  /** False if that version no longer waits for it. */
  execute(input: DecideDilemmaVersionInput & { readonly rejection: Rejection }): Promise<boolean>;
}

/**
 * The curation team approves a doubtful version of a private dilemma: games play it from then on,
 * in every language, since changes approved are translated then.
 */
export class ApproveDilemmaVersionUseCase implements ApproveDilemmaVersion {
  readonly #repository: DilemmaRepository;
  readonly #translator: Translator;
  readonly #idGenerator: IdGenerator;
  readonly #languages: readonly string[];

  constructor(ports: {
    readonly repository: DilemmaRepository;
    readonly translator: Translator;
    readonly idGenerator: IdGenerator;
    readonly languages: readonly string[];
  }) {
    this.#repository = ports.repository;
    this.#translator = ports.translator;
    this.#idGenerator = ports.idGenerator;
    this.#languages = ports.languages;
  }

  async execute({ dilemmaId, version }: DecideDilemmaVersionInput): Promise<boolean> {
    const dilemma = await this.#repository.findById(dilemmaId);
    if (!dilemma) return false;
    const before = dilemma.version;
    if (!dilemma.approveVersion(version)) return false;
    const translations =
      dilemma.version === before
        ? await this.#repository.findTranslationsOf(dilemma.id)
        : await translationsOf(dilemma, {
            repository: this.#repository,
            translator: this.#translator,
            idGenerator: this.#idGenerator,
            languages: this.#languages,
          });
    await this.#repository.save(dilemma);
    for (const translation of translations) {
      translation.followStatusOf(dilemma);
      await this.#repository.save(translation);
    }
    return true;
  }
}

/**
 * The curation team rejects a doubtful version of a private dilemma: changes are discarded, and a
 * dilemma never approved stays rejected, with the reasons, in every language.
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
    for (const translation of await this.#repository.findTranslationsOf(dilemma.id)) {
      translation.followStatusOf(dilemma);
      await this.#repository.save(translation);
    }
    return true;
  }
}
