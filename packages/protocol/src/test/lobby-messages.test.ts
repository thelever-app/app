import { describe, expect, it } from 'vitest';
import {
  ChangeProfileDto,
  ChangeRoundsDto,
  ChangeSettingsDto,
  ChooseRoundDilemmaDto,
  ClearRoundDilemmaDto,
  ClientMessageDto,
  ExpelPlayerDto,
  StartGameDto,
} from '../client-messages.ts';
import { ExpelledDto, RoomStateDto, ServerMessageDto } from '../server-messages.ts';

const settings = {
  variant: 'nominal',
  adultsOnly: false,
  compromisingDilemmas: false,
  timePerDilemmaSeconds: 120,
  newDilemmas: true,
};

const rounds = [
  {
    roundId: 1,
    origin: 'specific',
    putBy: 'another',
    dilemma: null,
    hasGap: false,
  },
  {
    roundId: 2,
    origin: 'random',
    categories: ['life-and-death', 'honesty'],
    content: { age: 'adults-only', compromising: 'any' },
    withoutNewDilemmas: false,
  },
  {
    roundId: 5,
    origin: 'random',
    categories: null,
    content: { age: 'any', compromising: 'any' },
    withoutNewDilemmas: true,
  },
  {
    roundId: 3,
    origin: 'new',
    putBy: 'you',
    dilemma: { dilemmaId: 'dilemma-2', text: 'Text of the second dilemma', hasGap: true },
    hasGap: true,
  },
  { roundId: 4, origin: 'specific', putBy: null, dilemma: null, hasGap: false },
];

const roomState = {
  type: 'room-state',
  roomId: 'room-1',
  roomVersion: 3,
  code: 'K7M2Q',
  playerId: 'player-2',
  hostId: 'player-1',
  settings,
  ambience: 'custom',
  hasPlayerUnderEighteen: false,
  ambiences: null,
  rounds,
  minimumPlayers: 2,
  minimumPlayersForTheGap: 3,
  players: [
    {
      playerId: 'player-1',
      nickname: 'Ana',
      avatar: { face: 'face-01', hair: 'hair-01', color: 'mustard' },
      connected: true,
    },
    {
      playerId: 'player-2',
      nickname: 'Luis',
      avatar: { face: 'face-02', hair: 'hair-02', color: 'turquoise' },
      connected: true,
    },
  ],
  currentGameId: null,
  requestsToComeBack: [],
};

describe('RoomStateDto', () => {
  it('should give the host who asks to come back after being expelled', () => {
    // Arrange
    const forTheHost = {
      ...roomState,
      requestsToComeBack: [
        {
          playerId: 'player-3',
          nickname: 'Sara',
          avatar: { face: 'face-05', hair: 'hair-05', color: 'coral' },
        },
      ],
    };

    // Act & Assert
    expect(RoomStateDto.parse(forTheHost)).toEqual(forTheHost);
  });

  it('should accept the host answering a request to come back', () => {
    // Arrange
    const answer = { type: 'answer-request-to-come-back', playerId: 'player-3', letIn: true };

    // Act & Assert
    expect(ClientMessageDto.parse(answer)).toEqual(answer);
  });

  it('should accept a well-formed message from the network', () => {
    // Arrange
    const raw = JSON.parse(JSON.stringify(roomState)) as unknown;

    // Act
    const result = RoomStateDto.safeParse(raw);

    // Assert
    expect(result.success).toBe(true);
    expect(result.data).toEqual(roomState);
  });

  it('should give the host what each ambience sets in the room', () => {
    // Arrange
    const random = (age: string, compromising: string) => ({
      origin: 'random',
      categories: null,
      content: { age, compromising },
    });
    const ambience = (variant: string, adultsOnly: boolean, compromisingDilemmas: boolean) => ({
      variant,
      adultsOnly,
      compromisingDilemmas,
      rounds: [random('any', 'any'), random('adults-only', 'yes')],
    });
    const forTheHost = {
      ...roomState,
      ambiences: {
        classic: ambience('nominal', false, false),
        'classic-no-filter': ambience('anonymous', false, true),
        spicy: ambience('nominal', true, false),
        'spicy-no-filter': ambience('anonymous', true, true),
      },
    };

    // Act
    const result = RoomStateDto.safeParse(forTheHost);

    // Assert
    expect(result.data).toEqual(forTheHost);
  });

  it('should reject a content of a round outside its two closed lists', () => {
    // Arrange
    const withContent = (content: unknown) => ({
      ...roomState,
      rounds: [{ ...rounds[1], content }],
    });

    // Act & Assert
    expect(RoomStateDto.safeParse(withContent(['adults-only'])).success).toBe(false);
    expect(
      RoomStateDto.safeParse(withContent({ age: 'from-12', compromising: 'any' })).success,
    ).toBe(false);
    expect(RoomStateDto.safeParse(withContent({ age: 'any', compromising: true })).success).toBe(
      false,
    );
  });

  it('should reject who put the dilemma of a round, as an extra key', () => {
    // Arrange
    const withAuthor = {
      ...roomState,
      rounds: [{ ...rounds[3], playerId: 'player-2' }],
    };

    // Act & Assert
    expect(RoomStateDto.safeParse(withAuthor).success).toBe(false);
  });

  it('should reject the identity of a player, as an extra key', () => {
    // Arrange
    const [ana, luis] = roomState.players;
    const withIdentity = { ...roomState, players: [{ ...ana, identity: 'uid' }, luis] };

    // Act & Assert
    expect(RoomStateDto.safeParse(withIdentity).success).toBe(false);
  });

  it('should reject an avatar, a configuration or a round outside the closed lists', () => {
    // Arrange
    const [ana, luis] = roomState.players;
    const badFace = {
      ...roomState,
      players: [{ ...ana, avatar: { face: 'face-47', hair: 'hair-01', color: 'mustard' } }, luis],
    };
    const badHair = {
      ...roomState,
      players: [{ ...ana, avatar: { face: 'face-01', hair: 'hair-61', color: 'mustard' } }, luis],
    };
    const noHair = {
      ...roomState,
      players: [{ ...ana, avatar: { face: 'face-01', color: 'mustard' } }, luis],
    };
    const badTime = { ...roomState, settings: { ...settings, timePerDilemmaSeconds: 60 } };
    const blankCategory = {
      ...roomState,
      rounds: [{ roundId: 1, origin: 'random', categories: [''] }],
    };
    const noCategory = { ...roomState, rounds: [{ roundId: 1, origin: 'random', categories: [] }] };
    const noRounds = { ...roomState, rounds: [] };
    const tooManyRounds = {
      ...roomState,
      rounds: Array.from({ length: 13 }, (_, index) => ({
        roundId: index + 1,
        origin: 'random',
        categories: null,
      })),
    };

    // Act & Assert
    for (const message of [
      badFace,
      badHair,
      noHair,
      badTime,
      blankCategory,
      noCategory,
      noRounds,
      tooManyRounds,
    ]) {
      expect(RoomStateDto.safeParse(message).success).toBe(false);
    }
  });

  it('should reject a code that is not 5 characters long', () => {
    // Act & Assert
    expect(RoomStateDto.safeParse({ ...roomState, code: 'K7M2' }).success).toBe(false);
  });
});

describe('ExpelledDto', () => {
  it('should be told apart from the other server messages', () => {
    // Act
    const message = ServerMessageDto.parse({ type: 'expelled' });

    // Assert
    expect(message).toEqual(ExpelledDto.parse({ type: 'expelled' }));
  });
});

describe('the commands of the lobby', () => {
  it('should reject a change of the language of the dilemmas, which nobody sets', () => {
    // Act & Assert
    expect(
      ClientMessageDto.safeParse({ type: 'change-settings', changes: { dilemmaLanguage: 'en' } })
        .success,
    ).toBe(false);
  });

  it('should accept each well-formed command and tell them apart by their type', () => {
    // Arrange
    const commands = [
      {
        type: 'change-profile',
        nickname: 'Lucho',
        face: 'face-03',
        hair: 'hair-03',
        color: 'coral',
      },
      { type: 'change-settings', changes: { variant: 'anonymous' } },
      { type: 'change-settings', changes: { ambience: 'spicy-no-filter' } },
      {
        type: 'change-rounds',
        rounds: [
          { id: 1, origin: 'specific' },
          {
            origin: 'random',
            categories: ['honesty'],
            content: { age: 'any', compromising: 'yes' },
          },
          { id: 3, origin: 'new' },
        ],
      },
      { type: 'choose-round-dilemma', roundId: 3, dilemmaId: 'dilemma-1' },
      { type: 'clear-round-dilemma', roundId: 3 },
      { type: 'expel-player', playerId: 'player-3' },
      { type: 'start-game' },
    ];

    // Act
    const parsed = commands.map((command) => ClientMessageDto.parse(command));

    // Assert
    expect(parsed).toEqual(commands);
  });

  it('should reject choosing an ambience apart, which the host saves as settings', () => {
    // Act & Assert
    expect(
      ClientMessageDto.safeParse({ type: 'choose-ambience', ambience: 'spicy-no-filter' }).success,
    ).toBe(false);
  });

  it('should reject an avatar outside the closed lists', () => {
    // Act & Assert
    expect(
      ChangeProfileDto.safeParse({
        type: 'change-profile',
        nickname: 'Luis',
        face: 'face-00',
        hair: 'hair-01',
        color: 'coral',
      }).success,
    ).toBe(false);
    expect(
      ChangeProfileDto.safeParse({
        type: 'change-profile',
        nickname: 'Luis',
        face: 'face-01',
        hair: 'hair-00',
        color: 'coral',
      }).success,
    ).toBe(false);
    expect(
      ChangeProfileDto.safeParse({
        type: 'change-profile',
        nickname: 'Luis',
        face: 'face-01',
        hair: 'hair-01',
        color: 'teal',
      }).success,
    ).toBe(false);
  });

  it('should take the nickname of a profile as when joining a room', () => {
    // Act & Assert
    const profile = { type: 'change-profile', face: 'face-01', hair: 'hair-01', color: 'coral' };
    expect(ChangeProfileDto.safeParse({ ...profile, nickname: '' }).success).toBe(false);
    expect(ChangeProfileDto.safeParse({ ...profile, nickname: 'a'.repeat(21) }).success).toBe(
      false,
    );
    expect(ChangeProfileDto.safeParse({ ...profile, nickname: 'Lu\u202eis' }).success).toBe(false);
  });

  it('should reject a change of nothing, or of something that is not part of the configuration', () => {
    // Act & Assert
    expect(ChangeSettingsDto.safeParse({ type: 'change-settings', changes: {} }).success).toBe(
      false,
    );
    expect(
      ChangeSettingsDto.safeParse({ type: 'change-settings', changes: { hostId: 'player-2' } })
        .success,
    ).toBe(false);
    expect(
      ChangeSettingsDto.safeParse({
        type: 'change-settings',
        changes: { timePerDilemmaSeconds: 30 },
      }).success,
    ).toBe(false);
  });

  it('should reject the rounds in a change of the settings, which any player changes apart', () => {
    // Act & Assert
    expect(
      ChangeSettingsDto.safeParse({
        type: 'change-settings',
        changes: { rounds: [{ id: 1, origin: 'new' }] },
      }).success,
    ).toBe(false);
  });

  it('should reject no rounds, more than 12, a round with its dilemma or of an unknown origin', () => {
    // Arrange
    const withRounds = (rounds: unknown[]) => ({ type: 'change-rounds', rounds });
    const random = {
      origin: 'random',
      categories: null,
      content: { age: 'any', compromising: 'any' },
    };

    // Act & Assert
    expect(ChangeRoundsDto.safeParse(withRounds([])).success).toBe(false);
    expect(ChangeRoundsDto.safeParse(withRounds(Array(13).fill(random))).success).toBe(false);
    expect(
      ChangeRoundsDto.safeParse(withRounds([{ origin: 'specific', dilemmaId: 'dilemma-1' }]))
        .success,
    ).toBe(false);
    expect(ChangeRoundsDto.safeParse(withRounds([{ origin: 'players' }])).success).toBe(false);
    expect(ChangeRoundsDto.safeParse(withRounds([{ id: 0, ...random }])).success).toBe(false);
  });

  it('should reject an empty dilemma, round or player', () => {
    // Act & Assert
    expect(
      ChooseRoundDilemmaDto.safeParse({ type: 'choose-round-dilemma', roundId: 1, dilemmaId: '' })
        .success,
    ).toBe(false);
    expect(
      ChooseRoundDilemmaDto.safeParse({ type: 'choose-round-dilemma', roundId: 0, dilemmaId: 'd' })
        .success,
    ).toBe(false);
    expect(ClearRoundDilemmaDto.safeParse({ type: 'clear-round-dilemma' }).success).toBe(false);
    expect(ExpelPlayerDto.safeParse({ type: 'expel-player', playerId: '' }).success).toBe(false);
  });

  it('should reject the room or the dilemmas of the game sent by the client to start it', () => {
    // Act & Assert
    expect(StartGameDto.safeParse({ type: 'start-game', roomId: 'room-1' }).success).toBe(false);
    expect(StartGameDto.safeParse({ type: 'start-game', dilemmaIds: ['dilemma-1'] }).success).toBe(
      false,
    );
  });
});
