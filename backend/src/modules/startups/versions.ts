// What changed in one edit: { field: { from, to } }. Only fields whose value differs are listed.
// Values are plain JSON so they can be stored in profile_versions (BigInt becomes a string).
type JsonScalar = string | number | boolean | null;
export type Changes = Record<string, { from: JsonScalar; to: JsonScalar }>;

function plain(value: unknown): JsonScalar {
  if (value === undefined || value === null) return null;
  return typeof value === 'bigint' ? value.toString() : (value as JsonScalar);
}

export function diffFields(before: Record<string, unknown> | null, after: Record<string, unknown>) {
  const changes: Changes = {};
  for (const [field, newValue] of Object.entries(after)) {
    const from = plain(before?.[field]);
    const to = plain(newValue);
    if (from !== to) changes[field] = { from, to };
  }
  return changes;
}
