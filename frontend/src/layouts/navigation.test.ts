import { describe, expect, it } from 'vitest';
import { founderNav, investorNav, staffNav } from './navigation';

// Every page after login lives under /app (docs/08-pages.md)
describe('app navigation', () => {
  it('links every logged-in page under /app', () => {
    for (const item of [...founderNav, ...investorNav, ...staffNav]) {
      expect(item.to === '/app' || item.to.startsWith('/app/')).toBe(true);
    }
  });
});
