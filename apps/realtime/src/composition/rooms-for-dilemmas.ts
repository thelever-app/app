import type { Clock } from '@thelever-app/dilemmas';
import {
  AnyDilemmaInPlayUseCase,
  EmptyRoundsWithUseCase,
  type GameRepository,
  type PlayerNotifier,
  type RoomRepository,
} from '@thelever-app/game';
import { GamePrivateDilemmaRounds } from '@thelever-app/integrations/dilemmas';

/**
 * The rounds and the games of the open rooms as Dilemmas sees them: a dilemma deleted, hidden or
 * withdrawn leaves the rounds that had it empty, and one a game plays cannot be deleted.
 */
export function roomsForDilemmas({
  roomRepository,
  gameRepository,
  notifier,
  clock,
}: {
  readonly roomRepository: RoomRepository;
  readonly gameRepository: GameRepository;
  readonly notifier: PlayerNotifier;
  readonly clock: Clock;
}): GamePrivateDilemmaRounds {
  return new GamePrivateDilemmaRounds(
    new EmptyRoundsWithUseCase(roomRepository, notifier),
    new AnyDilemmaInPlayUseCase(roomRepository, gameRepository, clock),
  );
}
