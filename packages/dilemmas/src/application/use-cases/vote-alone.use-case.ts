import { ballotOf } from '../ballot.ts';
import { AlreadyVotedError } from '../errors/already-voted.error.ts';
import { openByLink, openToVoteAloneFromCatalog } from '../open-by-link.ts';
import type { DilemmaRepository } from '../ports/dilemma-repository.port.ts';
import type { Ballot, WorldResultRepository } from '../ports/world-result-repository.port.ts';

export interface VoteAloneInput {
  /** Who votes, which is kept to count them once and never with what they voted. */
  readonly identity: string;
  /** The dilemma, by the public id of the link that opened it, in its language. */
  readonly publicId: string;
  readonly optionId: string;
  /**
   * When the player votes it from the catalog, and whether they are under 18: then also one for
   * adults to someone of 18 or over, and a compromising one or one in exploration, but never one
   * with the gap.
   */
  readonly fromCatalog?: { readonly underEighteen: boolean };
}

/** The vote as it counted: for the original and by position, and the language it was read in. */
export interface VoteAloneOutput extends Ballot {
  readonly language: string;
}

/**
 * Counts a vote alone for the world result of the dilemma, with those of its translations: once
 * for each identity and version of the original (AlreadyVotedError the second time). Only for a
 * dilemma a link of the public web leads to, or the catalog for its vote alone (DilemmaNotFoundError,
 * or DilemmaOnlyForAdultsError), and one of its options (UnknownOptionError). Its option is not seen
 * until the results are published.
 */
export class VoteAloneUseCase {
  readonly #dilemmaRepository: DilemmaRepository;
  readonly #worldResults: WorldResultRepository;

  constructor(dilemmaRepository: DilemmaRepository, worldResults: WorldResultRepository) {
    this.#dilemmaRepository = dilemmaRepository;
    this.#worldResults = worldResults;
  }

  async execute({
    identity,
    publicId,
    optionId,
    fromCatalog,
  }: VoteAloneInput): Promise<VoteAloneOutput> {
    const dilemma = fromCatalog
      ? await openToVoteAloneFromCatalog(
          this.#dilemmaRepository,
          publicId,
          fromCatalog.underEighteen,
        )
      : await openByLink(this.#dilemmaRepository, publicId);
    const ballot = ballotOf(dilemma, optionId);
    if (!(await this.#worldResults.countVote(identity, ballot))) {
      throw new AlreadyVotedError(ballot.dilemmaId, ballot.version);
    }
    return { ...ballot, language: dilemma.language };
  }
}
