import { describe, expect, it } from 'vitest';
import { League, MAXIMUM_LEAGUE_MEMBERS } from '../../entities/league.ts';
import { AdultsOnlyLeagueError } from '../../errors/adults-only-league.error.ts';
import { AlreadyInTheLeagueError } from '../../errors/already-in-the-league.error.ts';
import { InvalidLeagueNameError } from '../../errors/invalid-league-name.error.ts';
import { InvalidRoomSettingError } from '../../errors/invalid-room-setting.error.ts';
import { LeagueFullError } from '../../errors/league-full.error.ts';
import { NicknameInTheLeagueError } from '../../errors/nickname-in-the-league.error.ts';
import { NotInTheLeagueError } from '../../errors/not-in-the-league.error.ts';
import { NotTheFounderError } from '../../errors/not-the-founder.error.ts';
import { TakenOutOfTheLeagueError } from '../../errors/taken-out-of-the-league.error.ts';
import { AvatarVO } from '@thelever-app/avatar';

const FOUNDED_AT = new Date('2026-12-07T09:00:00Z');
const LATER = new Date('2026-12-08T09:00:00Z');
const AVATAR = new AvatarVO('face-01', 'hair-01', 'turquoise');

function founded(dailyDilemmas: readonly ('classic' | 'spicy')[] = ['classic']): League {
  return League.found({
    id: 'league-1',
    name: '  Los del insti ',
    dailyDilemmas,
    timeZone: 'Europe/Madrid',
    founder: {
      memberId: 'ana',
      identity: 'ana-device',
      nickname: 'Ana',
      avatar: AVATAR,
      underEighteen: false,
    },
    at: FOUNDED_AT,
  });
}

function join(league: League, nickname: string, at = LATER, underEighteen = false): void {
  league.join({
    memberId: nickname.toLowerCase(),
    identity: `${nickname.toLowerCase()}-device`,
    nickname,
    avatar: AVATAR,
    underEighteen,
    at,
  });
}

describe('a league', () => {
  describe('being founded', () => {
    it('has its founder as its only member, with its name and daily dilemmas', () => {
      const league = founded();

      expect(league.name).toBe('Los del insti');
      expect(league.dailyDilemmas).toEqual(['classic']);
      expect(league.founderId).toBe('ana');
      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana']);
      expect(league.memberOf('ana-device')?.id).toBe('ana');
    });

    it('needs a name of 1 to 40 characters', () => {
      for (const name of ['   ', 'x'.repeat(41)]) {
        expect(() =>
          League.found({
            id: 'league-1',
            name,
            dailyDilemmas: ['classic'],
            timeZone: 'Europe/Madrid',
            founder: {
              memberId: 'ana',
              identity: 'ana-device',
              nickname: 'Ana',
              avatar: AVATAR,
              underEighteen: false,
            },
            at: FOUNDED_AT,
          }),
        ).toThrow(InvalidLeagueNameError);
      }
    });

    it('plays the daily dilemmas chosen, each once and classic first', () => {
      const league = founded(['spicy', 'classic', 'spicy']);

      expect(league.dailyDilemmas).toEqual(['classic', 'spicy']);
      expect(league.plays('spicy')).toBe(true);
      expect(founded(['spicy']).plays('classic')).toBe(false);
    });

    it('plays at least one daily dilemma', () => {
      expect(() => founded([])).toThrow(InvalidRoomSettingError);
    });

    it('plays the spicy dilemma only when whoever founds it is 18 or over', () => {
      expect(() =>
        League.found({
          id: 'league-1',
          name: 'Los del insti',
          dailyDilemmas: ['classic', 'spicy'],
          timeZone: 'Europe/Madrid',
          founder: {
            memberId: 'ana',
            identity: 'ana-device',
            nickname: 'Ana',
            avatar: AVATAR,
            underEighteen: true,
          },
          at: FOUNDED_AT,
        }),
      ).toThrow(AdultsOnlyLeagueError);
    });
  });

  describe('being joined', () => {
    it('takes anyone who has the link, with a nickname of their own', () => {
      const league = founded();

      join(league, 'Luis');

      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis']);
      expect(league.memberOf('luis-device')?.nickname).toBe('Luis');
    });

    it('never has two members with the same nickname', () => {
      const league = founded();
      join(league, 'Luis');

      expect(() =>
        league.join({
          memberId: 'other',
          identity: 'other-device',
          nickname: ' luís ',
          avatar: AVATAR,
          underEighteen: false,
          at: LATER,
        }),
      ).toThrow(NicknameInTheLeagueError);
    });

    it('takes a device once', () => {
      const league = founded();

      expect(() =>
        league.join({
          memberId: 'other',
          identity: 'ana-device',
          nickname: 'Otra',
          avatar: AVATAR,
          underEighteen: false,
          at: LATER,
        }),
      ).toThrow(AlreadyInTheLeagueError);
    });

    it('has at most 50 members', () => {
      const league = founded();
      for (let number = 2; number <= MAXIMUM_LEAGUE_MEMBERS; number++) {
        join(league, `Miembro ${number}`);
      }

      expect(() => join(league, 'Uno más')).toThrow(LeagueFullError);
    });

    it('brings nobody back once it has 50 members', () => {
      const league = founded();
      join(league, 'Luis');
      league.takeOut('ana-device', 'luis');
      for (let number = 3; number <= MAXIMUM_LEAGUE_MEMBERS + 1; number++) {
        join(league, `Miembro ${number}`);
      }

      expect(() => league.bringBack('ana-device', 'luis')).toThrow(LeagueFullError);
    });

    it('takes nobody under 18 when it plays the spicy dilemma', () => {
      const league = founded(['classic', 'spicy']);

      expect(() => join(league, 'Luis', LATER, true)).toThrow(AdultsOnlyLeagueError);
    });
  });

  describe('being left', () => {
    it('no longer has whoever leaves it', () => {
      const league = founded();
      join(league, 'Luis');

      league.leave('luis-device');

      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana']);
    });

    it('passes the founder role to whoever has been in it longest', () => {
      const league = founded();
      join(league, 'Luis', new Date('2026-12-08T09:00:00Z'));
      join(league, 'Marta', new Date('2026-12-09T09:00:00Z'));

      league.leave('ana-device');

      expect(league.founderId).toBe('luis');
    });

    it('is left only by its members', () => {
      expect(() => founded().leave('stranger-device')).toThrow(NotInTheLeagueError);
    });
  });

  describe('changing the nickname and the avatar of a member', () => {
    it('lets a member change their nickname and their avatar', () => {
      const league = founded();
      join(league, 'Luis');
      const avatar = new AvatarVO('face-07', 'hair-49', 'coral');

      league.changeProfile('luis-device', { nickname: ' Luisito ', avatar });

      expect(league.memberOf('luis-device')).toMatchObject({ nickname: 'Luisito', avatar });
      expect(league.toSnapshot().version).toBe(3);
    });

    it('lets them keep their own nickname and take the avatar of another member', () => {
      const league = founded();
      join(league, 'Luis');

      league.changeProfile('luis-device', { nickname: 'luis', avatar: AVATAR });

      expect(league.memberOf('luis-device')?.nickname).toBe('luis');
    });

    it('never gives them the nickname of another member, taken out or not', () => {
      const league = founded();
      join(league, 'Luis');
      join(league, 'Marta');
      league.takeOut('ana-device', 'marta');

      expect(() =>
        league.changeProfile('luis-device', { nickname: ' ána ', avatar: AVATAR }),
      ).toThrow(NicknameInTheLeagueError);
      expect(() =>
        league.changeProfile('luis-device', { nickname: 'Marta', avatar: AVATAR }),
      ).toThrow(NicknameInTheLeagueError);
    });

    it('is only for its members', () => {
      const league = founded();
      join(league, 'Luis');
      league.takeOut('ana-device', 'luis');

      expect(() =>
        league.changeProfile('luis-device', { nickname: 'Luis', avatar: AVATAR }),
      ).toThrow(NotInTheLeagueError);
      expect(() =>
        league.changeProfile('stranger-device', { nickname: 'Pablo', avatar: AVATAR }),
      ).toThrow(NotInTheLeagueError);
    });
  });

  describe('taking members out', () => {
    it('lets the founder take a member out, who cannot come back by the link', () => {
      const league = founded();
      join(league, 'Luis');

      league.takeOut('ana-device', 'luis');

      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana']);
      expect(league.takenOut.map(({ nickname }) => nickname)).toEqual(['Luis']);
      expect(() => join(league, 'Luis')).toThrow(TakenOutOfTheLeagueError);
    });

    it('lets the founder bring them back with the same nickname', () => {
      const league = founded();
      join(league, 'Luis');
      league.takeOut('ana-device', 'luis');

      league.bringBack('ana-device', 'luis');

      expect(league.members.map(({ nickname }) => nickname)).toEqual(['Ana', 'Luis']);
      expect(league.takenOut).toEqual([]);
    });

    it('is only for the founder', () => {
      const league = founded();
      join(league, 'Luis');
      join(league, 'Marta');

      expect(() => league.takeOut('luis-device', 'marta')).toThrow(NotTheFounderError);
      expect(() => league.bringBack('luis-device', 'marta')).toThrow(NotTheFounderError);
    });
  });

  describe('who plays each day', () => {
    it('is every member but those taken out and those 7 days without answering', () => {
      const league = founded();
      join(league, 'Luis', new Date('2026-12-01T09:00:00Z'));
      join(league, 'Marta', new Date('2026-12-01T09:00:00Z'));
      join(league, 'Pablo', new Date('2026-12-01T09:00:00Z'));
      league.recordAnswer('luis', '2026-12-04');
      league.takeOut('ana-device', 'pablo');

      expect(league.playingMemberIds('2026-12-10')).toEqual(['ana', 'luis']);
      expect(league.playingMemberIds('2026-12-11')).toEqual(['ana']);
    });

    it('counts a new member as playing from the day they join', () => {
      const league = founded();

      expect(league.playingMemberIds('2026-12-13')).toEqual(['ana']);
      expect(league.playingMemberIds('2026-12-14')).toEqual([]);
      expect(league.playingMemberIds('2026-12-06')).toEqual([]);
    });
  });

  describe('a member who rests', () => {
    it('does not play the day, stays in the league and comes back by answering', () => {
      const league = founded();
      join(league, 'Luis');

      league.rest('luis-device');

      expect(league.memberOf('luis-device')?.resting).toBe(true);
      expect(league.playingMemberIds('2026-12-08')).toEqual(['ana']);
      league.recordAnswer('luis', '2026-12-08');
      expect(league.memberOf('luis-device')?.resting).toBe(false);
      expect(league.playingMemberIds('2026-12-08')).toEqual(['ana', 'luis']);
    });

    it('still plays the dilemma of the day they had answered', () => {
      const league = founded();
      join(league, 'Luis');
      join(league, 'Marta');
      league.rest('luis-device');
      league.rest('marta-device');

      expect(league.playingMemberIds('2026-12-08', ['luis'])).toEqual(['ana', 'luis']);
    });

    it('is a member of the league', () => {
      const league = founded();
      join(league, 'Luis');
      league.takeOut('ana-device', 'luis');

      expect(() => league.rest('luis-device')).toThrow(NotInTheLeagueError);
      expect(() => league.rest('nobody-device')).toThrow(NotInTheLeagueError);
    });
  });

  it('keeps everything through its snapshot', () => {
    const league = founded();
    join(league, 'Luis');
    league.recordAnswer('luis', '2026-12-08');
    league.takeOut('ana-device', 'luis');
    league.rest('ana-device');

    const copy = League.fromSnapshot(league.toSnapshot());

    expect(copy.toSnapshot()).toEqual(league.toSnapshot());
  });

  describe('relink', () => {
    it('should make the member of a device that signs in the member of its account', () => {
      // Arrange
      const league = founded();
      join(league, 'Luis');
      const version = league.version;

      // Act
      const relinked = league.relink('luis-device', 'luis-account');

      // Assert
      expect(relinked).toBe(true);
      expect(league.memberOf('luis-account')?.id).toBe('luis');
      expect(league.memberOf('luis-device')).toBeNull();
      expect(league.version).toBe(version + 1);
    });

    it('should change nothing where the account is already a member', () => {
      // Arrange
      const league = founded();
      join(league, 'Luis');

      // Act
      const relinked = league.relink('luis-device', 'ana-device');

      // Assert
      expect(relinked).toBe(false);
      expect(league.memberOf('luis-device')?.id).toBe('luis');
    });
  });
});
