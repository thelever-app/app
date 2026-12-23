import { AvatarVO } from '@thelever-app/avatar';
import { describe, expect, it } from 'vitest';
import { SentGame } from '../../entities/sent-game.ts';
import { NotEnoughPlayersError } from '../../errors/not-enough-players.error.ts';
import { playSettingsOf } from '../../vos/ambience.vo.ts';
import { KeepOrderRandomness } from '../support/keep-order-randomness.ts';

const SENT_AT = new Date('2026-12-23T22:40:00Z');
const LATER = new Date('2026-12-24T09:00:00Z');
const NAMES = ['Ana', 'Luis', 'Marta'];

/** Ana sends the game for tomorrow to those who played with her, each with their avatar. */
function gameForTomorrow(names: readonly string[] = NAMES): SentGame {
  return SentGame.sendToRoom(
    {
      id: 'TestSentGameId',
      members: names.map((name, index) => ({
        id: name,
        identity: `Test${name}Identity`,
        nickname: name,
        avatar: new AvatarVO('face-01', `hair-0${index + 1}`, 'coral'),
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
      dilemmas: ['TestDilemma1', 'TestDilemma2'].map((dilemmaId) => ({
        dilemmaId,
        version: 1,
        optionIds: ['TestPull', 'TestWait'],
        hasGap: false,
        fixedOrder: true,
      })),
      at: SENT_AT,
    },
    new KeepOrderRandomness(),
  );
}

describe('SentGame, sent to the players of a room', () => {
  it('should have each member as they were in the room, with only the sender claimed', () => {
    // Arrange & Act
    const game = gameForTomorrow();

    // Assert
    expect(game.senderId).toBe('Ana');
    expect(game.members).toEqual([
      {
        id: 'Ana',
        nickname: 'Ana',
        avatar: { face: 'face-01', hair: 'hair-01', color: 'coral' },
        identity: 'TestAnaIdentity',
      },
      {
        id: 'Luis',
        nickname: 'Luis',
        avatar: { face: 'face-01', hair: 'hair-02', color: 'coral' },
        identity: null,
      },
      {
        id: 'Marta',
        nickname: 'Marta',
        avatar: { face: 'face-01', hair: 'hair-03', color: 'coral' },
        identity: null,
      },
    ]);
  });

  it('should keep the nickname of each player for the device they played with', () => {
    // Arrange & Act
    const game = gameForTomorrow();

    // Assert
    expect(game.memberKeptFor('TestLuisIdentity')?.id).toBe('Luis');
    expect(game.memberKeptFor('TestAnaIdentity')).toBeNull();
    expect(game.memberKeptFor('TestSomeoneIdentity')).toBeNull();
    expect(game.memberOf('TestLuisIdentity')).toBeNull();
  });

  it('should need the players its variant needs', () => {
    // Arrange & Act
    const send = () => gameForTomorrow(['Ana']);

    // Assert
    expect(send).toThrow(NotEnoughPlayersError);
  });

  it('should let another device claim a nickname kept for someone, who loses it', () => {
    // Arrange
    const game = gameForTomorrow();

    // Act
    game.claim('Luis', 'TestOtherPhone', false);

    // Assert
    expect(game.memberOf('TestOtherPhone')?.id).toBe('Luis');
    expect(game.memberKeptFor('TestLuisIdentity')).toBeNull();
  });

  it('should keep nothing for who claimed another nickname', () => {
    // Arrange
    const game = gameForTomorrow();

    // Act
    game.claim('Marta', 'TestLuisIdentity', false);

    // Assert
    expect(game.memberKeptFor('TestLuisIdentity')).toBeNull();
    game.claim('Luis', 'TestMartaIdentity', false);
    expect(game.memberOf('TestMartaIdentity')?.id).toBe('Luis');
  });

  it('should keep it no more once its device let go of it', () => {
    // Arrange
    const game = gameForTomorrow();
    game.claim('Luis', 'TestLuisIdentity', false);

    // Act
    game.letGoOfNickname('Luis', LATER);

    // Assert
    expect(game.memberKeptFor('TestLuisIdentity')).toBeNull();
  });

  it('should forget who deletes their data before claiming the nickname kept for them', () => {
    // Arrange
    const game = gameForTomorrow();

    // Act
    game.forget('TestMartaIdentity');

    // Assert
    expect(game.memberKeptFor('TestMartaIdentity')).toBeNull();
    expect(game.members[2]).toMatchObject({ nickname: 'Jugador 3', identity: null });
    expect(JSON.stringify(game.toSnapshot())).not.toContain('TestMartaIdentity');
  });

  it('should keep the nickname for the account its device signs in to', () => {
    // Arrange
    const game = gameForTomorrow();

    // Act
    const relinked = game.relink('TestLuisIdentity', 'TestAccount');

    // Assert
    expect(relinked).toBe(true);
    expect(game.memberKeptFor('TestAccount')?.id).toBe('Luis');
  });

  it('should leave as it was an account that has a nickname already, claimed or kept', () => {
    // Arrange
    const game = gameForTomorrow();

    // Act
    const intoAna = game.relink('TestLuisIdentity', 'TestAnaIdentity');
    const intoMarta = game.relink('TestLuisIdentity', 'TestMartaIdentity');

    // Assert
    expect(intoAna).toBe(false);
    expect(intoMarta).toBe(false);
    expect(game.memberKeptFor('TestLuisIdentity')?.id).toBe('Luis');
  });

  it('should keep for whom each nickname is in its snapshot', () => {
    // Arrange
    const game = gameForTomorrow();

    // Act
    const restored = SentGame.restore(game.toSnapshot());

    // Assert
    expect(restored.toSnapshot()).toEqual(game.toSnapshot());
    expect(restored.memberKeptFor('TestLuisIdentity')?.id).toBe('Luis');
  });
});
