import { describe, expect, it } from 'vitest';
import { withSentGameRef } from '../../src/first-access/first-access-gate.tsx';

describe('withSentGameRef', () => {
  it('should mark a first visit from the link of a sent game as coming from one', () => {
    // Act & Assert
    expect(withSentGameRef('/sent/test-id', '')).toBe('?ref=sent-game');
    expect(withSentGameRef('/sent/test-id', '?utm_source=chat')).toBe(
      '?utm_source=chat&ref=sent-game',
    );
  });

  it('should keep what any other link says of where it came from', () => {
    // Act & Assert
    expect(withSentGameRef('/sent/test-id', '?ref=ana')).toBe('?ref=ana');
    expect(withSentGameRef('/join/K7M2Q', '?ref=ana')).toBe('?ref=ana');
    expect(withSentGameRef('/app', '')).toBe('');
  });
});
