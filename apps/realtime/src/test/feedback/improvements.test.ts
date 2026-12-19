import { IMPROVEMENTS } from '@thelever-app/feedback';
import { ImprovementDto } from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';

describe('the improvements of the protocol', () => {
  it('should be the ones the feedback keeps, in the order the sheet offers them', () => {
    // Assert
    expect(ImprovementDto.options).toEqual(IMPROVEMENTS);
  });
});
