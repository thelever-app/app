import { AMBIENCES, configurationOf, MINIMUM_PLAYERS } from '@thelever-app/game';
import {
  AMBIENCE_SETTINGS,
  MINIMUM_PLAYERS as SHOWN_MINIMUM,
  VARIANT_OF_AMBIENCE,
} from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';

/** The screens show these rules without asking the room server: they must be the ones it checks. */
describe('The rules of the room the screens show', () => {
  it('should be the fewest players the domain starts a game with, by variant', () => {
    // Act & Assert
    expect(SHOWN_MINIMUM).toEqual(MINIMUM_PLAYERS);
  });

  it('should be the variant each ambience sets', () => {
    // Act & Assert
    expect(VARIANT_OF_AMBIENCE).toEqual(
      Object.fromEntries(
        AMBIENCES.map((ambience) => [ambience, configurationOf(ambience).variant]),
      ),
    );
  });

  it('should be what each ambience sets, which the screen to send a game sets up alone', () => {
    // Act & Assert
    expect(AMBIENCE_SETTINGS).toEqual(
      Object.fromEntries(
        AMBIENCES.map((ambience) => {
          const { contents, ...settings } = configurationOf(ambience);
          return [
            ambience,
            {
              ...settings,
              rounds: contents.map((content) => ({ origin: 'random', categories: null, content })),
            },
          ];
        }),
      ),
    );
  });
});
