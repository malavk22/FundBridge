import type { UsageCategory, UsageItem } from '../../api/rounds';

export const usageCategories: { id: UsageCategory; label: string }[] = [
  { id: 'PRODUCT', label: 'Product' },
  { id: 'HIRING', label: 'Hiring' },
  { id: 'MARKETING', label: 'Marketing' },
  { id: 'OPERATIONS', label: 'Operations' },
  { id: 'CAPEX', label: 'Equipment' },
  { id: 'OTHER', label: 'Other' },
];

// What is typed for each category, as text
export type UsageValues = Record<UsageCategory, string>;

export function usageValues(items: UsageItem[]): UsageValues {
  const text = (id: UsageCategory) => String(items.find((item) => item.category === id)?.pct ?? '');
  return Object.fromEntries(usageCategories.map(({ id }) => [id, text(id)])) as UsageValues;
}

// Percentages are counted in hundredths (33.33 -> 3333), so adding them up is exact.
// Empty is 0, and null is not a percentage.
export function hundredths(text: string): number | null {
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(text.trim() || '0');
  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : null;
}

export function usageTotal(values: UsageValues): number {
  return usageCategories.reduce((sum, { id }) => sum + (hundredths(values[id]) ?? 0), 0);
}

// Only the categories that are used are sent
export function usageItems(values: UsageValues): UsageItem[] {
  return usageCategories
    .map(({ id }) => ({ category: id, pct: (hundredths(values[id]) ?? 0) / 100 }))
    .filter((item) => item.pct > 0);
}

// "Total 90%. 10% is left." Ready only at exactly 100.
export function totalLine(total: number): string {
  if (total === 10000) return 'Total 100%';
  const gap = Math.abs(10000 - total) / 100;
  return `Total ${total / 100}%. ${total < 10000 ? `${gap}% is left to assign.` : `That is ${gap}% too much.`}`;
}
