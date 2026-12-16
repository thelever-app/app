import { MAXIMUM_MEMBERS } from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';
import {
  canAdd,
  cannotAdd,
  missingWho,
  sendWizard,
  startWizard,
  type SendAction,
  type SendWizard,
} from '../../src/sent-game/send-wizard.ts';

const AVATAR = { face: 'face-01', hair: 'hair-01', color: 'turquoise' } as const;

function after(
  actions: readonly SendAction[],
  start: SendWizard = startWizard({ nickname: 'Ana', avatar: AVATAR }),
) {
  return actions.reduce(sendWizard, start);
}

describe('sendWizard', () => {
  it('should open with the ambience a result was played in and its dilemma, and nobody else written', () => {
    // Arrange
    const dilemma = {
      dilemmaId: 'dilemma-1',
      text: '¿Mentirías por un amigo?',
      from: 'daily',
    } as const;

    // Act
    const wizard = startWizard({ nickname: 'Ana', avatar: AVATAR, ambience: 'classic', dilemma });

    // Assert
    expect(wizard).toMatchObject({ step: 'who', members: [], ambience: 'classic', dilemma });
    expect(after([{ type: 'draft', draft: 'Luis' }, { type: 'next' }], wizard)).toMatchObject({
      step: 'ambience',
      ambience: 'classic',
      dilemma,
    });
  });

  it('should keep the dilemma of a result when the group is too small for the ambience it was played in', () => {
    // Arrange
    const dilemma = {
      dilemmaId: 'dilemma-1',
      text: '¿Mentirías por un amigo?',
      from: 'room',
    } as const;
    const wizard = startWizard({
      nickname: 'Ana',
      avatar: AVATAR,
      ambience: 'spicy-no-filter',
      dilemma,
    });

    // Act
    const reached = after([{ type: 'draft', draft: 'Luis' }, { type: 'next' }], wizard);

    // Assert
    expect(reached).toMatchObject({ step: 'ambience', ambience: undefined, dilemma });
  });

  it('should add each nickname written once, never the sender’s nor one already there', () => {
    // Act
    const wizard = after([
      { type: 'draft', draft: ' Luis ' },
      { type: 'add' },
      { type: 'draft', draft: 'luis' },
      { type: 'add' },
      { type: 'draft', draft: 'ana' },
      { type: 'add' },
    ]);

    // Assert
    expect(wizard.members).toEqual(['Luis']);
    expect(canAdd(wizard)).toBe(false);
  });

  it('should say why a nickname written cannot be added: already in the group, or no room left', () => {
    // Arrange
    const withLuis = after([{ type: 'draft', draft: 'Luis' }, { type: 'add' }]);
    const full = after(
      Array.from({ length: MAXIMUM_MEMBERS - 1 }, (_, index): SendAction[] => [
        { type: 'draft', draft: `Persona ${index + 1}` },
        { type: 'add' },
      ]).flat(),
    );

    // Act
    const repeated = cannotAdd(sendWizard(withLuis, { type: 'draft', draft: ' luis ' }));
    const sender = cannotAdd(sendWizard(withLuis, { type: 'draft', draft: 'ANA' }));
    const noRoom = cannotAdd(sendWizard(full, { type: 'draft', draft: 'Otra' }));
    const blank = cannotAdd(sendWizard(withLuis, { type: 'draft', draft: ' ' }));
    const fine = cannotAdd(sendWizard(withLuis, { type: 'draft', draft: 'Marta' }));

    // Assert
    expect([repeated, sender, noRoom, blank, fine]).toEqual([
      'repeated',
      'repeated',
      'full',
      undefined,
      undefined,
    ]);
  });

  it('should not go on without the sender’s nickname and someone else', () => {
    // Act
    const alone = after([{ type: 'next' }]);
    const nameless = after([{ type: 'nickname', nickname: ' ' }]);

    // Assert
    expect(alone.step).toBe('who');
    expect(missingWho(alone)).toBe('member');
    expect(missingWho(nameless)).toBe('nickname');
  });

  it('should add on going on the nickname written but not added, and drop one that cannot be', () => {
    // Arrange
    const withLuis = after([{ type: 'draft', draft: 'Luis' }, { type: 'add' }]);

    // Act
    const alone = after([{ type: 'draft', draft: ' Luis ' }]);
    const goneOn = after([{ type: 'draft', draft: ' Luis ' }, { type: 'next' }]);
    const another = after([{ type: 'draft', draft: 'Marta' }, { type: 'next' }], withLuis);
    const repeated = after([{ type: 'draft', draft: 'luis' }, { type: 'next' }], withLuis);

    // Assert
    expect(missingWho(alone)).toBeUndefined();
    expect(goneOn).toMatchObject({ step: 'ambience', members: ['Luis'], draft: '' });
    expect(another).toMatchObject({ step: 'ambience', members: ['Luis', 'Marta'], draft: '' });
    expect(repeated).toMatchObject({ step: 'ambience', members: ['Luis'], draft: '' });
  });

  it('should refuse an anonymous ambience for two, and let it go when the group shrinks', () => {
    // Arrange
    const three = after([
      { type: 'draft', draft: 'Luis' },
      { type: 'add' },
      { type: 'draft', draft: 'Marta' },
      { type: 'add' },
      { type: 'next' },
      { type: 'ambience', ambience: 'spicy-no-filter' },
    ]);

    // Act
    const two = after(
      [{ type: 'back' }, { type: 'remove', nickname: 'Marta' }, { type: 'next' }],
      three,
    );
    const refused = sendWizard(two, { type: 'ambience', ambience: 'spicy-no-filter' });

    // Assert
    expect(three.ambience).toBe('spicy-no-filter');
    expect(two.ambience).toBeUndefined();
    expect(refused.ambience).toBeUndefined();
  });

  it('should go straight to a step the history jumps to, back with what was written', () => {
    // Act
    const back = after([
      { type: 'draft', draft: 'Luis' },
      { type: 'add' },
      { type: 'next' },
      { type: 'ambience', ambience: 'classic' },
      { type: 'next' },
      { type: 'to', step: 'who' },
    ]);

    // Assert
    expect(back.step).toBe('who');
    expect(back.members).toEqual(['Luis']);
    expect(back.ambience).toBe('classic');
  });

  it('should go forward to a step the history jumps to only as far as the steps let it', () => {
    // Act
    const forward = after([
      { type: 'draft', draft: 'Luis' },
      { type: 'add' },
      { type: 'to', step: 'settings' },
    ]);

    // Assert
    expect(forward.step).toBe('ambience');
  });

  it('should go through the three steps and change nothing once sent', () => {
    // Act
    const sent = after([
      { type: 'draft', draft: 'Luis' },
      { type: 'add' },
      { type: 'next' },
      { type: 'ambience', ambience: 'classic' },
      { type: 'next' },
      {
        type: 'sent',
        sentGameId: 'test-id',
        deadlineAt: '2026-12-03T15:00:00.000Z',
        ambience: 'classic',
        dilemmaCount: 8,
      },
      { type: 'back' },
    ]);

    // Assert
    expect(sent.step).toBe('sent');
    expect(sent.sent?.sentGameId).toBe('test-id');
  });
});
