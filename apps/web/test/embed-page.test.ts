import { describe, expect, it } from 'vitest';
import { embedPageOf } from '../embed-page.ts';

describe('embedPageOf', () => {
  it('should give the page of the widget to every address under /embed/, with its query', () => {
    // Act
    const page = embedPageOf('/embed/daily?lang=es&source=eldiestro');

    // Assert
    expect(page).toBe('/embed.html?lang=es&source=eldiestro');
  });

  it.each([['/embed/daily'], ['/embed/']])('should keep no query when %s has none', (url) => {
    // Act
    const page = embedPageOf(url);

    // Assert
    expect(page).toBe('/embed.html');
  });

  it.each([['/app'], ['/daily/classic?option=lie'], ['/embedded'], ['/embed.html']])(
    'should leave the address %s as it is',
    (url) => {
      // Act
      const page = embedPageOf(url);

      // Assert
      expect(page).toBe(url);
    },
  );
});
