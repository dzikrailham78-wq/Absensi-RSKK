import {
  extractEmployeeId,
  generateRefreshToken,
  hashRefreshToken,
} from './refresh-token.util';

describe('refresh-token.util', () => {
  it('generates a token prefixed with the employee id and a hash of the full token', () => {
    const { token, hash } = generateRefreshToken('42');
    expect(token.startsWith('42.')).toBe(true);
    expect(hash).toBe(hashRefreshToken(token));
    expect(hash).toHaveLength(64);
  });

  it('generates a different secret on every call (rotation produces a new hash)', () => {
    const first = generateRefreshToken('42');
    const second = generateRefreshToken('42');
    expect(first.token).not.toBe(second.token);
    expect(first.hash).not.toBe(second.hash);
  });

  it('extracts the employee id from a well-formed token', () => {
    const { token } = generateRefreshToken('123');
    expect(extractEmployeeId(token)).toBe('123');
  });

  it('rejects tokens without a numeric id prefix', () => {
    expect(extractEmployeeId('not-a-valid-token')).toBeNull();
    expect(extractEmployeeId('abc.deadbeef')).toBeNull();
    expect(extractEmployeeId('.deadbeef')).toBeNull();
    expect(extractEmployeeId('123')).toBeNull();
  });

  it('hashing is deterministic for the same input', () => {
    expect(hashRefreshToken('same-input')).toBe(hashRefreshToken('same-input'));
  });
});
