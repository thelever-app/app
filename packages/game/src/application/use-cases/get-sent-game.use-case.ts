import type { DidNotVoteReason } from '../../domain/entities/game.ts';
import {
  KEPT_AFTER_CLOSING_MS,
  type DeadlineHours,
  type SentGamePredictions,
  type SentGame,
  type SentGameMember,
} from '../../domain/entities/sent-game.ts';
import { AdultsOnlySentGameError } from '../../domain/errors/adults-only-sent-game.error.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { DilemmaRevealed } from '../../domain/services/dilemma-rules.ts';
import type { GameTitle, KnownBest } from '../../domain/services/game-results.ts';
import type { RankedPlayer } from '../../domain/services/rank-by-points.ts';
import type { AmbienceOrCustom } from '../../domain/vos/ambience.vo.ts';
import type { VotePrediction } from '../../domain/vos/answer.vo.ts';
import type { PredictedShare } from '../../domain/vos/distribution-prediction.vo.ts';
import type { RoomVariant } from '../../domain/vos/room-settings.vo.ts';
import type { DilemmaCatalog, DilemmaContent } from '../ports/dilemma-catalog.port.ts';
import type { DilemmaLikes } from '../ports/dilemma-likes.port.ts';
import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import { findSentGame } from './find-sent-game.ts';
import type { GroupDilemma } from './get-game-state.use-case.ts';

export interface GetSentGameInput {
  /** Who opens the link, from their verified token. */
  readonly identity: string;
  readonly sentGameId: string;
  /** The language of the device, in which it reads the dilemmas. */
  readonly language: string;
}

/** What a device sees of a sent game: the members, and, once it claimed one, its own part of it. */
export interface GetSentGameOutput {
  readonly sentGameId: string;
  readonly version: number;
  readonly sender: { readonly memberId: string; readonly nickname: string };
  /** The name its sender gave it; none, and it is «Partida de Ana». */
  readonly name: string | null;
  readonly settings: {
    readonly ambience: AmbienceOrCustom;
    readonly variant: RoomVariant;
    readonly adultsOnly: boolean;
    readonly compromisingDilemmas: boolean;
    readonly deadlineHours: DeadlineHours;
    /** How many each member predicts: everyone, or 3 per dilemma, spread across the game. */
    readonly predictions: SentGamePredictions;
  };
  readonly deadlineAt: Date;
  /** Whether it is closed now: once everyone finished, or once its deadline ended. */
  readonly closed: boolean;
  /** When its result is deleted, a day after it closed; null while open. */
  readonly deletedAt: Date | null;
  /** Whether the device may delete it: the one of the sender, while nobody else has answered. */
  readonly canDelete: boolean;
  readonly dilemmaCount: number;
  /** In their order, the sender first; never who is behind each one. */
  readonly members: readonly {
    readonly memberId: string;
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly hair: string; readonly color: string };
    readonly claimed: boolean;
    /** Whether the group no longer waits for them: they finished, or sit out. */
    readonly finished: boolean;
    /** Whether they sit out, on their own or because the sender stopped waiting for them. */
    readonly sittingOut: boolean;
    /**
     * Whether they sit out because the sender stopped waiting for them, only for the device of the
     * sender, who may wait for them again; null for anyone else.
     */
    readonly stoppedWaiting: boolean | null;
    /**
     * The dilemmas they have neither answered nor skipped, only for the device of the sender, who
     * manages it; null for anyone else, who sees who is missing and no more.
     */
    readonly dilemmasLeft: number | null;
  }[];
  /**
   * The free member whose nickname is kept for the device, which claims it without asking who it is;
   * null for none.
   */
  readonly keptForYou: string | null;
  /** The member the device claimed; null until it claims one, and then it sees nothing else. */
  readonly you: {
    readonly memberId: string;
    /** The first dilemma not answered yet, from 0; null once they finished. */
    readonly nextPosition: number | null;
    /** Whether they sit out: the group no longer waits for them (glossary, «No jugar»). */
    readonly sittingOut: boolean;
    /** Whether the device may still let go of the nickname (glossary, «Soltar el apodo»). */
    readonly canLetGoOfNickname: boolean;
    /** Whether they sit out because the sender stopped waiting for them. */
    readonly stoppedWaiting: boolean;
    /**
     * Their content, in the order of the game, with the options in the order of this member, who
     * takes the gap and whom they predict.
     */
    readonly dilemmas: readonly (Omit<DilemmaContent, 'language'> & {
      readonly personInTheGap: string | null;
      readonly playersToPredict: readonly string[];
    })[];
    /** Their own answers, never anybody else's. */
    readonly answers: readonly {
      readonly dilemmaId: string;
      readonly vote: string | null;
      readonly votePredictions: readonly VotePrediction[];
      readonly distributionPrediction: readonly PredictedShare[] | null;
      readonly ready: boolean;
    }[];
    readonly reports: readonly { readonly dilemmaId: string; readonly offensive: boolean }[];
  } | null;
  /** Once closed, and only for who claimed a member: the reveal of each dilemma and the results. */
  readonly result: {
    readonly reveals: readonly (DilemmaRevealed & {
      readonly yourDistributionPrediction: readonly PredictedShare[] | null;
      readonly yourPoints: number | null;
      readonly youLiked: boolean;
    })[];
    readonly ranking: readonly RankedPlayer[];
    readonly titles: readonly GameTitle[];
    readonly knownBestBy: KnownBest | null;
    readonly mostDivisiveDilemma: GroupDilemma | null;
    readonly mostUnanimousDilemma: GroupDilemma | null;
    readonly didNotVote: readonly {
      readonly dilemmaId: string;
      readonly reason: DidNotVoteReason;
    }[];
  } | null;
}

/**
 * What the device sees of a sent game: who sent it, its settings and members and, once it claimed a
 * member, its dilemmas and own answers and, once closed, the result. Nobody under 18 sees anything
 * of a game for adults.
 */
export class GetSentGameUseCase {
  readonly #repository: SentGameRepository;
  readonly #dilemmaCatalog: DilemmaCatalog;
  readonly #likes: DilemmaLikes;
  readonly #sealProvider: SealProvider;
  readonly #clock: Clock;

  constructor(ports: {
    readonly repository: SentGameRepository;
    readonly dilemmaCatalog: DilemmaCatalog;
    readonly likes: DilemmaLikes;
    readonly sealProvider: SealProvider;
    readonly clock: Clock;
  }) {
    this.#repository = ports.repository;
    this.#dilemmaCatalog = ports.dilemmaCatalog;
    this.#likes = ports.likes;
    this.#sealProvider = ports.sealProvider;
    this.#clock = ports.clock;
  }

  async execute({ identity, sentGameId, language }: GetSentGameInput): Promise<GetSentGameOutput> {
    const game = await findSentGame(this.#repository, sentGameId);
    const { play } = game.settings;
    if (play.adultsOnly && (await this.#sealProvider.sealFor(identity)).underEighteen) {
      throw new AdultsOnlySentGameError(sentGameId);
    }
    const now = this.#clock.now();
    const closed = game.isClosedAt(now);
    const closedAt = game.closing?.at ?? (closed ? game.deadlineAt : null);
    const missing = new Set(game.missingMemberIds);
    const sender = game.members.find(({ id }) => id === game.senderId) as SentGameMember;
    const member = game.memberOf(identity);

    return {
      sentGameId: game.id,
      version: game.version,
      sender: { memberId: sender.id, nickname: sender.nickname },
      name: game.settings.name,
      settings: {
        ambience: game.settings.ambience,
        variant: play.variant,
        adultsOnly: play.adultsOnly,
        compromisingDilemmas: play.compromisingDilemmas,
        deadlineHours: game.settings.deadlineHours,
        predictions: game.settings.predictions,
      },
      deadlineAt: game.deadlineAt,
      closed,
      deletedAt: closedAt && new Date(closedAt.getTime() + KEPT_AFTER_CLOSING_MS),
      canDelete: member !== null && game.canBeDeletedBy(member.id, now),
      dilemmaCount: game.dilemmas.length,
      members: game.members.map(({ id, nickname, avatar, identity: claimedBy }) => ({
        memberId: id,
        nickname,
        avatar: { ...avatar },
        claimed: claimedBy !== null,
        finished: !missing.has(id),
        sittingOut: game.isSittingOut(id),
        stoppedWaiting: member?.id === game.senderId ? game.hasStoppedWaitingFor(id) : null,
        dilemmasLeft: member?.id === game.senderId ? game.dilemmasLeftOf(id) : null,
      })),
      keptForYou: game.memberKeptFor(identity)?.id ?? null,
      you: member && (await this.#yourPart(game, member.id, language)),
      result: member && closed ? await this.#resultFor(game, member.id, identity, now) : null,
    };
  }

  async #yourPart(
    game: SentGame,
    memberId: string,
    language: string,
  ): Promise<NonNullable<GetSentGameOutput['you']>> {
    // The versions the game plays, even if a dilemma got a new one since it was sent.
    const contents = await this.#dilemmaCatalog.findContents(
      game.dilemmas.map(({ dilemmaId, version }) => ({ dilemmaId, version })),
      language,
    );
    return {
      memberId,
      nextPosition: game.nextPositionOf(memberId),
      sittingOut: game.isSittingOut(memberId),
      canLetGoOfNickname: game.canLetGoOfNickname(memberId),
      stoppedWaiting: game.hasStoppedWaitingFor(memberId),
      dilemmas: contents.map((content) => ({
        dilemmaId: content.dilemmaId,
        text: content.text,
        options: game
          .optionOrderOf(memberId, content.dilemmaId)
          .map((optionId) => content.options.find((option) => option.optionId === optionId)!),
        category: content.category,
        personInTheGap: game.personInTheGap(content.dilemmaId),
        playersToPredict: game.playersToPredictBy(memberId, content.dilemmaId),
      })),
      answers: game
        .answersOf(memberId)
        .map(({ dilemmaId, vote, votePredictions, distributionPrediction, ready }) => ({
          dilemmaId,
          vote,
          votePredictions,
          distributionPrediction,
          ready,
        })),
      reports: game.reportsOf(memberId),
    };
  }

  async #resultFor(
    game: SentGame,
    memberId: string,
    identity: string,
    at: Date,
  ): Promise<NonNullable<GetSentGameOutput['result']>> {
    const answers = game.answersOf(memberId);
    const points = game.pointsOf(memberId, at);
    const results = game.results(at);
    const reveals = await Promise.all(
      game.dilemmas.map(async ({ version }, position) => {
        const reveal = game.revealOf(position, at);
        const answer = answers.find(({ dilemmaId }) => dilemmaId === reveal.dilemmaId);
        return {
          ...reveal,
          yourDistributionPrediction: reveal.tooFewVotes
            ? null
            : (answer?.distributionPrediction ?? null),
          yourPoints:
            points.find(({ dilemmaId }) => dilemmaId === reveal.dilemmaId)?.points ?? null,
          youLiked: await this.#likes.hasLiked(identity, reveal.dilemmaId, version),
        };
      }),
    );
    const groupDilemma = (dilemmaId: string | null): GroupDilemma | null => {
      const reveal = reveals.find((candidate) => candidate.dilemmaId === dilemmaId);
      return dilemmaId !== null && reveal?.distribution
        ? { dilemmaId, distribution: reveal.distribution }
        : null;
    };
    return {
      reveals,
      ranking: results.ranking,
      titles: results.titles,
      knownBestBy: results.knownBestBy.get(memberId) ?? null,
      mostDivisiveDilemma: groupDilemma(game.mostDivisiveDilemma(at)),
      mostUnanimousDilemma: groupDilemma(game.mostUnanimousDilemma(at)),
      didNotVote: game.didNotVoteOf(memberId, at),
    };
  }
}
