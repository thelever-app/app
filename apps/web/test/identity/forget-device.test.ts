import { describe, expect, it } from 'vitest';
import { forgetDevice } from '../../src/identity/forget-device.ts';

/** A storage of the browser with those keys. */
function storageWith(keys: readonly string[]): Storage {
  const values = new Map(keys.map((key) => [key, 'TestValue']));
  return Object.assign(Object.create(null) as object, Object.fromEntries(values), {
    removeItem(key: string) {
      values.delete(key);
      delete (this as Record<string, unknown>)[key];
    },
  }) as unknown as Storage;
}

describe('forgetDevice', () => {
  it('should forget what the app and its picker of emojis kept, and nothing else', async () => {
    // Arrange
    const local = storageWith([
      'thelever.lastNickname',
      'thelever.accessCode',
      'frimousse/data/es',
      'firebase:TestOther',
    ]);
    const session = storageWith(['thelever.toldAnonymous', 'frimousse/metadata/es']);

    // Act
    await forgetDevice([local, session]);

    // Assert
    expect(Object.keys(local).filter((key) => key !== 'removeItem')).toEqual([
      'thelever.accessCode',
      'firebase:TestOther',
    ]);
    expect(Object.keys(session).filter((key) => key !== 'removeItem')).toEqual([]);
  });
});
