import { Prisma } from '@prisma/client';

// What changed in one edit: { field: { from, to } }. Only fields whose value differs are listed.
// Values are plain JSON so they can be stored in profile_versions.
type JsonValue = Prisma.InputJsonValue | null;
export type Changes = Record<string, { from: JsonValue; to: JsonValue }>;

function plain(value: unknown): JsonValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Prisma.Decimal) return value.toNumber();
  return value as JsonValue;
}

// JSON text with the keys in a fixed order: Postgres keeps JSON keys in its own order, so the same list
// read back from the database would otherwise look different from the one that was sent
function stable(value: JsonValue): string {
  return JSON.stringify(value, (_key, inner) =>
    inner && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
      : inner,
  );
}

export function diffFields(before: Record<string, unknown> | null, after: Record<string, unknown>) {
  const changes: Changes = {};
  for (const [field, newValue] of Object.entries(after)) {
    const from = plain(before?.[field]);
    const to = plain(newValue);
    if (stable(from) !== stable(to)) changes[field] = { from, to };
  }
  return changes;
}
