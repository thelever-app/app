import { SequentialRandomness } from '../../../adapters/in-memory/sequential-randomness.ts';
import { InMemoryUsage } from '../../../adapters/in-memory/in-memory-usage.ts';
import { describe, expect, it } from 'vitest';
import { AnswerDilemmaUseCase } from '../../use-cases/answer-dilemma.use-case.ts';
import { GetGameStateUseCase } from '../../use-cases/get-game-state.use-case.ts';
import { MoveOnUseCase } from '../../use-cases/move-on.use-case.ts';
import { RevealEarlyUseCase } from '../../use-cases/reveal-early.use-case.ts';
import { GameStageChangedEvent } from '../../../domain/events/game-stage-changed.event.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { InMemorySentGameRepository } from '../../../adapters/in-memory/in-memory-sent-game-repository.ts';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemorySealProvider } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { gameInDecisionPhase } from '../support/game-in-decision-phase.ts';

/** Ana hosts Luis and Marta in an anonymous game, in its first round. */
async function arrange() {
  const notifier = new InMemoryPlayerNotifier();
  const game = await gameInDecisionPhase(notifier);
  const answerDilemma = new AnswerDilemmaUseCase({
    dilemmaCatalog: game.catalog,
    roomRepository: game.roomRepository,
    gameRepository: game.gameRepository,
    notifier,
    sealProvider: new InMemorySealProvider(),
    clock: game.clock,
  });
  const revealEarly = new RevealEarlyUseCase(
    game.roomRepository,
    game.gameRepository,
    notifier,
    game.clock,
  );
  const moveOn = new MoveOnUseCase(
    game.roomRepository,
    game.gameRepository,
    notifier,
    game.clock,
    new InMemoryUsage(),
    new SequentialRandomness(),
  );
  const getGameState = new GetGameStateUseCase(
    game.roomRepository,
    game.gameRepository,
    game.catalog,
    new InMemoryDilemmaLikes(),
    new InMemorySentGameRepository(),
  );
  const stateOf = (playerId: string) =>
    getGameState.execute({ gameId: game.gameId, playerId, language: 'es' });
  const everyone = [game.anaId, game.luisId, game.martaId];

  /** Each player votes the first option of the round and predicts all of it, with Ready; Ana reveals it. */
  async function playRound(predictions: Record<string, number> = {}) {
    const state = await stateOf(game.anaId);
    const { dilemmaId, options } = state.dilemmas[state.round.position]!;
    const [first, ...rest] = options.map(({ optionId }) => optionId);
    for (const playerId of everyone) {
      const share = predictions[playerId] ?? 100;
      await answerDilemma.execute({
        language: 'es',
        roomId: game.roomId,
        playerId,
        dilemmaId,
        vote: first!,
        distributionPrediction: [
          { optionId: first!, share },
          ...rest.map((optionId, index) => ({
            optionId,
            share: index === 0 ? 100 - share : 0,
          })),
        ],
        ready: true,
      });
    }
    await revealEarly.execute({ roomId: game.roomId, playerId: game.anaId });
  }

  /** Plays every round, the first one with those predictions, and moves on to the game results. */
  async function toTheResults(predictions: Record<string, number> = {}) {
    for (const [position] of game.dilemmaIds.entries()) {
      await playRound(position === 0 ? predictions : {});
      await moveOn.execute({ roomId: game.roomId, playerId: game.anaId, fromPosition: position });
    }
  }

  return { ...game, notifier, answerDilemma, moveOn, stateOf, playRound, toTheResults };
}

describe('The distribution prediction, in an anonymous room', () => {
  it('should show each player only their own prediction and points in the reveal', async () => {
    // Arrange
    const { anaId, luisId, stateOf, playRound } = await arrange();

    // Act
    await playRound({ [luisId]: 60 });

    // Assert
    const luis = await stateOf(luisId);
    const ana = await stateOf(anaId);
    expect(luis.reveal?.yourDistributionPrediction?.[0]?.share).toBe(60);
    expect(luis.reveal?.yourPoints).toBe(60);
    expect(ana.reveal?.yourDistributionPrediction?.[0]?.share).toBe(100);
    expect(ana.reveal?.yourPoints).toBe(100);
    expect(JSON.stringify(ana)).not.toContain('"share":60');
  });

  it('should keep the totals hidden until the game results', async () => {
    // Arrange
    const { anaId, stateOf, playRound } = await arrange();

    // Act
    await playRound();

    // Assert
    const state = await stateOf(anaId);
    expect(state.stage).toEqual({ kind: 'rounds', movedOnBy: null, step: null });
    expect(state.ranking).toBeNull();
  });

  it('should take everyone from the last round to the ranking of who reads the group best', async () => {
    // Arrange
    const { anaId, luisId, martaId, gameId, notifier, stateOf, toTheResults } = await arrange();

    // Act
    await toTheResults({ [luisId]: 60, [martaId]: 60 });

    // Assert
    const state = await stateOf(martaId);
    const rounds = state.dilemmas.length;
    expect(state.stage).toEqual({ kind: 'results', movedOnBy: anaId, step: 0 });
    expect(state.ranking).toEqual([
      { playerId: anaId, points: 100 * rounds, position: 1, mentalist: true },
      { playerId: luisId, points: 100 * rounds - 40, position: 2, mentalist: false },
      { playerId: martaId, points: 100 * rounds - 40, position: 2, mentalist: false },
    ]);
    expect(notifier.receivedBy(anaId).at(-1)).toEqual(
      new GameStageChangedEvent(gameId, 'results', anaId, state.gameVersion),
    );
  });

  it('should give the titles of an anonymous room, and the dilemma that united the group only when another divided it', async () => {
    // Arrange
    const { anaId, luisId, martaId, stateOf, toTheResults } = await arrange();

    // Act: every dilemma voted 3 to 0, so the first both divided and united the group.
    await toTheResults({ [luisId]: 60, [martaId]: 60 });

    // Assert
    const { results } = await stateOf(luisId);
    expect(results?.titles.map(({ title }) => title)).toContain('el-mentalista');
    expect(results?.titles.find(({ title }) => title === 'el-mentalista')?.winners).toEqual([
      { playerIds: [anaId], count: expect.any(Number) as number, of: null },
    ]);
    expect(results?.knownBestBy).toBeNull();
    expect(results?.mostDivisiveDilemma).not.toBeNull();
    expect(results?.mostUnanimousDilemma).toBeNull();
  });

  it('should end the game when the host moves everyone on through the results and from the ranking', async () => {
    // Arrange
    const { roomId, anaId, martaId, gameId, notifier, moveOn, stateOf, toTheResults } =
      await arrange();
    await toTheResults();
    const rounds = (await stateOf(martaId)).dilemmas.length;

    // Act: the titles won and the screens of the group come before the ranking.
    let step = 0;
    while ((await stateOf(martaId)).stage.kind === 'results') {
      await moveOn.execute({ roomId, playerId: anaId, fromPosition: rounds + step });
      step += 1;
    }
    await moveOn.execute({ roomId, playerId: anaId, fromPosition: rounds + step - 1 });

    // Assert
    const state = await stateOf(martaId);
    expect(state.stage).toEqual({ kind: 'ended', movedOnBy: anaId, step: null });
    expect(state.ranking).not.toBeNull();
    const stages = notifier
      .receivedBy(martaId)
      .filter((event) => event instanceof GameStageChangedEvent)
      .map(({ stage }) => stage);
    expect(stages).toEqual([...Array.from({ length: step }, () => 'results'), 'ended']);
    expect(
      notifier
        .receivedBy(martaId)
        .filter((event) => event instanceof GameStageChangedEvent)
        .at(-1),
    ).toEqual(new GameStageChangedEvent(gameId, 'ended', anaId, state.gameVersion));
  });
});
