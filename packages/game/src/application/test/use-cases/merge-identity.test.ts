import { describe, expect, it } from 'vitest';
import { InMemoryHistoryRepository } from '../../../adapters/in-memory/in-memory-history-repository.ts';
import { historyEntry } from '../../../adapters/test/history-repository.contract.ts';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemoryLeagueDayRepository } from '../../../adapters/in-memory/in-memory-league-day-repository.ts';
import { InMemoryLeagueRepository } from '../../../adapters/in-memory/in-memory-league-repository.ts';
import { InMemorySentGameRepository } from '../../../adapters/in-memory/in-memory-sent-game-repository.ts';
import { SEAL_BEFORE_FIRST_ACCESS } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { SequentialRandomness } from '../../../adapters/in-memory/sequential-randomness.ts';
import { League } from '../../../domain/entities/league.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { EraseGameDataUseCase } from '../../use-cases/erase-game-data.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';
import { lobbyOfThree } from '../support/game-in-decision-phase.ts';

const AT = new Date('2026-12-10T10:00:00Z');
const AVATAR = new AvatarVO('face-01', 'hair-01', 'turquoise');

async function setUp() {
  const lobby = await lobbyOfThree();
  const days = new InMemoryLeagueDayRepository();
  const leagues = new InMemoryLeagueRepository(days);
  const sentGames = new InMemorySentGameRepository();
  const likes = new InMemoryDilemmaLikes();
  const history = new InMemoryHistoryRepository();
  const eraseGameData = new EraseGameDataUseCase(
    lobby.roomRepository,
    lobby.gameRepository,
    lobby.notifier,
    lobby.clock,
    new SequentialRandomness(),
    sentGames,
    { leagues, days },
    history,
  );
  return {
    ...lobby,
    leagues,
    likes,
    history,
    merge: new MergeIdentityUseCase({
      rooms: lobby.roomRepository,
      sentGames,
      leagues,
      likes,
      history,
      eraseGameData,
    }),
  };
}

function leagueOf(...members: readonly [string, string][]): League {
  const [[founderNickname, founderIdentity], ...others] = members as [
    [string, string],
    ...[string, string][],
  ];
  const league = League.found({
    id: 'TestLeague',
    name: 'Los del insti',
    dailyDilemmas: ['classic'],
    timeZone: 'Europe/Madrid',
    founder: {
      memberId: founderNickname,
      identity: founderIdentity,
      nickname: founderNickname,
      avatar: AVATAR,
      underEighteen: false,
    },
    at: AT,
  });
  for (const [nickname, identity] of others) {
    league.join({
      memberId: nickname,
      identity,
      nickname,
      avatar: AVATAR,
      underEighteen: false,
      at: AT,
    });
  }
  return league;
}

describe('MergeIdentityUseCase', () => {
  it('should make the player of the device in the room the player of the account', async () => {
    // Arrange
    const { merge, roomRepository, roomId, luisId } = await setUp();

    // Act
    await merge.execute({ from: 'TestLuisIdentity', into: 'TestLuisAccount' });

    // Assert
    const room = await roomRepository.findById(roomId);
    expect(room?.playerWith('TestLuisAccount')?.id).toBe(luisId);
    expect(await roomRepository.findIdsTiedTo('TestLuisIdentity')).toEqual([]);
  });

  it('should keep the player of the account where both play, and take out the one of the device', async () => {
    // Arrange
    const { merge, roomRepository, roomId, martaId } = await setUp();

    // Act
    await merge.execute({ from: 'TestLuisIdentity', into: 'TestMartaIdentity' });

    // Assert
    const room = await roomRepository.findById(roomId);
    expect(room?.players.map(({ nickname }) => nickname)).toEqual(['Ana', 'Marta']);
    expect(room?.playerWith('TestMartaIdentity')?.id).toBe(martaId);
  });

  it('should make the member of the device in a league the member of the account', async () => {
    // Arrange
    const { merge, leagues } = await setUp();
    await leagues.save(leagueOf(['Ana', 'TestAnaIdentity'], ['Luis', 'TestLuisIdentity']));

    // Act
    await merge.execute({ from: 'TestLuisIdentity', into: 'TestLuisAccount' });

    // Assert
    const league = await leagues.findById('TestLeague');
    expect(league?.memberOf('TestLuisAccount')?.id).toBe('Luis');
    expect(league?.members).toHaveLength(2);
  });

  it('should keep the member of the account where both are in a league, and take out the one of the device', async () => {
    // Arrange
    const { merge, leagues } = await setUp();
    await leagues.save(
      leagueOf(
        ['Ana', 'TestAnaIdentity'],
        ['Luis', 'TestLuisIdentity'],
        ['Lucho', 'TestLuisAccount'],
      ),
    );

    // Act
    await merge.execute({ from: 'TestLuisIdentity', into: 'TestLuisAccount' });

    // Assert
    const league = await leagues.findById('TestLeague');
    expect(league?.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Lucho']);
  });

  it('should give the account the likes of the device, once for each dilemma', async () => {
    // Arrange
    const { merge, likes } = await setUp();
    const seal = { ...SEAL_BEFORE_FIRST_ACCESS, underEighteen: false };
    await likes.like({
      identity: 'TestLuisAccount',
      dilemmaId: 'TestBoth',
      version: 1,
      seal,
      at: AT,
    });
    await likes.like({
      identity: 'TestLuisIdentity',
      dilemmaId: 'TestBoth',
      version: 1,
      seal,
      at: AT,
    });
    await likes.like({
      identity: 'TestLuisIdentity',
      dilemmaId: 'TestDevice',
      version: 1,
      seal,
      at: AT,
    });

    // Act
    await merge.execute({ from: 'TestLuisIdentity', into: 'TestLuisAccount' });

    // Assert
    expect((await likes.likesOf('TestLuisAccount')).map(({ dilemmaId }) => dilemmaId)).toEqual([
      'TestBoth',
      'TestDevice',
    ]);
    expect(likes.countOf('TestBoth')).toBe(1);
  });

  it('should give the account the history kept for the device', async () => {
    // Arrange
    const { merge, history } = await setUp();
    await history.keep('TestLuisIdentity', [historyEntry('TestGame', '2026-12-01T10:00:00Z')]);

    // Act
    await merge.execute({ from: 'TestLuisIdentity', into: 'TestLuisAccount' });

    // Assert
    expect((await history.entriesOf('TestLuisAccount')).map(({ gameId }) => gameId)).toEqual([
      'TestGame',
    ]);
    expect(await history.entriesOf('TestLuisIdentity')).toEqual([]);
  });
});
