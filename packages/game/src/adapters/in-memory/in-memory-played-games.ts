import type { PlayedGame } from '../../application/played-game.ts';
import type {
  PlayedLeagueDays,
  PlayedRooms,
  PlayedSentGames,
} from '../../application/ports/played-games.port.ts';

/** Keeps the games that were played before their game data were deleted. */
export class InMemoryPlayedGames implements PlayedSentGames, PlayedLeagueDays {
  /** Each room with its games, in the order they were taken. */
  readonly rooms: (readonly (PlayedGame & { readonly startedAt: Date })[])[] = [];
  /** The sent games and the days of the leagues, in the order they were taken. */
  readonly alone: PlayedGame[] = [];

  /** The port of the rooms, whose games come together. */
  readonly ofRooms: PlayedRooms = {
    record: async (games) => {
      this.rooms.push(games);
    },
  };

  async record(game: PlayedGame): Promise<void> {
    this.alone.push(game);
  }
}
