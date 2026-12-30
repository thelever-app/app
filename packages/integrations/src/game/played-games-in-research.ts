import type {
  AnswerOfPlayedGame,
  DilemmaOfPlayedGame,
  PlayedGame,
  PlayedLeagueDays,
  PlayedRooms,
  PlayedSentGames,
  Seal,
} from '@thelever-app/game';
import {
  type ContributeGames,
  dayAndPartOf,
  type GroupAnswer,
  type GroupDilemma,
  type GroupGame,
} from '@thelever-app/research/published';

/**
 * What a group played goes to the consent gate of Research, which decides what enters the dataset.
 * The options go by their position in the dilemma, and the moment as the day and the part of it.
 */
export class PlayedRoomsInResearch implements PlayedRooms {
  readonly #contributeGames: ContributeGames;

  constructor(contributeGames: ContributeGames) {
    this.#contributeGames = contributeGames;
  }

  async record(games: Parameters<PlayedRooms['record']>[0]): Promise<void> {
    await this.#contributeGames.execute({
      sameRoom: true,
      games: games.map((game) => groupGameOf(game, 'room', dayAndPartOf(game.startedAt))),
    });
  }
}

export class PlayedSentGamesInResearch implements PlayedSentGames {
  readonly #contributeGames: ContributeGames;

  constructor(contributeGames: ContributeGames) {
    this.#contributeGames = contributeGames;
  }

  /** Each member answers on their own: the moment is when it was sent. */
  async record(game: Parameters<PlayedSentGames['record']>[0]): Promise<void> {
    await this.#contributeGames.execute({
      sameRoom: false,
      games: [groupGameOf(game, 'sent-game', dayAndPartOf(game.sentAt))],
    });
  }
}

export class PlayedLeagueDaysInResearch implements PlayedLeagueDays {
  readonly #contributeGames: ContributeGames;

  constructor(contributeGames: ContributeGames) {
    this.#contributeGames = contributeGames;
  }

  async record(game: Parameters<PlayedLeagueDays['record']>[0]): Promise<void> {
    await this.#contributeGames.execute({
      sameRoom: false,
      games: [groupGameOf(game, 'league', { date: game.day, partOfDay: null })],
    });
  }
}

function groupGameOf(
  game: PlayedGame,
  playedIn: GroupGame['playedIn'],
  playedOn: GroupGame['playedOn'],
): GroupGame {
  return {
    playedIn,
    playedOn,
    variant: game.variant,
    ambience: game.ambience,
    language: game.dilemmaLanguage,
    secondsPerDilemma: game.timePerDilemmaSeconds,
    players: game.players,
    dilemmas: game.dilemmas.map(groupDilemmaOf),
  };
}

function groupDilemmaOf(dilemma: DilemmaOfPlayedGame): GroupDilemma {
  const optionOf = (optionId: string) => dilemma.optionIds.indexOf(optionId);
  return {
    id: dilemma.dilemmaId,
    version: dilemma.version,
    position: dilemma.position,
    origin: dilemma.origin,
    private: dilemma.private,
    personInTheGap: dilemma.personInTheGap,
    revealedBy: dilemma.revealedBy,
    revealMs: dilemma.timeSpentMs,
    answers: dilemma.answers.map((answer) => groupAnswerOf(answer, optionOf)),
    reactions: dilemma.reactions.map(({ playerId, aboutId, emoji, seal }) => ({
      playerId,
      about: aboutId,
      emoji,
      consentWhenPlaying: consentIn(seal),
    })),
    likes: dilemma.likes.map(({ playerId, seal }) => ({
      playerId,
      consentWhenPlaying: consentIn(seal),
    })),
  };
}

function groupAnswerOf(
  answer: AnswerOfPlayedGame,
  optionOf: (optionId: string) => number,
): GroupAnswer {
  const { vote, didNotVote } = answer;
  return {
    playerId: answer.playerId,
    vote:
      vote !== null
        ? { given: true, option: optionOf(vote) }
        : didNotVote && { given: false, reason: didNotVote },
    optionOrder: answer.optionOrder && answer.optionOrder.map(optionOf),
    responseMs: answer.responseTimeMs,
    language: answer.language,
    votePredictions: answer.votePredictions.map(({ playerId, vote: predicted }) => ({
      about: playerId,
      option: optionOf(predicted),
    })),
    distributionPrediction:
      answer.distributionPrediction &&
      answer.distributionPrediction.map(({ optionId, share }) => ({
        option: optionOf(optionId),
        percentage: share,
      })),
    consentWhenPlaying: consentIn(answer.seal),
  };
}

/** The version of the research consent in the seal, which Game keeps as text without reading it. */
function consentIn(seal: Seal | null): number | null {
  const version = seal?.researchConsentVersion ?? null;
  return version === null ? null : Number(version);
}
