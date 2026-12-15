import { AvatarVO, InvalidAvatarError } from '@thelever-app/avatar';
import { describe, expect, it } from 'vitest';
import { WorldNickname } from '../../entities/world-nickname.ts';
import { WorldNicknameMissingError } from '../../errors/world-nickname-missing.error.ts';

const AVATAR = { face: 'face-03', hair: 'hair-29', color: 'turquoise' } as const;

function chosen(nickname = 'Lucía'): WorldNickname {
  return WorldNickname.choose({ id: 'TestId', identity: 'ana', nickname, avatar: AVATAR });
}

describe('the world nickname', () => {
  it('keeps the nickname and the avatar the player chose', () => {
    const nickname = chosen();

    expect(nickname.toSnapshot()).toEqual({
      id: 'TestId',
      identity: 'ana',
      nickname: 'Lucía',
      avatar: AVATAR,
    });
  });

  it('drops the whitespace around the nickname', () => {
    expect(chosen('  Lucía ').nickname).toBe('Lucía');
  });

  it('cannot be only whitespace', () => {
    expect(() => chosen('   ')).toThrow(WorldNicknameMissingError);
  });

  it('only takes an avatar that exists', () => {
    expect(() =>
      WorldNickname.choose({
        id: 'TestId',
        identity: 'ana',
        nickname: 'Lucía',
        avatar: { ...AVATAR, face: 'face-99' },
      }),
    ).toThrow(InvalidAvatarError);
  });

  it('changes its nickname and its avatar, keeping its id', () => {
    const nickname = chosen();

    nickname.change({ nickname: 'Lu', avatar: { ...AVATAR, color: 'coral' } });

    expect(nickname.toSnapshot()).toEqual({
      id: 'TestId',
      identity: 'ana',
      nickname: 'Lu',
      avatar: { ...AVATAR, color: 'coral' },
    });
  });

  it('is the one reported when it reads the same, without counting case or accents', () => {
    expect(chosen().reads('lucia')).toBe(true);
    expect(chosen().reads('Lucas')).toBe(false);
  });

  it('passes to another identity, with its nickname and its avatar', () => {
    expect(chosen().of('account').toSnapshot()).toEqual({
      id: 'TestId',
      identity: 'account',
      nickname: 'Lucía',
      avatar: AVATAR,
    });
  });

  it('comes back from its snapshot', () => {
    const snapshot = chosen().toSnapshot();

    expect(WorldNickname.fromSnapshot(snapshot).toSnapshot()).toEqual(snapshot);
    expect(new AvatarVO('face-03', 'hair-29', 'turquoise').equals(chosen().avatar)).toBe(true);
  });
});
