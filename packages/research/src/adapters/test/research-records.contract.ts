import {
  type DilemmaPlayed,
  type GamePlayed,
  type PredictionMade,
  type ReactionMade,
  SCHEMA_VERSION,
  type VoteCast,
} from '@thelever-app/events';
import { describe, expect, it } from 'vitest';
import type { ResearchRecords } from '../../application/ports/research-records.port.ts';

const ANA = '00000000-0000-4000-8000-00000000000a';
const LUIS = '00000000-0000-4000-8000-00000000000b';
const GAME = '00000000-0000-4000-8000-000000000001';

const envelope = {
  schemaVersion: SCHEMA_VERSION,
  date: '2026-12-30',
  partOfDay: 'evening',
} as const;
const inTheDilemma = {
  game: GAME,
  dilemma: { id: 'TestDilemma', version: 1 },
  position: 0,
} as const;
const consent = { whenPlaying: 1, onEntering: 1 };

const GAME_PLAYED: GamePlayed = {
  kind: 'game-played',
  ...envelope,
  game: GAME,
  playedIn: 'room',
  session: null,
  orderInSession: 1,
  variant: 'nominal',
  ambience: 'classic',
  language: 'es',
  secondsPerDilemma: 120,
  players: 3,
  playersOutside: 1,
};
const DILEMMA_PLAYED: DilemmaPlayed = {
  kind: 'dilemma-played',
  ...envelope,
  ...inTheDilemma,
  origin: 'random',
  private: false,
  gap: { researchId: LUIS },
  revealedBy: 'everyone',
  revealMs: 9000,
  votes: 2,
};

function voteOf(researchId: string): VoteCast {
  return {
    kind: 'vote-cast',
    ...envelope,
    ...inTheDilemma,
    researchId,
    consent,
    vote: { given: true, option: 0 },
    optionOrder: [0, 1],
    responseMs: 4000,
    language: 'es',
  };
}

function predictionBy(researchId: string, about: string): PredictionMade {
  return {
    kind: 'prediction-made',
    ...envelope,
    ...inTheDilemma,
    researchId,
    consent,
    prediction: { of: 'vote', about, option: 1 },
  };
}

function reactionBy(researchId: string, of: string): ReactionMade {
  return {
    kind: 'reaction-made',
    ...envelope,
    ...inTheDilemma,
    researchId,
    consent,
    emoji: '😂',
    to: { kind: 'vote', of },
  };
}

/** What every ResearchRecords must do. */
export function describeResearchRecords(
  name: string,
  arrange: () => Promise<{
    readonly records: ResearchRecords;
    /** Every event kept, in the order it entered. */
    readonly eventsKept: () => Promise<readonly unknown[]>;
  }>,
): void {
  describe(name, () => {
    const enteredOn = '2026-12-31';
    const add = (
      records: ResearchRecords,
      events: readonly (GamePlayed | DilemmaPlayed | VoteCast | PredictionMade | ReactionMade)[],
    ) => records.add(events.map((event) => ({ event, enteredOn })));

    it('should keep each event as it entered', async () => {
      // Arrange
      const { records, eventsKept } = await arrange();
      const events = [GAME_PLAYED, DILEMMA_PLAYED, voteOf(ANA), predictionBy(ANA, LUIS)];

      // Act
      await add(records, events);

      // Assert
      expect(await eventsKept()).toEqual(events);
    });

    it('should refuse an event with anything outside the contract, and keep none of them', async () => {
      // Arrange
      const { records, eventsKept } = await arrange();
      const named = { ...voteOf(ANA), nickname: 'Ana' };

      // Act & Assert
      await expect(add(records, [voteOf(LUIS), named])).rejects.toThrow();
      expect(await eventsKept()).toEqual([]);
    });

    it('should do nothing without events', async () => {
      // Arrange
      const { records, eventsKept } = await arrange();

      // Act
      await records.add([]);

      // Assert
      expect(await eventsKept()).toEqual([]);
    });

    it('should find what a player did, under any of their research ids', async () => {
      // Arrange
      const { records } = await arrange();
      const reaction = reactionBy(LUIS, ANA);
      await add(records, [GAME_PLAYED, voteOf(ANA), voteOf(LUIS), reaction]);

      // Act
      const found = await records.ofPlayer([LUIS]);

      // Assert
      expect(found).toEqual([
        { event: voteOf(LUIS), enteredOn },
        { event: reaction, enteredOn },
      ]);
    });

    it('should take a player out with what others did about them and their name in the gap', async () => {
      // Arrange
      const { records, eventsKept } = await arrange();
      await add(records, [
        GAME_PLAYED,
        DILEMMA_PLAYED,
        voteOf(ANA),
        predictionBy(ANA, LUIS),
        reactionBy(ANA, LUIS),
        voteOf(LUIS),
        predictionBy(LUIS, ANA),
      ]);

      // Act
      await records.deletePlayer(LUIS);

      // Assert
      expect(await eventsKept()).toEqual([
        GAME_PLAYED,
        { ...DILEMMA_PLAYED, gap: { researchId: null } },
        voteOf(ANA),
      ]);
    });

    it('should take out with the last player the game nobody is left in', async () => {
      // Arrange
      const { records, eventsKept } = await arrange();
      await add(records, [GAME_PLAYED, DILEMMA_PLAYED, voteOf(ANA)]);

      // Act
      await records.deletePlayer(ANA);

      // Assert
      expect(await eventsKept()).toEqual([]);
    });

    it('should delete what entered before a day, and not that day', async () => {
      // Arrange
      const { records, eventsKept } = await arrange();
      await records.add([{ event: voteOf(ANA), enteredOn: '2026-12-29' }]);
      await records.add([{ event: voteOf(LUIS), enteredOn: '2026-12-30' }]);

      // Act
      const deleted = await records.deleteEnteredBefore('2026-12-30');

      // Assert
      expect(deleted).toBe(1);
      expect(await eventsKept()).toEqual([voteOf(LUIS)]);
    });
  });
}
