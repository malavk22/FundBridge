// Money is whole paise. The API sends and takes paise as strings of digits, because a JS number loses
// digits above 2^53. All the maths here uses BigInt. Never turn paise into a number.

const MAX_PAISE = 999_999_999_999_999_999n; // 18 digits, the most the API accepts
const PAISE_PER_RUPEE = 100n;
const PAISE_PER_LAKH = 10_000_000n;
const PAISE_PER_CRORE = 1_000_000_000n;

export function paiseFromApi(value: string): bigint {
  return BigInt(value);
}

export function paiseToApi(paise: bigint): string {
  return paise.toString();
}

// What a person types in a rupee field: "12,50,000", "₹ 1.5", "40000.25". Returns null when it is not an amount.
export function rupeesToPaise(input: string): bigint | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const paise = BigInt(match[1]) * PAISE_PER_RUPEE + BigInt((match[2] ?? '').padEnd(2, '0') || '0');
  return paise > MAX_PAISE ? null : paise;
}

// 2 decimals at most, no trailing zeros: 3.5, 40, 1.25
function inUnits(paise: bigint, unit: bigint) {
  const hundredths = (paise * 100n + unit / 2n) / unit; // rounded half up
  const whole = hundredths / 100n;
  const fraction = (hundredths % 100n).toString().padStart(2, '0').replace(/0+$/, '');
  const grouped = whole.toLocaleString('en-IN');
  return { whole, text: fraction ? `${grouped}.${fraction}` : grouped };
}

// "₹3.5 crore", "₹40 lakh", "₹12,500" (docs/08-pages.md)
export function formatRupees(paise: bigint): string {
  if (paise >= PAISE_PER_CRORE) return `₹${inUnits(paise, PAISE_PER_CRORE).text} crore`;
  if (paise >= PAISE_PER_LAKH) {
    const lakh = inUnits(paise, PAISE_PER_LAKH);
    // 99.999 lakh rounds to 100 lakh, which is 1 crore
    if (lakh.whole >= 100n) return '₹1 crore';
    return `₹${lakh.text} lakh`;
  }
  const rupees = (paise + PAISE_PER_RUPEE / 2n) / PAISE_PER_RUPEE;
  if (rupees >= 100_000n) return '₹1 lakh'; // 99,999.995 rounds up to a lakh
  return `₹${rupees.toLocaleString('en-IN')}`;
}

// The edit forms ask for lakh or crore, because that is how founders think about money.
// A typed "1.6" lakh is exactly 16,000,000 paise: the text is split at the dot, never turned into a float.
export type Unit = 'lakh' | 'crore';
const UNIT_PAISE: Record<Unit, bigint> = { lakh: PAISE_PER_LAKH, crore: PAISE_PER_CRORE };
// Decimals that reach down to one paisa: 1 lakh is 10^7 paise and 1 crore is 10^9 paise
const UNIT_DIGITS: Record<Unit, number> = { lakh: 7, crore: 9 };

// "1.6", "12,50", "" -> paise. Returns null for an empty or invalid text.
export function unitToPaise(input: string, unit: Unit): bigint | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  const match = /^(\d+)(?:\.(\d+))?$/.exec(cleaned);
  const fraction = match?.[2] ?? '';
  if (!match || fraction.length > UNIT_DIGITS[unit]) return null;
  // The digits after the dot, filled up with zeros, are exactly the paise below one unit
  const paise =
    BigInt(match[1]) * UNIT_PAISE[unit] + BigInt(fraction.padEnd(UNIT_DIGITS[unit], '0'));
  return paise > MAX_PAISE ? null : paise;
}

// paise -> "1.6" (no trailing zeros). Exact for every amount, down to one paisa.
export function paiseToUnitText(paise: bigint, unit: Unit): string {
  const whole = paise / UNIT_PAISE[unit];
  const fraction = (paise % UNIT_PAISE[unit])
    .toString()
    .padStart(UNIT_DIGITS[unit], '0')
    .replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

// What an amount field starts with. saved is a paise string from the API.
export const amountText = (saved: string | null | undefined, unit: Unit): string =>
  saved ? paiseToUnitText(BigInt(saved), unit) : '';

// What an amount field sends. A field nobody edited sends the saved paise back as they came.
export function amountToApi(text: string, unit: Unit, saved?: string | null): string | null {
  if (!text.trim()) return null;
  if (saved && text === amountText(saved, unit)) return saved;
  const paise = unitToPaise(text, unit);
  return paise === null ? null : paiseToApi(paise);
}

// The height and label of a chart bar: lakh with 2 decimals. For drawing only, never for saving.
export const lakhForChart = (paise: bigint): number => Number((paise + 50_000n) / 100_000n) / 100;
