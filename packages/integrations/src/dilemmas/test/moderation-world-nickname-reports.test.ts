import { describe, expect, it } from 'vitest';
import { ModerationWorldNicknameReports } from '../moderation-world-nickname-reports.ts';

describe('ModerationWorldNicknameReports', () => {
  it('should hand Moderation who goes by the world nickname and who reports it', async () => {
    // Arrange
    const received: unknown[] = [];
    const at = new Date('2026-12-15T10:00:00Z');

    // Act
    await new ModerationWorldNicknameReports({
      execute: async (input) => {
        received.push(input);
      },
    }).report({
      nickname: 'TestNickname',
      owner: 'TestOwner',
      reason: 'impersonation',
      comment: 'TestComment',
      identity: 'TestIdentity',
      at,
    });

    // Assert
    expect(received).toEqual([
      {
        nickname: 'TestNickname',
        owner: 'TestOwner',
        reason: 'impersonation',
        comment: 'TestComment',
        identity: 'TestIdentity',
        reportedAt: at,
      },
    ]);
  });
});
