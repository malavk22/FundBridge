import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The colour rule: raw hex values live in src/lib/colors.ts only
describe('tailwind.config.ts', () => {
  it('has no raw hex colours', () => {
    const text = readFileSync(new URL('../../tailwind.config.ts', import.meta.url), 'utf-8');

    expect(text.match(/#[0-9a-f]{3,8}\b/gi)).toBeNull();
  });
});
