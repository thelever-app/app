import { describe, expect, it } from 'vitest';
import { RequestToComeBackResponseDto } from '../../http/request-to-come-back.ts';

describe('RequestToComeBackResponseDto', () => {
  it.each(['waiting', 'let-in', 'refused', 'none'] as const)(
    'should say where the request is: %s',
    (status) => {
      // Arrange
      const response = { status, joinedLate: false };

      // Act & Assert
      expect(RequestToComeBackResponseDto.parse(response)).toEqual(response);
    },
  );

  it('should reject any other status', () => {
    // Act & Assert
    expect(
      RequestToComeBackResponseDto.safeParse({ status: 'maybe', joinedLate: false }).success,
    ).toBe(false);
  });
});
