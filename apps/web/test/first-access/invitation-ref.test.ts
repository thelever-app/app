import { describe, expect, it } from 'vitest';
import { withInvitationRef } from '../../src/first-access/first-access-gate.tsx';

describe('withInvitationRef', () => {
  it('should mark a first visit from the link of a sent game as coming from one', () => {
    // Act & Assert
    expect(withInvitationRef('/sent/test-id', '')).toBe('?ref=sent-game');
    expect(withInvitationRef('/sent/test-id', '?utm_source=chat')).toBe(
      '?utm_source=chat&ref=sent-game',
    );
  });

  it('should mark a first visit from the link or the QR of a room as coming from one', () => {
    // Act & Assert
    expect(withInvitationRef('/join/K7M2Q', '')).toBe('?ref=room');
    expect(withInvitationRef('/join/K7M2Q', '?utm_source=chat')).toBe('?utm_source=chat&ref=room');
  });

  it('should keep what any other link says of where it came from', () => {
    // Act & Assert
    expect(withInvitationRef('/sent/test-id', '?ref=ana')).toBe('?ref=ana');
    expect(withInvitationRef('/join/K7M2Q', '?ref=ana')).toBe('?ref=ana');
    expect(withInvitationRef('/app', '')).toBe('');
  });
});
