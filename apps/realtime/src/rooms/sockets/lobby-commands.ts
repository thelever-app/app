import type {
  AnswerRequestToComeBackUseCase,
  ChangeProfileUseCase,
  ChangeRoomSettingsUseCase,
  ChangeRoundsUseCase,
  ChooseRoundDilemmaUseCase,
  ClearRoundDilemmaUseCase,
  ExpelPlayerUseCase,
  RoomSettingsChanges,
  RoundChange,
  StartGameUseCase,
} from '@thelever-app/game';
import type { ChangeRoundsDto, ChangeSettingsDto } from '@thelever-app/protocol';
import type { KeyedLock } from '../../concurrency/keyed-lock.ts';
import type { RunCommand } from '../run-command.ts';
import { RoomCommandHandler } from './room-command.handler.ts';
import type { SocketMessageHandler } from './socket-message-handler.ts';

/** The use cases behind the commands of the lobby. */
export interface LobbyUseCases {
  readonly changeProfile: ChangeProfileUseCase;
  /** In the lobby and during the game: whoever was expelled may ask to come back at any moment. */
  readonly answerRequestToComeBack: AnswerRequestToComeBackUseCase;
  readonly changeSettings: ChangeRoomSettingsUseCase;
  readonly changeRounds: ChangeRoundsUseCase;
  readonly chooseRoundDilemma: ChooseRoundDilemmaUseCase;
  readonly clearRoundDilemma: ClearRoundDilemmaUseCase;
  readonly expelPlayer: ExpelPlayerUseCase;
  readonly startGame: StartGameUseCase;
}

/** One handler per command of the lobby: each turns its message into the input of its use case. */
export function lobbyCommandHandlers(
  useCases: LobbyUseCases,
  roomLock: KeyedLock,
  runCommand: RunCommand,
): SocketMessageHandler[] {
  return [
    new RoomCommandHandler(
      'change-profile',
      ({ nickname, face, hair, color }, { roomId, playerId }) =>
        useCases.changeProfile.execute({ roomId, playerId, nickname, face, hair, color }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'answer-request-to-come-back',
      ({ playerId: expelledPlayerId, letIn }, { roomId, playerId }) =>
        useCases.answerRequestToComeBack.execute({
          roomId,
          hostId: playerId,
          playerId: expelledPlayerId,
          letIn,
        }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'change-settings',
      ({ changes }, { roomId, playerId }) =>
        useCases.changeSettings.execute({ roomId, playerId, changes: onlyGiven(changes) }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'change-rounds',
      ({ rounds }, { roomId, playerId }) =>
        useCases.changeRounds.execute({ roomId, playerId, rounds: roundChanges(rounds) }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'choose-round-dilemma',
      ({ roundId, dilemmaId }, { roomId, playerId }) =>
        useCases.chooseRoundDilemma.execute({ roomId, playerId, roundId, dilemmaId }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'clear-round-dilemma',
      ({ roundId }, { roomId, playerId }) =>
        useCases.clearRoundDilemma.execute({ roomId, playerId, roundId }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'expel-player',
      ({ playerId: expelledPlayerId }, { roomId, playerId }) =>
        useCases.expelPlayer.execute({ roomId, playerId, expelledPlayerId }),
      roomLock,
      runCommand,
    ),
    new RoomCommandHandler(
      'start-game',
      async (_message, { roomId, playerId }) => {
        await useCases.startGame.execute({ roomId, playerId });
      },
      roomLock,
      runCommand,
    ),
  ];
}

/** The parts of the settings a message changes: those it carries, none left undefined. */
function onlyGiven(changes: ChangeSettingsDto['changes']): RoomSettingsChanges {
  return Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  ) as RoomSettingsChanges;
}

/** The rounds a message sets, a new one without an id. */
function roundChanges(rounds: ChangeRoundsDto['rounds']): RoundChange[] {
  return rounds.map(({ id, ...round }): RoundChange =>
    id === undefined ? round : { id, ...round },
  );
}
