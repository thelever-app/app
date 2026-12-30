import type { PlayedGame } from '../played-game.ts';

/**
 * Where the games of a room go just before their game data are deleted, in the same command: if it
 * cannot take them, the room stays for the next try. In the order they were played.
 */
export interface PlayedRooms {
  record(games: readonly (PlayedGame & { readonly startedAt: Date })[]): Promise<void>;
}

/** Where a sent game goes just before it is deleted, in the same command. */
export interface PlayedSentGames {
  record(game: PlayedGame & { readonly sentAt: Date }): Promise<void>;
}

/** Where a day of a league goes just before its answers are forgotten, in the same command. */
export interface PlayedLeagueDays {
  /** The day is that of the league, such as "2026-12-30". */
  record(game: PlayedGame & { readonly day: string }): Promise<void>;
}
