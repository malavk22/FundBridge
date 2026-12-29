import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { resetDatabase } from '../../test/helpers.js';
import { computeAuditHash } from './audit.hash.js';
import { recordAudit } from './audit.service.js';

beforeEach(resetDatabase);

describe('recordAudit', () => {
  it('chains events and the hashes can be recomputed from the stored rows', async () => {
    await recordAudit({ action: 'TEST_ONE', details: { b: 2, a: 1 } });
    await recordAudit({
      action: 'TEST_TWO',
      entityType: 'thing',
      entityId: 'x',
      details: { nested: { z: 1, y: 2 } },
    });
    await recordAudit({ action: 'TEST_THREE' });

    const rows = await prisma.auditEvent.findMany({ orderBy: { id: 'asc' } });
    expect(rows).toHaveLength(3);
    expect(rows[0].prevHash).toBeNull();

    let prev: string | null = null;
    for (const row of rows) {
      expect(row.prevHash).toBe(prev);
      expect(
        computeAuditHash({
          prevHash: row.prevHash,
          occurredAt: row.occurredAt,
          actorUserId: row.actorUserId,
          action: row.action,
          entityType: row.entityType,
          entityId: row.entityId,
          details: row.details,
        }),
      ).toBe(row.hash);
      prev = row.hash;
    }
  });

  it('keeps one chain when many events are written at the same time', async () => {
    await Promise.all(
      Array.from({ length: 8 }, (_, i) => recordAudit({ action: `PARALLEL_${i}` })),
    );
    const rows = await prisma.auditEvent.findMany({ orderBy: { id: 'asc' } });
    expect(rows).toHaveLength(8);
    expect(rows.filter((row) => row.prevHash === null)).toHaveLength(1);
    for (let i = 1; i < rows.length; i += 1) expect(rows[i].prevHash).toBe(rows[i - 1].hash);
  });
});
