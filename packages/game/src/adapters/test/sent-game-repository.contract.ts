import { describe, expect, it } from 'vitest';
import type { DilemmaPlayQueries } from '../../application/ports/dilemma-play-queries.port.ts';
import type { SentGameRepository } from '../../application/ports/sent-game-repository.port.ts';
import { SentGame } from '../../domain/entities/sent-game.ts';
import { FixedRandomness } from '../../domain/test/support/fixed-randomness.ts';
import { playSettingsOf } from '../../domain/vos/ambience.vo.ts';
import { AvatarVO } from '@thelever-app/avatar';

/** With milliseconds, so a repository that rounds times fails. */
const SENT_AT = new Date('2026-12-02T15:00:00.123Z');
const LATER = new Date('2026-12-02T16:00:00.456Z');
const HOUR = 60 * 60 * 1000;

/** Two different seals, so a repository that mixes them up fails. */
const ANA_SEAL = {
  gameConsentVersion: 'TestGameConsentVersion2',
  researchConsentVersion: 'TestResearchConsentVersion1',
  commercialLicenceConsentVersion: 'TestCommercialLicenceConsentVersion1',
  underEighteen: false,
  objectsToAnalytics: false,
};
const LUIS_SEAL = {
  ...ANA_SEAL,
  gameConsentVersion: 'TestGameConsentVersion1',
  objectsToAnalytics: true,
};

/**
 * Ana sends a game of No filter of three dilemmas, the second with the gap, to Luis, Marta and
 * Pablo, with a deadline of 1 week; not the defaults, so a repository that loses them fails.
 */
export function sentGame(id = 'TestSentGameId'): SentGame {
  return SentGame.send(
    {
      id,
      sender: {
        nickname: 'Ana',
        avatar: new AvatarVO('face-03', 'hair-03', 'coral'),
        identity: `TestAnaIdentity${id}`,
        underEighteen: false,
      },
      memberNicknames: ['Luis', 'Marta', 'Pablo'],
      settings: {
        ambience: 'spicy-no-filter',
        play: playSettingsOf('spicy-no-filter', {
          dilemmaLanguage: 'ca',
          newDilemmas: false,
        }).toSnapshot(),
        deadlineHours: 168,
        deadlineText: 'mañana a las 16:00',
        name: 'Cena del viernes',
        predictions: 'everyone',
      },
      dilemmas: ['TestDilemma1', 'TestDilemma2', 'TestDilemma3'].map((dilemmaId, index) => ({
        dilemmaId,
        version: index + 1,
        optionIds: ['TestPull', 'TestWait', 'TestRun'],
        hasGap: index === 1,
        fixedOrder: index === 2,
      })),
      at: SENT_AT,
      memberIds: [`${id}Ana`, `${id}Luis`, `${id}Marta`, `${id}Pablo`],
    },
    new FixedRandomness(2, 1),
  );
}

/**
 * What every SentGameRepository must do, in memory or in PostgreSQL (ADR 0002). `create` returns a
 * repository with no sent games.
 */
export function describeSentGameRepositoryContract(
  name: string,
  create: () => Promise<{ sentGames: SentGameRepository; plays: DilemmaPlayQueries }>,
): void {
  describe(`${name} (SentGameRepository contract)`, () => {
    it('gives back how many each member predicts', async () => {
      const { sentGames: repository } = await create();
      const game = SentGame.send(
        {
          id: 'TestThreePerDilemmaId',
          sender: {
            nickname: 'Ana',
            avatar: new AvatarVO('face-03', 'hair-03', 'coral'),
            identity: 'TestAnaIdentityThree',
            underEighteen: false,
          },
          memberNicknames: ['Luis', 'Marta', 'Pablo'],
          settings: {
            ambience: 'classic',
            play: playSettingsOf('classic', {
              dilemmaLanguage: 'es',
              newDilemmas: true,
            }).toSnapshot(),
            deadlineHours: 72,
            deadlineText: 'hoy a las 23:00',
            name: null,
            predictions: 'three-per-dilemma',
          },
          dilemmas: [
            {
              dilemmaId: 'TestDilemma1',
              version: 1,
              optionIds: ['TestPull', 'TestWait'],
              hasGap: false,
              fixedOrder: true,
            },
          ],
          at: SENT_AT,
          memberIds: ['ThreeAna', 'ThreeLuis', 'ThreeMarta', 'ThreePablo'],
        },
        new FixedRandomness(0),
      );

      await repository.save(game);

      expect((await repository.findById('TestThreePerDilemmaId'))?.settings.predictions).toBe(
        'three-per-dilemma',
      );
    });

    it('gives back a sent game as it was saved, with its members, answers, reports, who sits out and closing', async () => {
      const { sentGames: repository } = await create();
      const game = sentGame();
      const [ana, luis] = game.members.map(({ id }) => id) as [string, string];
      game.claim(luis, 'TestLuisIdentity', false, new AvatarVO('face-07', 'hair-07', 'coral'));
      game.answer(
        ana,
        'TestDilemma1',
        { vote: 'TestWait', ready: true, language: 'ca' },
        ANA_SEAL,
        LATER,
      );
      game.answer(
        luis,
        'TestDilemma1',
        {
          vote: 'TestRun',
          ready: true,
          distributionPrediction: [
            { optionId: 'TestPull', share: 20 },
            { optionId: 'TestWait', share: 30 },
            { optionId: 'TestRun', share: 50 },
          ],
        },
        LUIS_SEAL,
        LATER,
      );
      game.recordReport(luis, 'TestDilemma2', true);
      game.skip(luis, 'TestDilemma2', LATER);
      game.recordReport(ana, 'TestDilemma3', false);
      game.sitOut(ana, LATER);
      game.stopWaitingFor(ana, game.members[2]!.id, LATER);
      game.closeIfDeadlineEnded(new Date(SENT_AT.getTime() + 168 * HOUR));

      await repository.save(game);

      expect((await repository.findById(game.id))?.toSnapshot()).toEqual(game.toSnapshot());
    });

    it('keeps what changes when saved again, and nothing of before', async () => {
      const { sentGames: repository } = await create();
      const game = sentGame();
      const [ana] = game.members.map(({ id }) => id) as [string];
      game.answer(ana, 'TestDilemma1', { vote: 'TestPull', ready: true }, ANA_SEAL, LATER);
      await repository.save(game);
      game.answer(ana, 'TestDilemma1', { vote: 'TestRun', ready: true }, ANA_SEAL, LATER);
      game.forget(`TestAnaIdentityTestSentGameId`);

      await repository.save(game);

      expect((await repository.findById(game.id))?.toSnapshot()).toEqual(game.toSnapshot());
    });

    it('keeps what it played of each dilemma once closed, which outlives it', async () => {
      const { sentGames, plays } = await create();
      const game = sentGame();
      const [ana, luis] = game.members.map(({ id }) => id) as [string, string];
      game.answer(ana, 'TestDilemma1', { vote: 'TestPull', ready: true }, ANA_SEAL, LATER);
      game.answer(luis, 'TestDilemma1', { vote: 'TestRun', ready: true }, LUIS_SEAL, LATER);
      await sentGames.save(game);
      expect(await plays.answersOf([{ dilemmaId: 'TestDilemma1' }])).toEqual([]);
      game.closeIfDeadlineEnded(new Date(SENT_AT.getTime() + 168 * HOUR));

      await sentGames.save(game);
      await sentGames.delete(game.id);

      expect(await plays.countsOf([{ dilemmaId: 'TestDilemma1', version: 1 }])).toEqual({
        games: 1,
        answers: 2,
        reactions: [],
        currentAnswers: [0, 2],
      });
      expect(
        await plays.answersOf([{ dilemmaId: 'TestDilemma1' }, { dilemmaId: 'TestDilemma2' }]),
      ).toEqual([{ dilemmaId: 'TestDilemma1', answers: 2 }]);
    });

    it('finds nothing for an id it does not have', async () => {
      expect(await (await create()).sentGames.findById('TestMissing')).toBeUndefined();
    });

    it('finds the sent games where a member was claimed with an identity', async () => {
      const { sentGames: repository } = await create();
      const one = sentGame('TestOne');
      const other = sentGame('TestOther');
      one.claim(one.members[1]!.id, 'TestLuisIdentity', false);
      await repository.save(one);
      await repository.save(other);

      expect(await repository.findIdsWith('TestLuisIdentity')).toEqual(['TestOne']);
      expect(await repository.findIdsWith('TestAnaIdentityTestOther')).toEqual(['TestOther']);
    });

    it('keeps for whom each nickname is, and finds the game with them until someone else claims it', async () => {
      const { sentGames: repository } = await create();
      const game = SentGame.sendToRoom(
        {
          id: 'TestForTomorrowId',
          members: ['Ana', 'Luis', 'Marta'].map((nickname) => ({
            id: `Tomorrow${nickname}`,
            identity: `Test${nickname}Playing`,
            nickname,
            avatar: new AvatarVO('face-03', 'hair-03', 'coral'),
          })),
          settings: {
            ambience: 'classic',
            play: playSettingsOf(
              'classic',
              { dilemmaLanguage: 'es', newDilemmas: true },
              5,
            ).toSnapshot(),
            deadlineHours: 24,
            deadlineText: 'mañana a las 23:40',
            name: null,
            predictions: 'everyone',
          },
          dilemmas: [
            {
              dilemmaId: 'TestDilemma1',
              version: 1,
              optionIds: ['TestPull', 'TestWait'],
              hasGap: false,
              fixedOrder: true,
            },
          ],
          at: SENT_AT,
        },
        new FixedRandomness(),
      );
      await repository.save(game);

      const found = await repository.findById(game.id);
      expect(found?.toSnapshot()).toEqual(game.toSnapshot());
      expect(await repository.findIdsWith('TestAnaPlaying')).toEqual([game.id]);
      expect(await repository.findIdsWith('TestLuisPlaying')).toEqual([game.id]);

      game.claim('TomorrowLuis', 'TestOtherPhone', false);
      await repository.save(game);
      expect(await repository.findIdsWith('TestLuisPlaying')).toEqual([]);
      expect(await repository.findIdsWith('TestOtherPhone')).toEqual([game.id]);
    });

    it('finds those whose deadline ended and are not recorded as closed, then those due for deletion', async () => {
      const { sentGames: repository } = await create();
      const game = sentGame();
      await repository.save(game);
      const deadline = new Date(SENT_AT.getTime() + 168 * HOUR);

      expect(await repository.findIdsDueToClose(new Date(deadline.getTime() - 1))).toEqual([]);
      expect(await repository.findIdsDueToClose(deadline)).toEqual([game.id]);

      game.closeIfDeadlineEnded(deadline);
      await repository.save(game);
      const dayAfter = new Date(deadline.getTime() + 24 * HOUR);

      expect(await repository.findIdsDueToClose(dayAfter)).toEqual([]);
      expect(await repository.findIdsDueForDeletion(new Date(dayAfter.getTime() - 1))).toEqual([]);
      expect(await repository.findIdsDueForDeletion(dayAfter)).toEqual([game.id]);
    });

    it('deletes a sent game with everything it holds', async () => {
      const { sentGames: repository } = await create();
      const game = sentGame();
      const [ana] = game.members.map(({ id }) => id) as [string];
      game.answer(ana, 'TestDilemma1', { vote: 'TestPull', ready: true }, ANA_SEAL, LATER);
      await repository.save(game);

      await repository.delete(game.id);

      expect(await repository.findById(game.id)).toBeUndefined();
      expect(await repository.findIdsWith('TestAnaIdentityTestSentGameId')).toEqual([]);
    });
  });
}
