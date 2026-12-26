import { describe, expect, it } from 'vitest';
import type { RoomRepository } from '../../application/ports/room-repository.port.ts';
import { Room, type RoomSnapshot } from '../../domain/entities/room.ts';
import { FixedIdGenerator } from '../../domain/test/support/fixed-id-generator.ts';
import { FixedRandomness } from '../../domain/test/support/fixed-randomness.ts';
import { configurationOf } from '../../domain/vos/ambience.vo.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { NicknameVO } from '../../domain/vos/nickname.vo.ts';

/** When everything in these tests happens, unless a test says otherwise. */
const NOW = new Date('2026-11-12T10:00:00Z');

function room(id = 'TestRoomId', hostId = 'TestAnaId', code = 'K7M2Q'): Room {
  return Room.create(
    {
      hostUnderEighteen: false,
      ambience: 'classic',
      hostNickname: 'Ana',
      hostIdentity: 'TestAnaIdentity',
      hostAvatar: new AvatarVO('face-01', 'hair-01', 'mustard'),
      dilemmaLanguage: 'es',
      code,
      createdAt: NOW,
    },
    new FixedIdGenerator(id, hostId),
  );
}

/** A new player joins with the next free avatar, having played a dilemma named after them. */
function join(saved: Room, name: string): void {
  saved.join(
    {
      underEighteen: false,
      nickname: name,
      identity: `Test${name}Identity`,
      avatar: saved.suggestAvatar(new FixedRandomness()),
      playedDilemmaIds: [`Test${name}PlayedDilemma`],
    },
    new FixedIdGenerator(`Test${name}Id`),
    NOW,
  );
}

/** The room with that dilemma put by its host in its only round, a specific one. */
function withDilemma(saved: Room, hostId: string, dilemmaId: string): Room {
  saved.changeRounds(hostId, [{ id: 1, origin: 'specific' }]);
  saved.chooseRoundDilemma(hostId, 1, {
    dilemmaId,
    type: 'standard',
    scale: 'everyday',
    minimumAge: 16,
    hasGap: false,
    compromising: false,
    private: true,
  });
  return saved;
}

/** The order of the players matters, since it decides who takes over as host; that of the connections does not. */
function comparable(snapshot: RoomSnapshot | undefined) {
  return (
    snapshot && {
      ...snapshot,
      connections: [...snapshot.connections].sort((a, b) =>
        a.connectionId.localeCompare(b.connectionId),
      ),
    }
  );
}

/**
 * What every RoomRepository must do, in memory or in PostgreSQL (ADR 0002).
 * `create` returns a repository with no rooms.
 */
export function describeRoomRepositoryContract(
  name: string,
  create: () => Promise<RoomRepository>,
): void {
  describe(`${name} (RoomRepository contract)`, () => {
    describe('findById', () => {
      it('should find a saved room as it was saved, with its players in the order they joined', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        join(saved, 'Eva');
        saved.connect('TestAnaId', 'TestAnaConnection1', NOW);
        saved.connect('TestAnaId', 'TestAnaConnection2', NOW);
        saved.connect('TestEvaId', 'TestEvaConnection', NOW);
        await repository.save(saved);

        // Act
        const found = await repository.findById('TestRoomId');

        // Assert
        expect(comparable(found?.toSnapshot())).toEqual(comparable(saved.toSnapshot()));
        expect(found?.players.map(({ id }) => id)).toEqual([
          'TestAnaId',
          'TestLuisId',
          'TestEvaId',
        ]);
      });

      it('should keep compromising dilemmas and the content of each random round', async () => {
        // Arrange: No filter turns compromising dilemmas on and gives every round a content; the
        // last one asks for a mild dilemma, from 16 and not compromising.
        const repository = await create();
        const saved = room();
        const { contents, ...noFilter } = configurationOf('spicy-no-filter');
        saved.changeSettings('TestAnaId', noFilter);
        saved.changeRounds('TestAnaId', [
          ...contents.map((content) => ({
            origin: 'random' as const,
            categories: null,
            content,
          })),
          {
            origin: 'random',
            categories: ['honesty'],
            content: { age: 'from-16', compromising: 'no' },
          },
        ]);
        await repository.save(saved);

        // Act
        const found = await repository.findById('TestRoomId');

        // Assert
        expect(found?.settings.toSnapshot()).toEqual(saved.settings.toSnapshot());
        expect(found?.settings.compromisingDilemmas).toBe(true);
      });

      it('should keep who played before and the game for tomorrow', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        join(saved, 'Eva');
        saved.startGame('TestAnaId', 'TestGameId');
        saved.leave('TestEvaId', ['TestAnaId', 'TestLuisId', 'TestEvaId'], NOW);
        saved.startRematch('TestAnaId', {
          dilemmaIds: ['TestDilemma1'],
          playerIds: ['TestAnaId', 'TestLuisId', 'TestEvaId'],
        });
        saved.sendGameForTomorrow('TestLuisId', 'TestSentGameId', ['TestDilemma2']);
        await repository.save(saved);
        await repository.save(saved);

        // Act
        const found = await repository.findById('TestRoomId');

        // Assert
        expect(comparable(found?.toSnapshot())).toEqual(comparable(saved.toSnapshot()));
        expect(found?.gameForTomorrowId).toBe('TestSentGameId');
        expect(found?.groupForTomorrow('TestAnaId').map(({ nickname }) => nickname)).toEqual([
          'Ana',
          'Luis',
          'Eva',
        ]);
      });

      it('should return undefined if the room does not exist', async () => {
        // Arrange
        const repository = await create();

        // Act
        const found = await repository.findById('TestUnknownId');

        // Assert
        expect(found).toBeUndefined();
      });

      it('should not see changes that were not saved', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        await repository.save(saved);

        // Act
        join(saved, 'Luis');
        saved.connect('TestLuisId', 'TestLuisConnection', NOW);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(found?.players).toHaveLength(1);
        expect(found?.toSnapshot().connections).toEqual([]);
      });
    });

    describe('findByCode', () => {
      it('should find the room with that code, typed in any case', async () => {
        // Arrange
        const repository = await create();
        await repository.save(room('TestRoomId', 'TestAnaId', 'K7M2Q'));
        await repository.save(room('TestOtherRoomId', 'TestOtherAnaId', 'P3X8W'));

        // Act
        const found = await repository.findByCode('p3x8w');

        // Assert
        expect(found?.id).toBe('TestOtherRoomId');
      });

      it('should return undefined if no room has that code', async () => {
        // Arrange
        const repository = await create();
        await repository.save(room());

        // Act
        const found = await repository.findByCode('ZZZZZ');

        // Assert
        expect(found).toBeUndefined();
      });
    });

    describe('findIdsWith', () => {
      it('should give the rooms where a player has that identity, and no other', async () => {
        // Arrange
        const repository = await create();
        const first = room('TestFirstRoomId', 'TestFirstAnaId', 'K7M2Q');
        join(first, 'Luis');
        const second = room('TestSecondRoomId', 'TestSecondAnaId', 'P3X8W');
        second.join(
          {
            underEighteen: false,
            nickname: 'Luis',
            identity: 'TestLuisIdentity',
            avatar: second.suggestAvatar(new FixedRandomness()),
          },
          new FixedIdGenerator('TestSecondLuisId'),
          NOW,
        );
        const other = room('TestOtherRoomId', 'TestOtherAnaId', 'H4N9R');
        join(other, 'Eva');
        for (const saved of [first, second, other]) await repository.save(saved);

        // Act
        const found = await repository.findIdsWith('TestLuisIdentity');

        // Assert
        expect([...found].sort()).toEqual(['TestFirstRoomId', 'TestSecondRoomId']);
      });
    });

    describe('findIdsTiedTo', () => {
      it('should give the rooms someone played in before leaving', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        join(saved, 'Eva');
        saved.startGame('TestAnaId', 'TestGameId');
        saved.leave('TestEvaId', ['TestAnaId', 'TestLuisId', 'TestEvaId'], NOW);
        saved.startRematch('TestAnaId', {
          dilemmaIds: [],
          playerIds: ['TestAnaId', 'TestLuisId', 'TestEvaId'],
        });
        await repository.save(saved);

        // Act
        const found = await repository.findIdsTiedTo('TestEvaIdentity');

        // Assert
        expect(found).toEqual(['TestRoomId']);
      });

      it('should give the rooms where a player has that identity and those that expelled it', async () => {
        // Arrange
        const repository = await create();
        const playing = room('TestPlayingRoomId', 'TestPlayingAnaId', 'K7M2Q');
        join(playing, 'Luis');
        const expelling = room('TestExpellingRoomId', 'TestExpellingAnaId', 'P3X8W');
        join(expelling, 'Luis');
        expelling.expel('TestExpellingAnaId', 'TestLuisId');
        const other = room('TestOtherRoomId', 'TestOtherAnaId', 'H4N9R');
        join(other, 'Eva');
        for (const saved of [playing, expelling, other]) await repository.save(saved);

        // Act
        const found = await repository.findIdsTiedTo('TestLuisIdentity');

        // Assert
        expect([...found].sort()).toEqual(['TestExpellingRoomId', 'TestPlayingRoomId']);
      });
    });

    describe('findIdsWithNobodyConnected', () => {
      it('should give the rooms with no connection open, whether anyone ever connected or not', async () => {
        // Arrange
        const repository = await create();
        const neverConnected = room('TestNeverRoomId', 'TestNeverAnaId', 'K7M2Q');
        const connected = room('TestConnectedRoomId', 'TestConnectedAnaId', 'P3X8W');
        connected.connect('TestConnectedAnaId', 'TestConnectedAnaConnection', NOW);
        const disconnected = room('TestDisconnectedRoomId', 'TestDisconnectedAnaId', 'H4N9R');
        disconnected.connect('TestDisconnectedAnaId', 'TestDisconnectedAnaConnection', NOW);
        disconnected.disconnect('TestDisconnectedAnaId', 'TestDisconnectedAnaConnection', NOW);
        for (const saved of [neverConnected, connected, disconnected]) await repository.save(saved);

        // Act
        const found = await repository.findIdsWithNobodyConnected();

        // Assert
        expect([...found].sort()).toEqual(['TestDisconnectedRoomId', 'TestNeverRoomId']);
      });
    });

    describe('findIdsWithDilemmas', () => {
      it('should give the rooms whose lobby has any of those dilemmas in a round', async () => {
        // Arrange
        const repository = await create();
        const first = withDilemma(
          room('TestFirstRoomId', 'TestFirstAnaId', 'K7M2Q'),
          'TestFirstAnaId',
          'TestDilemmaA',
        );
        const second = withDilemma(
          room('TestSecondRoomId', 'TestSecondAnaId', 'P3X8W'),
          'TestSecondAnaId',
          'TestDilemmaB',
        );
        const without = room('TestWithoutRoomId', 'TestWithoutAnaId', 'H4N9R');
        for (const saved of [first, second, without]) await repository.save(saved);

        // Act
        const both = await repository.findIdsWithDilemmas(['TestDilemmaB', 'TestDilemmaA']);
        const one = await repository.findIdsWithDilemmas(['TestDilemmaA', 'TestDilemmaC']);
        const none = await repository.findIdsWithDilemmas([]);

        // Assert
        expect([...both].sort()).toEqual(['TestFirstRoomId', 'TestSecondRoomId']);
        expect(one).toEqual(['TestFirstRoomId']);
        expect(none).toEqual([]);
      });
    });

    describe('delete', () => {
      it('should delete the room as it was read, with its code, and say so', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        await repository.save(saved);
        const read = await repository.findById('TestRoomId');

        // Act
        const deleted = await repository.delete(read!);

        // Assert
        expect(deleted).toBe(true);
        expect(await repository.findById('TestRoomId')).toBeUndefined();
        expect(await repository.findByCode('K7M2Q')).toBeUndefined();
      });

      it('should keep a room that changed since it was read, and say so', async () => {
        // Arrange
        const repository = await create();
        await repository.save(room());
        const read = await repository.findById('TestRoomId');
        const meanwhile = await repository.findById('TestRoomId');
        meanwhile!.connect('TestAnaId', 'TestAnaConnection', NOW);
        await repository.save(meanwhile!);

        // Act
        const deleted = await repository.delete(read!);

        // Assert
        expect(deleted).toBe(false);
        expect(await repository.findById('TestRoomId')).toBeDefined();
      });
    });

    describe('save', () => {
      it('should keep everything about the lobby: settings, avatars, dilemmas and who was expelled', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        join(saved, 'Marta');
        join(saved, 'Pablo');
        saved.changeProfile(
          'TestLuisId',
          new NicknameVO('Luis'),
          new AvatarVO('face-12', 'hair-12', 'turquoise'),
        );
        saved.changeSettings('TestAnaId', {
          variant: 'anonymous',
          adultsOnly: true,
          timePerDilemmaSeconds: 180,
          newDilemmas: false,
        });
        saved.changeRounds('TestLuisId', [
          {
            id: 4,
            origin: 'random',
            categories: ['honesty', 'loyalty'],
            content: { age: 'any', compromising: 'any' },
          },
          { id: 2, origin: 'specific' },
          { id: 7, origin: 'new' },
          { id: 1, origin: 'specific' },
          { id: 3, origin: 'new' },
          {
            id: 9,
            origin: 'random',
            categories: null,
            content: { age: 'any', compromising: 'any' },
          },
        ]);
        saved.chooseRoundDilemma('TestAnaId', 2, {
          dilemmaId: 'TestSpecificDilemma',
          type: 'standard',
          scale: 'everyday',
          minimumAge: 18,
          hasGap: false,
          compromising: false,
          private: false,
        });
        saved.chooseRoundDilemma('TestLuisId', 7, {
          dilemmaId: 'TestChosenDilemma',
          type: 'standard',
          scale: 'everyday',
          hasGap: false,
          minimumAge: 18,
          compromising: false,
          private: true,
        });
        saved.chooseRoundDilemma('TestMartaId', 1, {
          dilemmaId: 'TestOtherChosenDilemma',
          type: 'standard',
          scale: 'everyday',
          hasGap: false,
          minimumAge: 16,
          compromising: false,
          private: false,
        });
        saved.chooseRoundDilemma('TestPabloId', 3, {
          dilemmaId: 'TestPablosDilemma',
          type: 'standard',
          scale: 'everyday',
          hasGap: false,
          minimumAge: 16,
          compromising: false,
          private: false,
        });
        saved.expel('TestAnaId', 'TestPabloId');

        // Act
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(comparable(found?.toSnapshot())).toEqual(comparable(saved.toSnapshot()));
      });

      it('should keep who was expelled in order, who asks to come back and who was refused', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        join(saved, 'Marta');
        join(saved, 'Pablo');
        saved.expel('TestAnaId', 'TestPabloId');
        saved.expel('TestAnaId', 'TestMartaId');
        saved.requestToComeBack('TestMartaIdentity', NOW);
        saved.requestToComeBack('TestPabloIdentity', NOW);
        saved.answerRequestToComeBack(
          'TestAnaId',
          'TestPabloId',
          false,
          { underEighteen: false },
          new FixedIdGenerator('TestPabloAgainId'),
          new FixedRandomness(),
          NOW,
        );

        // Act
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(found?.toSnapshot().expelled).toEqual(saved.toSnapshot().expelled);
        expect(found?.requestsToComeBack.map(({ nickname }) => nickname)).toEqual(['Marta']);
      });

      it('should keep the dilemma a player put, without them, once they are expelled', async () => {
        // Arrange: Luis put the dilemma of round 1 and the room was saved with it.
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        saved.changeRounds('TestLuisId', [{ id: 1, origin: 'new' }]);
        saved.chooseRoundDilemma('TestLuisId', 1, {
          dilemmaId: 'TestChosenDilemma',
          type: 'standard',
          scale: 'everyday',
          hasGap: false,
          minimumAge: 16,
          compromising: false,
          private: true,
        });
        await repository.save(saved);

        // Act
        saved.expel('TestAnaId', 'TestLuisId');
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(found?.chosenDilemmas).toEqual([
          {
            dilemmaId: 'TestChosenDilemma',
            type: 'standard',
            scale: 'everyday',
            hasGap: false,
            minimumAge: 16,
            compromising: false,
            private: true,
            roundId: 1,
            playerId: null,
          },
        ]);
      });

      it('should keep whether each dilemma of the rounds is compromising', async () => {
        // Arrange
        const repository = await create();
        const lobby = room();
        join(lobby, 'Luis');
        const compromising = {
          type: 'standard',
          scale: 'everyday',
          minimumAge: 16,
          hasGap: false,
          compromising: true,
          private: false,
        } as const;
        const saved = Room.restore({
          ...lobby.toSnapshot(),
          settings: {
            ...lobby.settings.toSnapshot(),
            rounds: [
              { id: 1, origin: 'specific' },
              { id: 2, origin: 'new' },
            ],
          },
          chosenDilemmas: [
            { dilemmaId: 'TestSpecific', ...compromising, roundId: 1, playerId: 'TestAnaId' },
            { dilemmaId: 'TestChosen', ...compromising, roundId: 2, playerId: 'TestLuisId' },
          ],
        });

        // Act
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(found?.chosenDilemmas.map(({ compromising }) => compromising)).toEqual([true, true]);
      });

      it('should keep two players with the same avatar and different nicknames', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        saved.join(
          {
            underEighteen: false,
            nickname: 'Luis',
            identity: 'TestLuisIdentity',
            avatar: saved.host.avatar,
          },
          new FixedIdGenerator('TestLuisId'),
          NOW,
        );

        // Act
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        const [ana, luis] = found?.players ?? [];
        expect(luis?.avatar.equals(ana!.avatar)).toBe(true);
      });

      it('should keep only the last save of a room', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        await repository.save(saved);
        join(saved, 'Luis');
        saved.connect('TestLuisId', 'TestLuisConnection', NOW);

        // Act
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(comparable(found?.toSnapshot())).toEqual(comparable(saved.toSnapshot()));
        expect(found?.version).toBe(saved.version);
      });

      it('should forget the connections closed before saving again', async () => {
        // Arrange
        const repository = await create();
        const saved = room();
        join(saved, 'Luis');
        saved.connect('TestAnaId', 'TestAnaConnection1', NOW);
        saved.connect('TestAnaId', 'TestAnaConnection2', NOW);
        saved.connect('TestLuisId', 'TestLuisConnection', NOW);
        await repository.save(saved);
        saved.disconnect('TestAnaId', 'TestAnaConnection1', NOW);
        saved.disconnect('TestLuisId', 'TestLuisConnection', NOW);

        // Act
        await repository.save(saved);

        // Assert
        const found = await repository.findById('TestRoomId');
        expect(found?.toSnapshot().connections).toEqual([
          { playerId: 'TestAnaId', connectionId: 'TestAnaConnection2' },
        ]);
        expect(found?.isConnected('TestLuisId')).toBe(false);
      });
    });
  });
}
