import {
  AMBIENCES,
  configurationOf,
  MAXIMUM_SENT_GAME_DILEMMAS,
  MEMBERS_TO_PREDICT_THREE_PER_DILEMMA,
  MINIMUM_PLAYERS,
  SENT_GAME_DILEMMAS,
} from '@thelever-app/game';
import {
  AMBIENCE_SETTINGS,
  MAXIMUM_SENT_GAME_DILEMMAS as SHOWN_MAXIMUM_SENT,
  MEMBERS_TO_PREDICT_THREE_PER_DILEMMA as SHOWN_MEMBERS_TO_PREDICT_THREE,
  MINIMUM_PLAYERS as SHOWN_MINIMUM,
  SENT_GAME_DILEMMAS as SHOWN_SENT,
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

  it('should be how many dilemmas a sent game plays, and at most', () => {
    // Act & Assert
    expect([SHOWN_SENT, SHOWN_MAXIMUM_SENT]).toEqual([
      SENT_GAME_DILEMMAS,
      MAXIMUM_SENT_GAME_DILEMMAS,
    ]);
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
              rounds: contents
                .slice(0, SENT_GAME_DILEMMAS)
                .map((content) => ({ origin: 'random', categories: null, content })),
            },
          ];
        }),
      ),
    );
  });

  it('should be from how many members a sent game predicts 3 per dilemma unless set otherwise', () => {
    // Act & Assert
    expect(SHOWN_MEMBERS_TO_PREDICT_THREE).toBe(MEMBERS_TO_PREDICT_THREE_PER_DILEMMA);
  });
});
