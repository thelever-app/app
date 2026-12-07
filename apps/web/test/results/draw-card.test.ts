import { describe, expect, it } from 'vitest';
import { optionColorOf } from '../../src/components/distribution-bars.tsx';
import { tokenOf } from '../../src/results/draw-card.ts';

describe('tokenOf', () => {
  it('should read the token of an option as the bars of the screen give it', () => {
    // Act
    const token = tokenOf(optionColorOf(0, 2));

    // Assert
    expect(token).toBe('--color-option-a');
  });

  it('should take the name of a token as it is', () => {
    // Act
    const token = tokenOf('--color-option-3');

    // Assert
    expect(token).toBe('--color-option-3');
  });
});
