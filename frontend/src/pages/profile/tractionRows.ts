import type { MetricSnapshot } from '../../api/startups';
import { amountText, amountToApi, unitToPaise } from '../../lib/money';

// One line of the traction table while it is being edited. Money is typed in lakh.
export type Row = {
  key: string; // stays the same while the row is on screen
  id?: string; // only rows that are already saved
  month: string; // "2026-07"
  mrr: string;
  customers: string;
  burn: string;
  saved?: MetricSnapshot; // what the server holds, for the amounts nobody edits
};

// Oldest month first, like the chart
export function toRows(list: MetricSnapshot[]): Row[] {
  return [...list]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((item) => ({
      key: item.id,
      id: item.id,
      month: item.month.slice(0, 7),
      mrr: amountText(item.mrrPaise, 'lakh'),
      customers: item.customers === null ? '' : String(item.customers),
      burn: amountText(item.burnPaise, 'lakh'),
      saved: item,
    }));
}

const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// "2026-07" -> "Jul 2026"
export const monthLabel = (month: string) =>
  `${monthNames[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;

// The month after the last row, or this month when the table is empty
export function nextMonth(rows: Row[], now = new Date()): string {
  const last = rows
    .map((row) => row.month)
    .sort()
    .at(-1);
  const [year, month] = last
    ? [Number(last.slice(0, 4)), Number(last.slice(5))]
    : [now.getFullYear(), now.getMonth()]; // getMonth() is 0-based, so this is "last month + 1" = this month
  const date = new Date(Date.UTC(year, month, 1));
  return date.toISOString().slice(0, 7);
}

// The first problem in the table as a sentence, or null when it can be saved
export function problemIn(rows: Row[]): string | null {
  const seen = new Set<string>();
  for (const row of rows) {
    const label = row.month ? monthLabel(row.month) : 'A new row';
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(row.month)) return `${label}: choose a month`;
    if (seen.has(row.month)) return `${label} is in the table twice`;
    seen.add(row.month);
    for (const [text, name] of [
      [row.mrr, 'MRR'],
      [row.burn, 'Burn'],
    ]) {
      if (text.trim() && unitToPaise(text, 'lakh') === null)
        return `${label}: ${name} must be an amount in lakh, like 2.5`;
    }
    if (row.customers.trim() && !/^\d{1,9}$/.test(row.customers.trim())) {
      return `${label}: customers must be a whole number`;
    }
  }
  return null;
}

export type Operation =
  | { kind: 'delete'; id: string }
  | { kind: 'update'; id: string; body: object }
  | { kind: 'create'; body: object };

const fieldsOf = (row: Row) => ({
  mrrPaise: amountToApi(row.mrr, 'lakh', row.saved?.mrrPaise),
  customers: row.customers.trim() ? Number(row.customers) : null,
  burnPaise: amountToApi(row.burn, 'lakh', row.saved?.burnPaise),
});

// What to send so the server ends up with `rows`: deletes first (a month can be removed and added again),
// then changes to saved rows (only rows that differ), then new rows.
export function operationsFor(saved: Row[], rows: Row[]): Operation[] {
  const ops: Operation[] = [];
  const keep = new Set(rows.map((row) => row.id).filter(Boolean));
  for (const row of saved)
    if (row.id && !keep.has(row.id)) ops.push({ kind: 'delete', id: row.id });
  for (const row of rows) {
    const before = saved.find((item) => item.id === row.id);
    if (row.id && before) {
      if (
        before.mrr !== row.mrr ||
        before.customers !== row.customers ||
        before.burn !== row.burn
      ) {
        ops.push({ kind: 'update', id: row.id, body: fieldsOf(row) });
      }
    }
  }
  for (const row of rows)
    if (!row.id) ops.push({ kind: 'create', body: { month: row.month, ...fieldsOf(row) } });
  return ops;
}

// Month-on-month growth of MRR in percent with one decimal, from the last two months that have an MRR
export function growthOf(rows: Row[]): string | null {
  const withMrr = rows.filter((row) => row.mrr.trim() && unitToPaise(row.mrr, 'lakh') !== null);
  if (withMrr.length < 2) return null;
  const last = unitToPaise(withMrr[withMrr.length - 1].mrr, 'lakh')!;
  const before = unitToPaise(withMrr[withMrr.length - 2].mrr, 'lakh')!;
  if (before === 0n) return null;
  const diff = last - before;
  const size = diff < 0n ? -diff : diff;
  const tenths = (size * 2000n + before) / (2n * before); // rounded half up
  const value = (diff < 0n ? -Number(tenths) : Number(tenths)) / 10;
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}
