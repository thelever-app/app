import { describe, expect, it } from 'vitest';
import { consentsToCopy, followsTheAccount } from '../account-data.ts';

describe('followsTheAccount', () => {
  it('should pass the device to the account in the context', async () => {
    // Arrange
    const merged: unknown[] = [];
    const data = followsTheAccount({ execute: async (input) => void merged.push(input) });

    // Act
    await data.merge('TestPhone', 'TestAccount');

    // Assert
    expect(merged).toEqual([{ from: 'TestPhone', into: 'TestAccount' }]);
  });
});

describe('consentsToCopy', () => {
  it('should give the new identity of the device what the account accepted', async () => {
    // Arrange
    const copied: unknown[] = [];
    const data = consentsToCopy({ execute: async (input) => void copied.push(input) });

    // Act
    await data.copy('TestAccount', 'TestNewDevice');

    // Assert
    expect(copied).toEqual([{ from: 'TestAccount', to: 'TestNewDevice' }]);
  });
});
