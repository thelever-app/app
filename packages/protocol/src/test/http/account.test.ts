import { describe, expect, it } from 'vitest';
import {
  MergeDeviceRequestDto,
  SendSignInLinkRequestDto,
  SignOutRequestDto,
} from '../../http/account.ts';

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

describe('SendSignInLinkRequestDto', () => {
  const request = {
    email: 'test@example.com',
    language: 'ca',
    linkUrl: 'https://app.test/sign-in/link',
  };

  it('should carry the email, the language of the app and the address that opens the link', () => {
    // Act & Assert
    expect(SendSignInLinkRequestDto.parse(request)).toEqual(request);
  });

  it.each([
    ['an email that is not one', { email: 'test@' }],
    ['a language the app does not have', { language: 'xx' }],
    ['an address that is not one', { linkUrl: '/sign-in/link' }],
  ])('should refuse %s', (_case, change) => {
    // Act & Assert
    expect(SendSignInLinkRequestDto.safeParse({ ...request, ...change }).success).toBe(false);
  });
});
