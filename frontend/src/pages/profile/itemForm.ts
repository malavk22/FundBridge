import { z } from 'zod';
import { amountText, amountToApi, unitToPaise } from '../../lib/money';
import { normaliseWebsite } from '../../lib/url';
import type { FieldSpec } from './itemLists';

// Turns saved values into what the inputs show, checks them, and makes the body for the API.
// Every form that is described with FieldSpecs uses these.
export type Values = Record<string, string | boolean>;
type Saved = Record<string, unknown>;

export function emptyValues(fields: FieldSpec[]): Values {
  return Object.fromEntries(
    fields.map((f) => [f.name, f.initial ?? (f.kind === 'checkbox' ? false : '')]),
  );
}

export function valuesOf(fields: FieldSpec[], item: Saved): Values {
  const values = emptyValues(fields);
  for (const field of fields) {
    const saved = item[field.name];
    if (saved === null || saved === undefined) continue;
    if (field.kind === 'checkbox') values[field.name] = Boolean(saved);
    else if (field.kind === 'lakh' || field.kind === 'crore') {
      values[field.name] = amountText(String(saved), field.kind);
    } else if (field.kind === 'tags') values[field.name] = (saved as string[]).join(', ');
    else values[field.name] = String(saved);
  }
  return values;
}

export function problemsIn(fields: FieldSpec[], values: Values): Record<string, string> {
  const problems: Record<string, string> = {};
  for (const field of fields) {
    const value = values[field.name];
    if (typeof value !== 'string') continue;
    const text = value.trim();
    if (!text) {
      if (field.required) problems[field.name] = `Enter ${field.label.toLowerCase()}`;
      continue;
    }
    if (field.max && text.length > field.max)
      problems[field.name] = `Use ${field.max} characters or fewer`;
    else if (field.pattern && !field.pattern[0].test(text)) problems[field.name] = field.pattern[1];
    else if (
      (field.kind === 'lakh' || field.kind === 'crore') &&
      unitToPaise(text, field.kind) === null
    ) {
      problems[field.name] = `Enter an amount in ${field.kind}, like 2.5`;
    } else if (field.kind === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(text))
      problems[field.name] = 'Choose a date';
    else if (field.kind === 'url' && !z.url().safeParse(normaliseWebsite(text)).success) {
      problems[field.name] = 'Enter a valid web address';
    } else if (field.kind === 'number' || field.kind === 'decimal') {
      const problem = numberProblem(field, text);
      if (problem) problems[field.name] = problem;
    } else if (field.kind === 'tags' && tagsOf(text).some((tag) => tag.length > 50)) {
      problems[field.name] = 'Each word can have 50 characters at most';
    } else if (field.kind === 'tags' && tagsOf(text).length > 20) {
      problems[field.name] = 'Use 20 words or fewer';
    }
  }
  return problems;
}

const tagsOf = (text: string) =>
  text
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);

function numberProblem(field: FieldSpec, text: string): string | null {
  const whole = field.kind === 'number';
  if (!(whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(text)) {
    return whole ? 'Enter a whole number' : 'Enter a number like 2.5';
  }
  const [low, high] = field.range ?? [0, Number.MAX_SAFE_INTEGER];
  const value = Number(text);
  return value < low || value > high ? `Enter a number from ${low} to ${high}` : null;
}

// Empty text is sent as null, so a cleared field is cleared on the server too.
// saved is what the form started with, null for a new row. A field that only belongs to a new row
// is left out when there is one.
export function bodyOf(
  fields: FieldSpec[],
  values: Values,
  saved: Saved | null = null,
): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    if (saved && field.createOnly) continue;
    const value = values[field.name];
    if (typeof value === 'boolean') body[field.name] = value;
    else if (!value.trim()) body[field.name] = null;
    else if (field.kind === 'lakh' || field.kind === 'crore')
      body[field.name] = amountToApi(value, field.kind, saved?.[field.name] as string | null);
    else if (field.kind === 'url') body[field.name] = normaliseWebsite(value);
    else if (field.kind === 'number' || field.kind === 'decimal') body[field.name] = Number(value);
    else if (field.kind === 'tags') body[field.name] = tagsOf(value);
    else body[field.name] = value.trim();
  }
  return body;
}
