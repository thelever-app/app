/** Whom each member predicts in each dilemma of a sent game that predicts a few per dilemma. */
export interface PredictionsSpread {
  /** The members whose vote the member predicts in the dilemma, in the order of the game. */
  of(memberId: string, dilemmaId: string): readonly string[];
}

/**
 * Spreads the predictions of a sent game (glossary, «Predicciones que hace cada jugador»): in each
 * dilemma, in their order, each member predicts the `perDilemma` others they have predicted least
 * in the game and, on a tie, those who have been predicted least; on a tie again, in the order of
 * the members. Nobody predicts the person in the gap of a dilemma, who predicts as many as the rest.
 * The same members and dilemmas always spread the same way.
 */
export function spreadPredictions({
  memberIds,
  dilemmas,
  perDilemma,
}: {
  /** In the order of the game, which breaks the last ties. */
  readonly memberIds: readonly string[];
  readonly dilemmas: readonly {
    readonly dilemmaId: string;
    readonly personInTheGap: string | null;
  }[];
  readonly perDilemma: number;
}): PredictionsSpread {
  const predictedBy = new Map(memberIds.map((memberId) => [memberId, new Map<string, number>()]));
  const received = new Map(memberIds.map((memberId) => [memberId, 0]));
  const spread = new Map<string, readonly string[]>();
  for (const { dilemmaId, personInTheGap } of dilemmas) {
    for (const memberId of memberIds) {
      const mine = predictedBy.get(memberId) as Map<string, number>;
      const chosen = memberIds
        .filter((other) => other !== memberId && other !== personInTheGap)
        .map((other, order) => ({
          other,
          order,
          byMe: mine.get(other) ?? 0,
          byAll: received.get(other) as number,
        }))
        .sort((a, b) => a.byMe - b.byMe || a.byAll - b.byAll || a.order - b.order)
        .slice(0, perDilemma)
        .sort((a, b) => a.order - b.order)
        .map(({ other }) => other);
      for (const other of chosen) {
        mine.set(other, (mine.get(other) ?? 0) + 1);
        received.set(other, (received.get(other) as number) + 1);
      }
      spread.set(keyOf(memberId, dilemmaId), chosen);
    }
  }
  return {
    of: (memberId, dilemmaId) => [...(spread.get(keyOf(memberId, dilemmaId)) ?? [])],
  };
}

function keyOf(memberId: string, dilemmaId: string): string {
  return `${memberId}\u0000${dilemmaId}`;
}
