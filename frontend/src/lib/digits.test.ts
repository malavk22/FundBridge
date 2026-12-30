import { describe, expect, it } from 'vitest';
import { sixDigits } from './digits';

describe('sixDigits', () => {
  it('keeps a plain code as it is', () => {
    expect(sixDigits('123456')).toBe('123456');
  });

  it('removes spaces and dashes from a pasted code', () => {
    expect(sixDigits('123 456')).toBe('123456');
    expect(sixDigits('123-456')).toBe('123456');
  });

  it('removes words around the code', () => {
    expect(sixDigits('Your code: 715 255')).toBe('715255');
  });

  it('keeps at most 6 digits', () => {
    expect(sixDigits('1234567890')).toBe('123456');
  });

  it('gives an empty string when there are no digits', () => {
    expect(sixDigits('abc')).toBe('');
    expect(sixDigits('')).toBe('');
  });
});
