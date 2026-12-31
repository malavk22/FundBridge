import { z } from 'zod';

// Money is whole paise, kept as BigInt in the database. JSON has no BigInt and a JS number loses
// digits above 2^53, so amounts travel as strings of digits in both directions.

// Request side: "250000000000" -> 250000000000n. At most 18 digits, so it always fits a Postgres bigint.
export const paiseSchema = z
  .string()
  .regex(/^\d{1,18}$/, 'Amount must be whole paise, digits only')
  .transform((digits) => BigInt(digits));

// Response side: set as Express "json replacer" so every res.json turns a BigInt into a string.
export function bigIntToString(_key: string, value: unknown) {
  return typeof value === 'bigint' ? value.toString() : value;
}
