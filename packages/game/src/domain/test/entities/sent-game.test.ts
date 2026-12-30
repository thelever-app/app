import { describe, expect, it } from 'vitest';
import type { GameDilemma } from '../../entities/game.ts';
import { SentGame, type SentGameSettings } from '../../entities/sent-game.ts';
import { AdultsOnlySentGameError } from '../../errors/adults-only-sent-game.error.ts';
import { AlreadyAMemberError } from '../../errors/already-a-member.error.ts';
import { AnswerIncompleteError } from '../../errors/answer-incomplete.error.ts';
import { DilemmaNotReportedAsOffensiveError } from '../../errors/dilemma-not-reported-as-offensive.error.ts';
import { DilemmaOutOfOrderError } from '../../errors/dilemma-out-of-order.error.ts';
import { DuplicateNicknameError } from '../../errors/duplicate-nickname.error.ts';
import { InvalidDeadlineError } from '../../errors/invalid-deadline.error.ts';
import { InvalidRoomSettingError } from '../../errors/invalid-room-setting.error.ts';
import { MemberClaimedError } from '../../errors/member-claimed.error.ts';
import { InvalidGameNameError } from '../../errors/invalid-game-name.error.ts';
import { NicknameInPlayError } from '../../errors/nickname-in-play.error.ts';
import { CannotStopWaitingError } from '../../errors/cannot-stop-waiting.error.ts';
import { ClosesTheSentGameError } from '../../errors/closes-the-sent-game.error.ts';
import { SomeoneElseAnsweredError } from '../../errors/someone-else-answered.error.ts';
import { NotTheSenderError } from '../../errors/not-the-sender.error.ts';
import { NothingLeftToPlayError } from '../../errors/nothing-left-to-play.error.ts';
import { SittingOutError } from '../../errors/sitting-out.error.ts';
import { NotEnoughPlayersError } from '../../errors/not-enough-players.error.ts';
import { SentGameClosedError } from '../../errors/sent-game-closed.error.ts';
import { SentGameNotClosedError } from '../../errors/sent-game-not-closed.error.ts';
import { TooManyMembersError } from '../../errors/too-many-members.error.ts';
import { playSettingsOf } from '../../vos/ambience.vo.ts';
import { AvatarVO } from '@thelever-app/avatar';
import { KeepOrderRandomness } from '../support/keep-order-randomness.ts';

const SEAL = {
  gameConsentVersion: 'TestGameConsentVersion',
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};
const SENT_AT = new Date('2026-12-02T15:00:00Z');
const LATER = new Date('2026-12-02T18:00:00Z');
const AFTER_THE_DEADLINE = new Date('2026-12-03T15:00:00Z');
const ANA_AVATAR = new AvatarVO('face-01', 'hair-01', 'turquoise');

function settings(
  ambience: 'classic' | 'classic-no-filter' | 'spicy' | 'spicy-no-filter' = 'classic',
  deadlineHours: SentGameSettings['deadlineHours'] = 24,
  predictions: SentGameSettings['predictions'] = 'everyone',
): SentGameSettings {
  return {
    ambience,
    play: playSettingsOf(ambience, { dilemmaLanguage: 'es', newDilemmas: true }).toSnapshot(),
    deadlineHours,
    deadlineText: 'mañana a las 16:00',
    name: null,
    predictions,
  };
}

function dilemmas(count = 2, withGap: readonly number[] = []): GameDilemma[] {
  return Array.from({ length: count }, (_, index) => ({
    dilemmaId: `TestDilemma${index + 1}`,
    version: 1,
    optionIds: ['TestPull', 'TestWait'],
    hasGap: withGap.includes(index),
    fixedOrder: true,
  }));
}

/** Ana sends a game to Luis, Marta and Pablo; only Ana has claimed hers. */
function sentGame({
  ambience = 'classic',
  others = ['Luis', 'Marta', 'Pablo'],
  count = 2,
  withGap = [],
  underEighteen = false,
  predictions = 'everyone',
}: {
  readonly ambience?: 'classic' | 'classic-no-filter' | 'spicy' | 'spicy-no-filter';
  readonly others?: readonly string[];
  readonly count?: number;
  readonly withGap?: readonly number[];
  readonly underEighteen?: boolean;
  readonly predictions?: SentGameSettings['predictions'];
} = {}): SentGame {
  return SentGame.send(
    {
      id: 'TestSentGameId',
      sender: {
        nickname: 'Ana',
        avatar: ANA_AVATAR,
        identity: 'TestAnaIdentity',
        underEighteen,
      },
      memberNicknames: others,
      settings: settings(ambience, 24, predictions),
      dilemmas: dilemmas(count, withGap),
      at: SENT_AT,
      memberIds: ['Ana', ...others],
    },
    new KeepOrderRandomness(),
  );
}

/** Every member but Ana claims their nickname. */
function everyoneClaims(game: SentGame): void {
  for (const { id, identity } of game.members) {
    if (identity === null) game.claim(id, `Test${id}Identity`, false);
  }
}

/** In a nominal game, the member votes and predicts that everyone else pulls. */
function answerNominal(game: SentGame, memberId: string, dilemmaId: string, vote = 'TestPull') {
  game.answer(
    memberId,
    dilemmaId,
    {
      vote: game.personInTheGap(dilemmaId) === memberId ? null : vote,
      votePredictions: game
        .playersToPredictBy(memberId, dilemmaId)
        .map((playerId) => ({ playerId, vote: 'TestPull' })),
    },
    SEAL,
    LATER,
  );
}

function finishNominal(game: SentGame, memberId: string, vote = 'TestPull'): void {
  for (const { dilemmaId } of game.dilemmas) answerNominal(game, memberId, dilemmaId, vote);
}

describe('A sent game', () => {
  describe('when the sender sends it', () => {
    it('has the sender and the others as members, in their order, the sender claimed', () => {
      const game = sentGame();

      expect(game.members.map(({ nickname }) => nickname)).toEqual([
        'Ana',
        'Luis',
        'Marta',
        'Pablo',
      ]);
      expect(game.memberOf('TestAnaIdentity')?.id).toBe('Ana');
      expect(game.members.filter(({ identity }) => identity !== null)).toHaveLength(1);
    });

    it('keeps the avatar of the sender and gives every other member one nobody else has', () => {
      const game = sentGame();
      const avatars = game.members.map(({ avatar }) => `${avatar.face}/${avatar.color}`);

      expect(avatars[0]).toBe('face-01/turquoise');
      expect(new Set(avatars).size).toBe(4);
    });

    it('closes when its deadline ends', () => {
      expect(sentGame().deadlineAt).toEqual(AFTER_THE_DEADLINE);
    });

    it('lasts 24 hours, 3 days or 1 week only', () => {
      expect(() =>
        SentGame.send(
          {
            id: 'TestSentGameId',
            sender: {
              nickname: 'Ana',
              avatar: ANA_AVATAR,
              identity: 'TestAnaIdentity',
              underEighteen: false,
            },
            memberNicknames: ['Luis'],
            settings: { ...settings(), deadlineHours: 8 as 24 },
            dilemmas: dilemmas(),
            at: SENT_AT,
            memberIds: ['Ana', 'Luis'],
          },
          new KeepOrderRandomness(),
        ),
      ).toThrow(InvalidDeadlineError);
    });

    it('needs someone else, and 3 people to be anonymous', () => {
      expect(() => sentGame({ others: [] })).toThrow(NotEnoughPlayersError);
      expect(() => sentGame({ ambience: 'spicy-no-filter', others: ['Luis'] })).toThrow(
        NotEnoughPlayersError,
      );
      expect(() => sentGame({ ambience: 'classic-no-filter', others: ['Luis'] })).toThrow(
        NotEnoughPlayersError,
      );
      expect(sentGame({ ambience: 'spicy-no-filter', others: ['Luis', 'Marta'] }).variant).toBe(
        'anonymous',
      );
    });

    it('never has two members with the same nickname, without counting case or accents', () => {
      expect(() => sentGame({ others: ['Luis', 'luís'] })).toThrow(DuplicateNicknameError);
      expect(() => sentGame({ others: [' ana '] })).toThrow(DuplicateNicknameError);
    });

    it('has at most 50 members', () => {
      const others = Array.from({ length: 50 }, (_, index) => `Test${index}`);

      expect(() => sentGame({ others })).toThrow(TooManyMembersError);
      expect(sentGame({ others: others.slice(0, 49) }).members).toHaveLength(50);
    });

    it('has no dilemmas for adults if the sender is under 18', () => {
      expect(() => sentGame({ ambience: 'spicy', underEighteen: true })).toThrow(
        AdultsOnlySentGameError,
      );
      expect(() => sentGame({ underEighteen: true })).not.toThrow();
      expect(() => sentGame({ ambience: 'classic-no-filter', underEighteen: true })).not.toThrow();
    });

    it('has no new round, as it has no lobby', () => {
      const { play } = settings();
      expect(() =>
        SentGame.send(
          {
            id: 'TestSentGameId',
            sender: {
              nickname: 'Ana',
              avatar: ANA_AVATAR,
              identity: 'TestAnaIdentity',
              underEighteen: false,
            },
            memberNicknames: ['Luis'],
            settings: {
              ...settings(),
              play: {
                ...play,
                rounds: [{ id: 1, origin: 'new' }] as unknown as typeof play.rounds,
              },
            },
            dilemmas: dilemmas(),
            at: SENT_AT,
            memberIds: ['Ana', 'Luis'],
          },
          new KeepOrderRandomness(),
        ),
      ).toThrow(InvalidRoomSettingError);
    });

    it('plays the dilemmas with the gap from 3 members, or 4 if anonymous', () => {
      expect(SentGame.playsTheGap('nominal', 2)).toBe(false);
      expect(SentGame.playsTheGap('nominal', 3)).toBe(true);
      expect(SentGame.playsTheGap('anonymous', 3)).toBe(false);
      expect(SentGame.playsTheGap('anonymous', 4)).toBe(true);
    });
  });

  describe('with its predictions', () => {
    it('predicts everyone up to 6 members and 3 per dilemma from 7 unless the sender sets otherwise', () => {
      expect(SentGame.defaultPredictions('nominal', 6)).toBe('everyone');
      expect(SentGame.defaultPredictions('nominal', 7)).toBe('three-per-dilemma');
      expect(SentGame.defaultPredictions('anonymous', 7)).toBe('everyone');
    });

    it('predicts 3 per dilemma only when nominal', () => {
      expect(() =>
        SentGame.ensureCanBeSent({
          sender: { nickname: 'Ana', underEighteen: false },
          memberNicknames: ['Luis', 'Marta'],
          settings: settings('spicy-no-filter', 24, 'three-per-dilemma'),
        }),
      ).toThrow(InvalidRoomSettingError);
    });

    it('keeps how many each one predicts through its snapshot', () => {
      const game = sentGame({ predictions: 'three-per-dilemma' });

      expect(SentGame.restore(game.toSnapshot()).settings.predictions).toBe('three-per-dilemma');
    });
  });

  describe('when someone claims a nickname', () => {
    it('ties the member to their device', () => {
      const game = sentGame();

      game.claim('Luis', 'TestLuisIdentity', false);

      expect(game.memberOf('TestLuisIdentity')?.nickname).toBe('Luis');
    });

    it('takes the avatar the device chose, or keeps the one the member had', () => {
      const game = sentGame();
      const martaAvatar = game.members.find(({ id }) => id === 'Marta')!.avatar;

      game.claim('Luis', 'TestLuisIdentity', false, new AvatarVO('face-07', 'hair-07', 'coral'));
      game.claim('Marta', 'TestMartaIdentity', false);

      expect(game.memberOf('TestLuisIdentity')?.avatar).toEqual({
        face: 'face-07',
        hair: 'hair-07',
        color: 'coral',
      });
      expect(game.memberOf('TestMartaIdentity')?.avatar).toEqual(martaAvatar);
    });

    it('cannot claim one already claimed, nor a second one', () => {
      const game = sentGame();
      game.claim('Luis', 'TestLuisIdentity', false);

      expect(() => game.claim('Luis', 'TestOtherIdentity', false)).toThrow(MemberClaimedError);
      expect(() => game.claim('Marta', 'TestLuisIdentity', false)).toThrow(AlreadyAMemberError);
    });

    it('cannot claim one in a game for adults if under 18', () => {
      const game = sentGame({ ambience: 'spicy' });

      expect(() => game.claim('Luis', 'TestLuisIdentity', true)).toThrow(AdultsOnlySentGameError);
    });

    it('can still claim one once it has closed, to see its result', () => {
      const game = sentGame();

      game.claim('Pablo', 'TestPabloIdentity', false);

      expect(game.isClosedAt(AFTER_THE_DEADLINE)).toBe(true);
      expect(game.memberOf('TestPabloIdentity')?.id).toBe('Pablo');
    });
  });

  describe('when a member answers', () => {
    it('predicts every other member, also who has not opened the link', () => {
      const game = sentGame();

      expect(game.playersToPredictBy('Ana', 'TestDilemma1')).toEqual(['Luis', 'Marta', 'Pablo']);
    });

    it('predicts 3 others in each dilemma, spread across the game, when it predicts 3 per dilemma', () => {
      const others = ['Luis', 'Marta', 'Pablo', 'Sara', 'Hugo', 'Lola', 'Iker'];
      const game = sentGame({ others, count: 5, predictions: 'three-per-dilemma' });

      const times = new Map<string, number>();
      for (const { dilemmaId } of game.dilemmas) {
        const predicted = game.playersToPredictBy('Luis', dilemmaId);
        expect(predicted).toHaveLength(3);
        for (const other of predicted) times.set(other, (times.get(other) ?? 0) + 1);
      }
      expect([...times.values()].every((count) => count === 2 || count === 3)).toBe(true);
      expect(times.size).toBe(7);
    });

    it('takes an answer with the predictions of the 3 it gives', () => {
      const others = ['Luis', 'Marta', 'Pablo', 'Sara', 'Hugo', 'Lola', 'Iker'];
      const game = sentGame({ others, count: 5, predictions: 'three-per-dilemma' });

      answerNominal(game, 'Ana', 'TestDilemma1');

      expect(game.nextPositionOf('Ana')).toBe(1);
    });

    it('answers the dilemmas in their order and goes on with the next one', () => {
      const game = sentGame();

      expect(() => answerNominal(game, 'Ana', 'TestDilemma2')).toThrow(DilemmaOutOfOrderError);
      answerNominal(game, 'Ana', 'TestDilemma1');

      expect(game.nextPositionOf('Ana')).toBe(1);
    });

    it('needs a complete answer, with every prediction', () => {
      const game = sentGame();

      expect(() =>
        game.answer('Ana', 'TestDilemma1', { vote: 'TestPull', votePredictions: [] }, SEAL, LATER),
      ).toThrow(AnswerIncompleteError);
    });

    it('keeps no time of response, as there is no start in common', () => {
      const game = sentGame();

      answerNominal(game, 'Ana', 'TestDilemma1');

      expect(game.answersOf('Ana')[0]?.responseTimeMs).toBeNull();
    });

    it('may change an answer until it closes', () => {
      const game = sentGame();
      finishNominal(game, 'Ana');

      answerNominal(game, 'Ana', 'TestDilemma1', 'TestWait');

      expect(game.answersOf('Ana')[0]?.vote).toBe('TestWait');
      expect(() =>
        game.answer('Ana', 'TestDilemma1', { vote: 'TestPull' }, SEAL, AFTER_THE_DEADLINE),
      ).toThrow(SentGameClosedError);
    });

    it('skips a dilemma only after reporting it as offensive, and goes on', () => {
      const game = sentGame();

      expect(() => game.skip('Ana', 'TestDilemma1', LATER)).toThrow(
        DilemmaNotReportedAsOffensiveError,
      );
      game.recordReport('Ana', 'TestDilemma1', true);
      game.skip('Ana', 'TestDilemma1', LATER);

      expect(game.nextPositionOf('Ana')).toBe(1);
    });

    it('counts the dilemmas the member has neither answered nor skipped', () => {
      const game = sentGame();
      const count = game.dilemmas.length;

      answerNominal(game, 'Ana', 'TestDilemma1');
      game.recordReport('Ana', 'TestDilemma2', true);
      game.skip('Ana', 'TestDilemma2', LATER);

      expect(game.dilemmasLeftOf('Ana')).toBe(count - 2);
      expect(game.dilemmasLeftOf('Luis')).toBe(count);
    });

    it('tells who is missing until everyone has finished', () => {
      const game = sentGame();
      everyoneClaims(game);
      finishNominal(game, 'Ana');
      finishNominal(game, 'Luis');

      expect(game.missingMemberIds).toEqual(['Marta', 'Pablo']);
    });

    it('records a report also once closed, as Moderation must hear of it from the result', () => {
      const game = sentGame();
      game.closeIfDeadlineEnded(AFTER_THE_DEADLINE);

      game.recordReport('Ana', 'TestDilemma1', true);

      expect(game.reportsOf('Ana')).toEqual([{ dilemmaId: 'TestDilemma1', offensive: true }]);
      expect(() => game.skip('Ana', 'TestDilemma1', AFTER_THE_DEADLINE)).toThrow(
        SentGameClosedError,
      );
    });
  });

  describe('when a member leaves', () => {
    it('lets go of a nickname nobody played with, which is free again with the avatar it was sent with', () => {
      const game = sentGame();
      const sent = game.members.find(({ id }) => id === 'Luis')!.avatar;
      game.claim('Luis', 'TestLuisIdentity', false, new AvatarVO('face-07', 'hair-07', 'coral'));
      game.recordReport('Luis', 'TestDilemma1', false);

      game.letGoOfNickname('Luis', LATER);

      expect(game.memberOf('TestLuisIdentity')).toBeNull();
      expect(game.members.find(({ id }) => id === 'Luis')?.identity).toBeNull();
      expect(game.reportsOf('Luis')).toEqual([]);
      expect(game.members.find(({ id }) => id === 'Luis')?.avatar).toEqual(sent);
      game.claim('Luis', 'TestOtherIdentity', false);
    });

    it('keeps the nickname of the sender, and of whoever answered or skipped a dilemma', () => {
      const game = sentGame();
      everyoneClaims(game);
      answerNominal(game, 'Luis', 'TestDilemma1');
      game.recordReport('Marta', 'TestDilemma1', true);
      game.skip('Marta', 'TestDilemma1', LATER);

      expect(() => game.letGoOfNickname('Ana', LATER)).toThrow(NicknameInPlayError);
      expect(() => game.letGoOfNickname('Luis', LATER)).toThrow(NicknameInPlayError);
      expect(() => game.letGoOfNickname('Marta', LATER)).toThrow(NicknameInPlayError);
      expect(() => game.letGoOfNickname('Pablo', AFTER_THE_DEADLINE)).toThrow(SentGameClosedError);
    });

    it('stops waiting for a member who sits out, whose dilemmas left count as did not vote', () => {
      const game = sentGame();
      everyoneClaims(game);
      for (const memberId of ['Ana', 'Marta', 'Pablo']) finishNominal(game, memberId);
      answerNominal(game, 'Luis', 'TestDilemma1');

      game.sitOut('Luis', LATER);

      expect(game.missingMemberIds).toEqual([]);
      expect(game.closing).toEqual({ at: LATER, by: 'everyone' });
      expect(game.didNotVoteOf('Luis', LATER).map(({ dilemmaId }) => dilemmaId)).toEqual(
        game.dilemmas.slice(1).map(({ dilemmaId }) => dilemmaId),
      );
    });

    it('lets who sits out play again where they left it, while it is open', () => {
      const game = sentGame();
      answerNominal(game, 'Ana', 'TestDilemma1');
      game.sitOut('Ana', LATER);

      expect(game.isSittingOut('Ana')).toBe(true);
      expect(() => answerNominal(game, 'Ana', 'TestDilemma2')).toThrow(SittingOutError);
      game.recordReport('Ana', 'TestDilemma2', true);
      expect(() => game.skip('Ana', 'TestDilemma2', LATER)).toThrow(SittingOutError);
      game.playAgain('Ana', LATER);

      expect(game.isSittingOut('Ana')).toBe(false);
      expect(game.missingMemberIds).toContain('Ana');
      expect(game.nextPositionOf('Ana')).toBe(1);
      game.sitOut('Ana', LATER);
      expect(() => game.playAgain('Ana', AFTER_THE_DEADLINE)).toThrow(SentGameClosedError);
    });

    it('has nothing to sit out once the member finished', () => {
      const game = sentGame();
      finishNominal(game, 'Ana');

      expect(() => game.sitOut('Ana', LATER)).toThrow(NothingLeftToPlayError);
    });
  });

  describe('when the sender manages it', () => {
    it('keeps the name the sender gave it, of at most 40 characters', () => {
      const named = (name: string) =>
        SentGame.send(
          {
            id: 'TestSentGameId',
            sender: {
              nickname: 'Ana',
              avatar: ANA_AVATAR,
              identity: 'TestAnaIdentity',
              underEighteen: false,
            },
            memberNicknames: ['Luis'],
            settings: { ...settings(), name },
            dilemmas: dilemmas(),
            at: SENT_AT,
            memberIds: ['Ana', 'Luis'],
          },
          new KeepOrderRandomness(),
        );

      expect(named('Cena del viernes').settings.name).toBe('Cena del viernes');
      expect(() => named('x'.repeat(41))).toThrow(InvalidGameNameError);
      expect(() => named('  ')).toThrow(InvalidGameNameError);
    });

    it('lets only the sender stop waiting for a member still missing, who keeps what they answered', () => {
      const game = sentGame();
      everyoneClaims(game);
      answerNominal(game, 'Luis', 'TestDilemma1');
      finishNominal(game, 'Pablo');

      expect(() => game.stopWaitingFor('Marta', 'Luis', LATER)).toThrow(NotTheSenderError);
      expect(() => game.stopWaitingFor('Ana', 'Ana', LATER)).toThrow(CannotStopWaitingError);
      expect(() => game.stopWaitingFor('Ana', 'Pablo', LATER)).toThrow(CannotStopWaitingError);
      game.stopWaitingFor('Ana', 'Luis', LATER);

      expect(game.hasStoppedWaitingFor('Luis')).toBe(true);
      expect(game.isSittingOut('Luis')).toBe(true);
      expect(game.missingMemberIds).toEqual(['Ana', 'Marta']);
      expect(game.answersOf('Luis')).toHaveLength(1);
      expect(() => answerNominal(game, 'Luis', 'TestDilemma2')).toThrow(SittingOutError);
    });

    it('waits again for the member the sender stopped waiting for once they play again', () => {
      const game = sentGame();
      everyoneClaims(game);
      answerNominal(game, 'Luis', 'TestDilemma1');
      game.stopWaitingFor('Ana', 'Luis', LATER);

      game.playAgain('Luis', LATER);

      expect(game.hasStoppedWaitingFor('Luis')).toBe(false);
      expect(game.missingMemberIds).toContain('Luis');
      expect(game.nextPositionOf('Luis')).toBe(1);
    });

    it('lets only the sender wait again for a member they stopped waiting for', () => {
      const game = sentGame();
      everyoneClaims(game);
      game.stopWaitingFor('Ana', 'Luis', LATER);

      expect(() => game.waitAgainFor('Marta', 'Luis', LATER)).toThrow(NotTheSenderError);
      game.waitAgainFor('Ana', 'Luis', LATER);

      expect(game.hasStoppedWaitingFor('Luis')).toBe(false);
      expect(game.missingMemberIds).toContain('Luis');
      expect(() => game.waitAgainFor('Ana', 'Luis', AFTER_THE_DEADLINE)).toThrow(
        SentGameClosedError,
      );
    });

    it('does not wait again for a member who said they will not play', () => {
      const game = sentGame();
      everyoneClaims(game);
      game.sitOut('Luis', LATER);
      game.stopWaitingFor('Ana', 'Marta', LATER);
      game.sitOut('Marta', LATER);

      game.waitAgainFor('Ana', 'Luis', LATER);
      game.waitAgainFor('Ana', 'Marta', LATER);

      expect(game.missingMemberIds).toEqual(['Ana', 'Pablo']);
    });

    it('closes once the sender stops waiting for the last member missing, only if they know it does', () => {
      const game = sentGame();
      everyoneClaims(game);
      for (const memberId of ['Ana', 'Marta', 'Pablo']) finishNominal(game, memberId);

      expect(() => game.stopWaitingFor('Ana', 'Luis', LATER)).toThrow(ClosesTheSentGameError);
      expect(game.closing).toBeNull();
      expect(game.missingMemberIds).toEqual(['Luis']);
      game.stopWaitingFor('Ana', 'Luis', LATER, { closing: true });

      expect(game.closing).toEqual({ at: LATER, by: 'everyone' });
    });

    it('can be deleted only by the sender, while it is open and nobody else has answered', () => {
      const game = sentGame();
      everyoneClaims(game);
      finishNominal(game, 'Ana');

      expect(game.canBeDeletedBy('Ana', LATER)).toBe(true);
      expect(() => game.ensureCanBeDeletedBy('Ana', LATER)).not.toThrow();
      expect(game.canBeDeletedBy('Luis', LATER)).toBe(false);
      expect(() => game.ensureCanBeDeletedBy('Luis', LATER)).toThrow(NotTheSenderError);
      expect(game.canBeDeletedBy('Ana', AFTER_THE_DEADLINE)).toBe(false);
      expect(() => game.ensureCanBeDeletedBy('Ana', AFTER_THE_DEADLINE)).toThrow(
        SentGameClosedError,
      );
    });

    it('can no longer be deleted once someone else answered or skipped a dilemma', () => {
      const answered = sentGame();
      everyoneClaims(answered);
      answerNominal(answered, 'Luis', 'TestDilemma1');
      const skipped = sentGame();
      everyoneClaims(skipped);
      skipped.recordReport('Marta', 'TestDilemma1', true);
      skipped.skip('Marta', 'TestDilemma1', LATER);

      for (const game of [answered, skipped]) {
        expect(game.canBeDeletedBy('Ana', LATER)).toBe(false);
        expect(() => game.ensureCanBeDeletedBy('Ana', LATER)).toThrow(SomeoneElseAnsweredError);
      }
    });

    it('lets only the sender close it now, for everyone', () => {
      const game = sentGame();

      expect(() => game.closeNow('Luis', LATER)).toThrow(NotTheSenderError);
      game.closeNow('Ana', LATER);

      expect(game.closing).toEqual({ at: LATER, by: 'sender' });
      expect(game.isClosedAt(LATER)).toBe(true);
      expect(() => game.closeNow('Ana', LATER)).toThrow(SentGameClosedError);
    });
  });

  describe('when it closes', () => {
    it('closes once every member has finished, with when and why', () => {
      const game = sentGame();
      everyoneClaims(game);
      for (const memberId of ['Ana', 'Luis', 'Marta', 'Pablo']) finishNominal(game, memberId);

      expect(game.closing).toEqual({ at: LATER, by: 'everyone' });
      expect(game.isClosedAt(LATER)).toBe(true);
    });

    it('closes when its deadline ends, which is recorded once', () => {
      const game = sentGame();

      expect(game.isClosedAt(LATER)).toBe(false);
      expect(game.closeIfDeadlineEnded(LATER)).toBe(false);
      expect(game.closeIfDeadlineEnded(AFTER_THE_DEADLINE)).toBe(true);
      expect(game.closeIfDeadlineEnded(AFTER_THE_DEADLINE)).toBe(false);
      expect(game.closing).toEqual({ at: AFTER_THE_DEADLINE, by: 'deadline' });
    });

    it('records what was not answered as did not vote, but for the person in the gap', () => {
      const game = sentGame({ withGap: [1] });
      answerNominal(game, 'Ana', 'TestDilemma1');
      const person = game.personInTheGap('TestDilemma2') as string;

      expect(game.didNotVoteOf('Ana', AFTER_THE_DEADLINE)).toEqual(
        person === 'Ana' ? [] : [{ dilemmaId: 'TestDilemma2', reason: 'not-answered' }],
      );
      expect(
        game.didNotVoteOf('Luis', AFTER_THE_DEADLINE).map(({ dilemmaId }) => dilemmaId),
      ).toEqual(person === 'Luis' ? ['TestDilemma1'] : ['TestDilemma1', 'TestDilemma2']);
    });

    it('gives what it played of each dilemma once it closes, without who nor reactions', () => {
      const game = sentGame();
      everyoneClaims(game);
      finishNominal(game, 'Ana');
      finishNominal(game, 'Luis', 'TestWait');

      expect(game.dilemmaPlays).toEqual([]);
      game.closeIfDeadlineEnded(AFTER_THE_DEADLINE);
      expect(game.dilemmaPlays).toEqual([
        { dilemmaId: 'TestDilemma1', version: 1, positions: [0, 1], reactions: [] },
        { dilemmaId: 'TestDilemma2', version: 1, positions: [0, 1], reactions: [] },
      ]);
    });

    it('shows no reveal nor results before it closes', () => {
      const game = sentGame();

      expect(() => game.revealOf(0, LATER)).toThrow(SentGameNotClosedError);
      expect(() => game.results(LATER)).toThrow(SentGameNotClosedError);
    });

    it('reveals who voted what in a nominal game, and who did not vote', () => {
      const game = sentGame();
      everyoneClaims(game);
      finishNominal(game, 'Ana');
      finishNominal(game, 'Luis', 'TestWait');

      const reveal = game.revealOf(0, AFTER_THE_DEADLINE);

      expect(reveal.votes).toEqual([
        { playerId: 'Ana', vote: 'TestPull' },
        { playerId: 'Luis', vote: 'TestWait' },
        { playerId: 'Marta', vote: null },
        { playerId: 'Pablo', vote: null },
      ]);
      expect(reveal.didNotVoteCount).toBe(2);
    });

    it('hides the distribution of a dilemma fewer than 3 voted in an anonymous game, which scores nothing', () => {
      const game = sentGame({ ambience: 'spicy-no-filter' });
      game.claim('Luis', 'TestLuisIdentity', false);
      for (const memberId of ['Ana', 'Luis']) {
        game.answer(memberId, 'TestDilemma1', { vote: 'TestPull', ready: true }, SEAL, LATER);
      }

      expect(game.revealOf(0, AFTER_THE_DEADLINE).tooFewVotes).toBe(true);
      expect(game.pointsOf('Ana', AFTER_THE_DEADLINE)).toEqual([]);
    });

    it('scores the predictions and ranks every member, with no Imán de reacciones', () => {
      const game = sentGame({ count: 3 });
      everyoneClaims(game);
      finishNominal(game, 'Ana');
      finishNominal(game, 'Luis');
      finishNominal(game, 'Marta', 'TestWait');
      finishNominal(game, 'Pablo');

      const results = game.results(LATER);

      expect(results.ranking.map(({ playerId }) => playerId).sort()).toEqual([
        'Ana',
        'Luis',
        'Marta',
        'Pablo',
      ]);
      expect(results.titles.map(({ title }) => title)).not.toContain('iman-de-reacciones');
      expect(game.pointsOf('Marta', LATER).every(({ points }) => typeof points === 'number')).toBe(
        true,
      );
    });

    it('has no El Rayo in an anonymous game, as no time is kept', () => {
      const game = sentGame({ ambience: 'spicy-no-filter', count: 3 });
      everyoneClaims(game);
      for (const memberId of ['Ana', 'Luis', 'Marta', 'Pablo']) {
        for (const { dilemmaId } of game.dilemmas) {
          game.answer(memberId, dilemmaId, { vote: 'TestPull', ready: true }, SEAL, LATER);
        }
      }

      expect(game.results(LATER).titles.map(({ title }) => title)).not.toContain('el-rayo');
    });

    it('is due for deletion 23 hours after it closed', () => {
      const game = sentGame();
      game.closeIfDeadlineEnded(AFTER_THE_DEADLINE);

      expect(game.isDueForDeletionAt(new Date('2026-12-04T13:59:00Z'))).toBe(false);
      expect(game.isDueForDeletionAt(new Date('2026-12-04T14:00:00Z'))).toBe(true);
    });
  });

  it('forgets a member whose player deleted their data: free again, without their answers nor predictions about them', () => {
    const game = sentGame();
    game.claim('Luis', 'TestLuisIdentity', false);
    answerNominal(game, 'Ana', 'TestDilemma1');
    answerNominal(game, 'Luis', 'TestDilemma1');

    game.forget('TestLuisIdentity');

    expect(game.memberOf('TestLuisIdentity')).toBeNull();
    expect(game.members.find(({ id }) => id === 'Luis')?.nickname).toBe('Jugador 2');
    expect(game.answersOf('Luis')).toEqual([]);
    expect(game.answersOf('Ana')[0]?.votePredictions.map(({ playerId }) => playerId)).toEqual([
      'Marta',
      'Pablo',
    ]);
  });

  it('makes the member a device claimed the member of the account it signs in to', () => {
    const game = sentGame();
    game.claim('Luis', 'TestLuisIdentity', false);
    const version = game.version;

    const relinked = game.relink('TestLuisIdentity', 'TestLuisAccount');

    expect(relinked).toBe(true);
    expect(game.memberOf('TestLuisAccount')?.id).toBe('Luis');
    expect(game.memberOf('TestLuisIdentity')).toBeNull();
    expect(game.version).toBe(version + 1);
  });

  it('changes nothing where the account already claimed a member', () => {
    const game = sentGame();
    game.claim('Luis', 'TestLuisIdentity', false);
    game.claim('Marta', 'TestLuisAccount', false);

    const relinked = game.relink('TestLuisIdentity', 'TestLuisAccount');

    expect(relinked).toBe(false);
    expect(game.memberOf('TestLuisIdentity')?.id).toBe('Luis');
  });

  it('does not wait again for a member the sender stopped waiting for when their player deletes their data', () => {
    const game = sentGame();
    game.claim('Luis', 'TestLuisIdentity', false);
    game.stopWaitingFor('Ana', 'Luis', LATER);

    game.forget('TestLuisIdentity');

    expect(game.hasStoppedWaitingFor('Luis')).toBe(true);
    expect(game.isSittingOut('Luis')).toBe(true);
    expect(game.missingMemberIds).not.toContain('Luis');
  });

  it('is restored as it was saved', () => {
    const game = sentGame({ withGap: [0] });
    game.claim('Luis', 'TestLuisIdentity', false);
    answerNominal(game, 'Ana', 'TestDilemma1');
    game.sitOut('Ana', LATER);
    game.claim('Marta', 'TestMartaIdentity', false, new AvatarVO('face-07', 'hair-07', 'coral'));
    game.stopWaitingFor('Ana', 'Marta', LATER);
    game.closeIfDeadlineEnded(AFTER_THE_DEADLINE);

    expect(game.toSnapshot().members[0]?.sittingOut).toBe(true);
    expect(game.toSnapshot().members[2]?.stoppedWaiting).toBe(true);
    expect(SentGame.restore(game.toSnapshot()).toSnapshot()).toEqual(game.toSnapshot());
  });
});
