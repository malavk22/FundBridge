import { describe, expect, it } from 'vitest';
import { normaliseWebsite } from './url';

describe('normaliseWebsite', () => {
  it('adds https:// when the scheme is missing', () => {
    expect(normaliseWebsite('krishigrid.in')).toBe('https://krishigrid.in');
    expect(normaliseWebsite('  www.krishigrid.in/about ')).toBe('https://www.krishigrid.in/about');
  });

  it('keeps an address that already has http or https, in any letter case', () => {
    expect(normaliseWebsite('https://krishigrid.in')).toBe('https://krishigrid.in');
    expect(normaliseWebsite('http://krishigrid.in')).toBe('http://krishigrid.in');
    expect(normaliseWebsite('HTTPS://krishigrid.in')).toBe('HTTPS://krishigrid.in');
  });

  it('leaves an empty field empty', () => {
    expect(normaliseWebsite('')).toBe('');
    expect(normaliseWebsite('   ')).toBe('');
  });
});
