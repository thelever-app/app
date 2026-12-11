import { describe, expect, it } from 'vitest';
import {
  historyEntryPath,
  isSignInPath,
  rememberSignInReturn,
  signInReturn,
} from '../../src/account/account-paths.ts';
import { HOME_PATH } from '../../src/home-path.ts';
import { memoryStorage } from '../support/history.ts';

const BROKEN = {
  getItem: (): string | null => {
    throw new Error('blocked');
  },
  setItem: (): void => {
    throw new Error('blocked');
  },
};

describe('signInReturn', () => {
  it('should go back to where the player opened the sign-in from', () => {
    // Arrange
    const storage = memoryStorage();

    // Act
    rememberSignInReturn('/settings', () => storage);

    // Assert
    expect(signInReturn(() => storage)).toBe('/settings');
  });

  it('should go to the start without a place, out of the app, to the sign-in or without storage', () => {
    // Arrange
    const storage = memoryStorage();

    // Act & Assert
    expect(signInReturn(() => storage)).toBe(HOME_PATH);
    for (const path of ['https://example.com', '//example.com', '/sign-in/link']) {
      rememberSignInReturn(path, () => storage);
      expect(signInReturn(() => storage)).toBe(HOME_PATH);
    }
    expect(() => rememberSignInReturn('/settings', () => BROKEN)).not.toThrow();
    expect(signInReturn(() => BROKEN)).toBe(HOME_PATH);
  });
});

describe('isSignInPath', () => {
  it('should tell the addresses of signing in from the rest', () => {
    // Act & Assert
    expect(isSignInPath('/sign-in')).toBe(true);
    expect(isSignInPath('/sign-in/link')).toBe(true);
    expect(isSignInPath('/sign-inside')).toBe(false);
    expect(isSignInPath('/app')).toBe(false);
  });
});

describe('historyEntryPath', () => {
  it('should give the address of a game of the history', () => {
    // Act & Assert
    expect(historyEntryPath('test game')).toBe('/history/test%20game');
  });
});
