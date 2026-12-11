import { describe, expect, it } from 'vitest';
import { MergeDeviceRequestDto, SignOutRequestDto } from '../../http/account.ts';

describe('MergeDeviceRequestDto', () => {
  it('should carry the token of the device that signed in', () => {
    // Act & Assert
    expect(MergeDeviceRequestDto.parse({ deviceToken: 'token' })).toEqual({ deviceToken: 'token' });
    expect(MergeDeviceRequestDto.safeParse({ deviceToken: '' }).success).toBe(false);
  });
});

describe('SignOutRequestDto', () => {
  it('should carry the token of the account the device signed out of', () => {
    // Act & Assert
    expect(SignOutRequestDto.parse({ accountToken: 'token' })).toEqual({ accountToken: 'token' });
    expect(SignOutRequestDto.safeParse({}).success).toBe(false);
  });
});
