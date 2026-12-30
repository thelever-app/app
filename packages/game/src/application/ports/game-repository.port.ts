import type { Game } from '../../domain/entities/game.ts';

export interface GameRepository {
  /**
   * Saves the game, and keeps apart what it played of each dilemma it revealed (see
   * `Game.dilemmaPlays`), which outlives the room for the statistics and the rating of the dilemma.
   */
  save(game: Game): Promise<void>;
  findById(id: string): Promise<Game | undefined>;
  /** The games the room played, its current one included, in no order that tells which was first. */
  idsOfRoom(roomId: string): Promise<readonly string[]>;
  /** The games, of any room, that play any of those dilemmas. */
  idsPlaying(dilemmaIds: readonly string[]): Promise<readonly string[]>;
  /**
   * Deletes every game the room played, with its dilemmas, its players and their answers. After
   * `RoomRepository.delete`, there may be none left to delete.
   */
  deleteOfRoom(roomId: string): Promise<void>;
}
