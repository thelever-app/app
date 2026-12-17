/** The rounds and the games of the open rooms, which Partida keeps. */
export interface PrivateDilemmaRounds {
  /** Empties every round of an open room that has any of those dilemmas. */
  emptyRoundsWith(dilemmaIds: readonly string[]): Promise<void>;
  /** Whether the game of an open room plays any of those dilemmas, which it reads while it is open. */
  anyInPlay(dilemmaIds: readonly string[]): Promise<boolean>;
}
