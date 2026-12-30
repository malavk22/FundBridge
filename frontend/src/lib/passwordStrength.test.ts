import { describe, expect, it } from 'vitest';
import { checkPasswordStrength, MIN_PASSWORD_LENGTH } from './passwordStrength';

describe('checkPasswordStrength', () => {
  it('uses the same minimum length as the server (10)', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(10);
  });

  it('shows nothing for an empty password', () => {
    expect(checkPasswordStrength('')).toEqual({ bars: 0, label: '', ok: false });
  });

  it('rejects a password shorter than 10 characters', () => {
    const result = checkPasswordStrength('Abcdef1!x'); // 9 characters, even with all four kinds
    expect(result).toEqual({ bars: 1, label: 'At least 10 characters', ok: false });
  });

  it('accepts exactly 10 characters as the weakest ok password', () => {
    expect(checkPasswordStrength('abcdefghij')).toEqual({
      bars: 1,
      label: 'Okay password',
      ok: true,
    });
  });

  it('adds a bar for 12 or more characters', () => {
    expect(checkPasswordStrength('abcdefghijkl')).toMatchObject({
      bars: 2,
      label: 'Good password',
    });
  });

  it('adds a bar for three kinds of characters', () => {
    // 10 characters: lower, upper, digit
    expect(checkPasswordStrength('Abcdefg123')).toMatchObject({ bars: 2, ok: true });
  });

  it('adds a bar for 16 or more characters', () => {
    // lower case only, so the length bonuses are the only ones: 1 + 1 (12+) + 1 (16+)
    expect(checkPasswordStrength('abcdefghijklmnop')).toMatchObject({
      bars: 3,
      label: 'Strong password',
    });
  });

  it('gives the top score, and never more than 4 bars', () => {
    const result = checkPasswordStrength('Abcdefghijkl123!xyz');
    expect(result).toEqual({ bars: 4, label: 'Very strong password', ok: true });
  });
});
