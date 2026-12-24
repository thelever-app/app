import { describe, expect, it } from 'vitest';
import type { LeagueDayRepository } from '../../application/ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../../application/ports/league-repository.port.ts';
import { League } from '../../domain/entities/league.ts';
import { LeagueDay } from '../../domain/entities/league-day.ts';
import { startOfDay } from '../../domain/services/calendar.ts';
import { AvatarVO } from '@thelever-app/avatar';

/** With milliseconds, so a repository that rounds times fails. */
const FOUNDED_AT = new Date('2026-12-07T09:00:00.123Z');
const JOINED_AT = new Date('2026-12-08T10:00:00.456Z');

/**
 * «Los del insti», playing only the spicy dilemma, in Mexico City, founded by Ana, who rests, with Luis, who answered
 * once, and Marta, taken out: not the defaults, so a repository that loses them fails.
 */
export function league(id = 'TestLeagueId'): League {
  const founded = League.found({
    id,
    name: 'Los del insti',
    dailyDilemmas: ['spicy'],
    timeZone: 'America/Mexico_City',
    founder: {
      memberId: `${id}-ana`,
      identity: `TestAnaIdentity${id}`,
      nickname: 'Ana',
      avatar: new AvatarVO('face-03', 'hair-03', 'coral'),
      underEighteen: false,
    },
    at: FOUNDED_AT,
  });
  for (const nickname of ['Luis', 'Marta']) {
    founded.join({
      memberId: `${id}-${nickname.toLowerCase()}`,
      identity: `Test${nickname}Identity${id}`,
      nickname,
      avatar: new AvatarVO('face-01', 'hair-01', 'turquoise'),
      underEighteen: false,
      at: JOINED_AT,
    });
  }
  founded.recordAnswer(`${id}-luis`, '2026-12-08');
  founded.takeOut(`TestAnaIdentity${id}`, `${id}-marta`);
  founded.rest(`TestAnaIdentity${id}`);
  return founded;
}

/** A closed day of the league with two answers and their points. */
export function leagueDay(
  leagueId = 'TestLeagueId',
  day = '2026-12-08',
  ambience: 'classic' | 'spicy' = 'spicy',
): LeagueDay {
  const opened = LeagueDay.open({
    leagueId,
    day,
    ambience,
    timeZone: 'America/Mexico_City',
    dilemma: { dilemmaId: 'TestDilemmaId', version: 2, optionIds: ['a', 'b', 'c'] },
  });
  const playing = [`${leagueId}-ana`, `${leagueId}-luis`];
  const start = startOfDay(day, 'America/Mexico_City').getTime();
  const answeredAt = (hours: number, ms: number) => new Date(start + hours * 60 * 60 * 1000 + ms);
  opened.answer({
    memberId: `${leagueId}-luis`,
    vote: 'b',
    votePredictions: [{ playerId: `${leagueId}-ana`, vote: 'c' }],
    playingMemberIds: playing,
    at: answeredAt(9, 789),
  });
  opened.answer({
    memberId: `${leagueId}-ana`,
    vote: 'c',
    votePredictions: [{ playerId: `${leagueId}-luis`, vote: 'a' }],
    playingMemberIds: playing,
    at: answeredAt(10, 12),
  });
  opened.close(answeredAt(10, 12), playing, [...playing, `${leagueId}-marta`]);
  return opened;
}

export function describeLeagueRepositoryContract(
  name: string,
  create: () => Promise<{ leagues: LeagueRepository; days: LeagueDayRepository }>,
): void {
  describe(name, () => {
    it('should give back the league as it was saved', async () => {
      const { leagues } = await create();
      const saved = league();

      await leagues.save(saved);

      expect((await leagues.findById(saved.id))?.toSnapshot()).toEqual(saved.toSnapshot());
    });

    it('should save the league again as it is now', async () => {
      const { leagues } = await create();
      const saved = league();
      await leagues.save(saved);
      saved.leave('TestLuisIdentityTestLeagueId');
      saved.bringBack('TestAnaIdentityTestLeagueId', 'TestLeagueId-marta');

      await leagues.save(saved);

      expect((await leagues.findById(saved.id))?.toSnapshot()).toEqual(saved.toSnapshot());
    });

    it('should find the leagues of an identity, also where it was taken out, and every league', async () => {
      const { leagues } = await create();
      await leagues.save(league('TestLeagueA'));
      await leagues.save(league('TestLeagueB'));

      expect(await leagues.findIdsWith('TestMartaIdentityTestLeagueA')).toEqual(['TestLeagueA']);
      expect([...(await leagues.findAllIds())].sort()).toEqual(['TestLeagueA', 'TestLeagueB']);
    });

    it('should delete a league with its days', async () => {
      const { leagues, days } = await create();
      await leagues.save(league());
      await days.save(leagueDay());

      await leagues.delete('TestLeagueId');

      expect(await leagues.findById('TestLeagueId')).toBeUndefined();
      expect(await days.find('TestLeagueId', '2026-12-08', 'spicy')).toBeUndefined();
    });

    it('should give back a day as it was saved, with who reported it, and again once its answers are forgotten', async () => {
      const { leagues, days } = await create();
      await leagues.save(league());
      const saved = leagueDay();
      saved.report(saved.answeredMemberIds[0]!);
      await days.save(saved);
      expect((await days.find('TestLeagueId', '2026-12-08', 'spicy'))?.toSnapshot()).toEqual(
        saved.toSnapshot(),
      );
      expect(await days.find('TestLeagueId', '2026-12-08', 'classic')).toBeUndefined();

      saved.forgetAnswers();
      await days.save(saved);

      expect((await days.find('TestLeagueId', '2026-12-08', 'spicy'))?.toSnapshot()).toEqual(
        saved.toSnapshot(),
      );
    });

    it('should give the days between two days in order, classic first, and delete those before a day', async () => {
      const { leagues, days } = await create();
      await leagues.save(league());
      for (const day of ['2026-12-09', '2026-12-07', '2026-12-08']) {
        await days.save(leagueDay('TestLeagueId', day));
      }
      await days.save(leagueDay('TestLeagueId', '2026-12-08', 'classic'));

      expect(
        (await days.findBetween('TestLeagueId', '2026-12-08', '2026-12-09')).map(
          ({ day, ambience }) => [day, ambience],
        ),
      ).toEqual([
        ['2026-12-08', 'classic'],
        ['2026-12-08', 'spicy'],
        ['2026-12-09', 'spicy'],
      ]);

      await days.deleteBefore('TestLeagueId', '2026-12-09');

      expect(
        (await days.findBetween('TestLeagueId', '2026-12-01', '2026-12-31')).map(({ day }) => day),
      ).toEqual(['2026-12-09']);
    });
  });
}
