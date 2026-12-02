import { afterEach, describe, expect, it } from 'vitest';
import { inPlayApp } from '../../src/install/play-app.ts';

afterEach(() => {
  sessionStorage.clear();
});

describe('inPlayApp', () => {
  it('should know the app of Google Play by the page it opens the web from', () => {
    // Act & Assert
    expect(inPlayApp('android-app://app.thelever/')).toBe(true);
  });

  it('should not take the browser, or another app, for the app of Google Play', () => {
    // Act & Assert
    expect(inPlayApp('')).toBe(false);
    expect(inPlayApp('https://thelever.app/es/')).toBe(false);
    expect(inPlayApp('android-app://com.whatsapp/')).toBe(false);
  });

  it('should still know it after the app moves to another page of the web', () => {
    // Arrange
    inPlayApp('android-app://app.thelever/');

    // Act & Assert
    expect(inPlayApp('https://thelever.app/app')).toBe(true);
  });

  it('should take it for the browser where the browser keeps nothing', () => {
    // Arrange
    const blocked = () => {
      throw new Error('blocked');
    };

    // Act & Assert
    expect(inPlayApp('android-app://app.thelever/', blocked)).toBe(false);
  });
});
