import { describe, expect, it } from 'vitest';
import type { WorldNicknameRepository } from '../../application/ports/world-nickname-repository.port.ts';
import { WorldNickname } from '../../domain/entities/world-nickname.ts';

const AVATAR = { face: 'face-46', hair: 'hair-60', color: 'pink' } as const;

function chosen(id: string, identity: string, nickname = 'Lucía'): WorldNickname {
  return WorldNickname.choose({ id, identity, nickname, avatar: AVATAR });
}

/** What every WorldNicknameRepository must do, in memory or in PostgreSQL (ADR 0002). */
export function describeWorldNicknameRepositoryContract(
  name: string,
  create: () => Promise<WorldNicknameRepository>,
): void {
  describe(`${name} (WorldNicknameRepository contract)`, () => {
    it('should find the world nickname of an identity, and by its id, as it was saved last', async () => {
      const repository = await create();
      const nickname = chosen('TestId', 'ana');
      await repository.save(nickname);
      nickname.change({ nickname: 'Lu', avatar: { ...AVATAR, color: 'lime' } });

      await repository.save(nickname);

      expect((await repository.findOf('ana'))?.toSnapshot()).toEqual(nickname.toSnapshot());
      expect((await repository.findById('TestId'))?.toSnapshot()).toEqual(nickname.toSnapshot());
      expect(await repository.findOf('bea')).toBeUndefined();
      expect(await repository.findById('TestOther')).toBeUndefined();
    });

    it('should find the world nicknames of those identities that have one', async () => {
      const repository = await create();
      await repository.save(chosen('TestAna', 'ana'));
      await repository.save(chosen('TestBea', 'bea', 'Bea'));

      const found = await repository.findOfEach(['ana', 'bea', 'carla']);

      expect([...found.keys()].sort()).toEqual(['ana', 'bea']);
      expect(found.get('bea')?.nickname).toBe('Bea');
      expect((await repository.findOfEach([])).size).toBe(0);
    });

    it('should forget the world nickname of an identity', async () => {
      const repository = await create();
      await repository.save(chosen('TestAna', 'ana'));
      await repository.save(chosen('TestBea', 'bea'));

      await repository.forgetOf('ana');

      expect(await repository.findOf('ana')).toBeUndefined();
      expect(await repository.findOf('bea')).toBeDefined();
    });

    it('should give the world nickname to another identity, keeping its id', async () => {
      const repository = await create();
      const nickname = chosen('TestId', 'ana');
      await repository.save(nickname);
      await repository.forgetOf('ana');

      await repository.save(nickname.of('account'));

      expect((await repository.findById('TestId'))?.identity).toBe('account');
    });
  });
}
