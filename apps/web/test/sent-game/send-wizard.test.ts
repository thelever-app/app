import { describe, expect, it } from 'vitest';
import {
  canAdd,
  missingWho,
  sendWizard,
  startWizard,
  type SendAction,
  type SendWizard,
} from '../../src/sent-game/send-wizard.ts';

const AVATAR = { face: 'face-01', color: 'teal' } as const;

function after(
  actions: readonly SendAction[],
  start: SendWizard = startWizard({ nickname: 'Ana', avatar: AVATAR }),
) {
  return actions.reduce(sendWizard, start);
}

describe('sendWizard', () => {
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

  it('should not go on without the sender’s nickname and someone else', () => {
    // Act
    const alone = after([{ type: 'next' }]);
    const nameless = after([{ type: 'nickname', nickname: ' ' }]);

    // Assert
    expect(alone.step).toBe('who');
    expect(missingWho(alone)).toBe('member');
    expect(missingWho(nameless)).toBe('nickname');
  });

  it('should refuse an anonymous ambience for two, and let it go when the group shrinks', () => {
    // Arrange
    const three = after([
      { type: 'draft', draft: 'Luis' },
      { type: 'add' },
      { type: 'draft', draft: 'Marta' },
      { type: 'add' },
      { type: 'next' },
      { type: 'ambience', ambience: 'no-filter' },
    ]);

    // Act
    const two = after(
      [{ type: 'back' }, { type: 'remove', nickname: 'Marta' }, { type: 'next' }],
      three,
    );
    const refused = sendWizard(two, { type: 'ambience', ambience: 'no-filter' });

    // Assert
    expect(three.ambience).toBe('no-filter');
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
