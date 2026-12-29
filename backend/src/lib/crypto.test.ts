import { describe, expect, it } from 'vitest';
import { decrypt, encrypt } from './crypto.js';

describe('encrypt and decrypt (AES-256-GCM)', () => {
  it('gives back the original text', () => {
    expect(decrypt(encrypt('JBSWY3DPEHPK3PXP'))).toBe('JBSWY3DPEHPK3PXP');
  });

  it('does not contain the plain text and differs each time', () => {
    const a = encrypt('JBSWY3DPEHPK3PXP');
    const b = encrypt('JBSWY3DPEHPK3PXP');
    expect(a).not.toContain('JBSWY3DPEHPK3PXP');
    expect(a).not.toBe(b);
  });

  it('refuses a value that was changed', () => {
    const [iv, tag, data] = encrypt('secret-value').split('.');
    const flipped = (data[0] === 'A' ? 'B' : 'A') + data.slice(1);
    expect(() => decrypt([iv, tag, flipped].join('.'))).toThrow();
  });

  it('refuses garbage', () => {
    expect(() => decrypt('abc')).toThrow();
  });
});
