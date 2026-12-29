import { createHash } from 'node:crypto';

// JSON with sorted keys. The database (jsonb) does not keep key order, so the hash
// must not depend on it, otherwise verify-chain could never recompute the same value.
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, v]) => `${JSON.stringify(key)}:${canonicalJson(v)}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

export type AuditHashInput = {
  prevHash: string | null;
  occurredAt: Date;
  actorUserId: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  details: unknown;
};

// hash = sha256(prev_hash | occurred_at | actor_user_id | action | entity_type | entity_id | details)
// The "|" keeps neighbouring fields from running together ("ab"+"c" vs "a"+"bc").
export function computeAuditHash(input: AuditHashInput): string {
  const parts = [
    input.prevHash ?? '',
    input.occurredAt.toISOString(),
    input.actorUserId ?? '',
    input.action,
    input.entityType ?? '',
    input.entityId ?? '',
    input.details == null ? '' : canonicalJson(input.details),
  ];
  return createHash('sha256').update(parts.join('|')).digest('hex');
}
