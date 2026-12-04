/**
 * The game data of an identity: its rooms that are still kept, with their games, its sent games
 * and leagues, its answers, reactions and votes of the day, and what others predicted or reacted
 * about it. Withdrawing the game consent deletes them.
 */
export interface GameData {
  erase(identity: string): Promise<void>;
}
