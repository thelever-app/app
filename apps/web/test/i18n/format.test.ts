import { describe, expect, it } from 'vitest';
import { percentOf } from '../../src/i18n/format.ts';

describe('percentOf', () => {
  it('should write a share as the language writes a percentage', () => {
    // Act
    const spanish = percentOf(60, 'es');
    const english = percentOf(60, 'en');

    // Assert
    expect(spanish).toBe('60 %');
    expect(english).toBe('60%');
  });

  it('should round the share to a whole number', () => {
    // Act
    const percent = percentOf(33.5, 'en');

    // Assert
    expect(percent).toBe('34%');
  });
});
