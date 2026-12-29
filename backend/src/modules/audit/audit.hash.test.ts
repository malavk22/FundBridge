import { describe, expect, it } from 'vitest';
import { canonicalJson, computeAuditHash, type AuditHashInput } from './audit.hash.js';

const base: AuditHashInput = {
  prevHash: null,
  occurredAt: new Date('2026-12-29T10:00:00.000Z'),
  actorUserId: 'user-1',
  action: 'AUTH_LOGIN',
  entityType: 'user',
  entityId: 'user-1',
  details: { ip: '1.2.3.4', ok: true },
};

describe('canonicalJson', () => {
  it('does not depend on key order, also in nested objects', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
      canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
    );
  });

  it('keeps array order and handles null and primitives', () => {
    expect(canonicalJson({ list: [2, 1], none: null })).toBe('{"list":[2,1],"none":null}');
    expect(canonicalJson('x')).toBe('"x"');
  });

  it('skips undefined values', () => {
    expect(canonicalJson({ a: 1, b: undefined })).toBe('{"a":1}');
  });
});

describe('computeAuditHash', () => {
  it('is a 64 character hex string and the same for the same input', () => {
    expect(computeAuditHash(base)).toMatch(/^[0-9a-f]{64}$/);
    expect(computeAuditHash(base)).toBe(computeAuditHash({ ...base }));
  });

  it('does not change when the details keys are in another order', () => {
    expect(computeAuditHash({ ...base, details: { ok: true, ip: '1.2.3.4' } })).toBe(
      computeAuditHash(base),
    );
  });

  it('changes when any single field changes', () => {
    const original = computeAuditHash(base);
    const changes: Partial<AuditHashInput>[] = [
      { prevHash: 'abc' },
      { occurredAt: new Date('2026-12-29T10:00:00.001Z') },
      { actorUserId: 'user-2' },
      { action: 'AUTH_LOGOUT' },
      { entityType: 'org' },
      { entityId: 'user-2' },
      { details: { ip: '1.2.3.5', ok: true } },
    ];
    for (const change of changes) {
      expect(computeAuditHash({ ...base, ...change })).not.toBe(original);
    }
  });

  it('keeps neighbouring fields apart', () => {
    const a = computeAuditHash({ ...base, action: 'AB', entityType: 'C' });
    const b = computeAuditHash({ ...base, action: 'A', entityType: 'BC' });
    expect(a).not.toBe(b);
  });

  it('treats missing details the same as null', () => {
    expect(computeAuditHash({ ...base, details: undefined })).toBe(
      computeAuditHash({ ...base, details: null }),
    );
  });
});

describe('a chain of events', () => {
  function buildChain() {
    const rows: (AuditHashInput & { hash: string })[] = [];
    for (const action of ['AUTH_REGISTER', 'AUTH_LOGIN', 'AUTH_LOGOUT']) {
      const prevHash = rows.at(-1)?.hash ?? null;
      const row = { ...base, action, prevHash, occurredAt: new Date(Date.now() + rows.length) };
      rows.push({ ...row, hash: computeAuditHash(row) });
    }
    return rows;
  }

  // The same walk the admin "verify chain" button will do in a later milestone
  function firstBrokenRow(rows: ReturnType<typeof buildChain>) {
    let prev: string | null = null;
    for (const [index, row] of rows.entries()) {
      if (row.prevHash !== prev || computeAuditHash(row) !== row.hash) return index;
      prev = row.hash;
    }
    return -1;
  }

  it('is valid when nothing was touched', () => {
    expect(firstBrokenRow(buildChain())).toBe(-1);
  });

  it('shows which row was edited', () => {
    const rows = buildChain();
    rows[1].details = { ip: '6.6.6.6', ok: true };
    expect(firstBrokenRow(rows)).toBe(1);
  });

  it('shows a removed row', () => {
    const rows = buildChain();
    rows.splice(1, 1);
    expect(firstBrokenRow(rows)).toBe(1);
  });
});
