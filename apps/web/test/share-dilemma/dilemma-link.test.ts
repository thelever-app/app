import { describe, expect, it } from 'vitest';
import { dilemmaCardLink, dilemmaLink } from '../../src/share-dilemma/dilemma-link.ts';

const DILEMMA = { publicId: 'TestPublicId', language: 'en' };

describe('dilemmaLink', () => {
  it('should be the link of the dilemma on the public web, in its language, saying a player shared it', () => {
    // Act
    const link = dilemmaLink(DILEMMA, 'https://thelever.app');

    // Assert
    expect(link).toBe('https://thelever.app/en/d/TestPublicId?ref=dilemma');
  });
});

describe('dilemmaCardLink', () => {
  it.each(['daily', 'dilemma'] as const)(
    'should be the link of the dilemma, saying that whoever opens it came from the %s card',
    (card) => {
      // Act
      const link = dilemmaCardLink(DILEMMA, card, 'https://thelever.app');

      // Assert
      expect(link).toBe(
        `https://thelever.app/en/d/TestPublicId?utm_source=card&utm_campaign=${card}`,
      );
    },
  );
});
