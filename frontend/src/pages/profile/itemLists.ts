import { formatRupees, paiseToUnitText, unitToPaise } from '../../lib/money';
import { normaliseWebsite } from '../../lib/url';
import { z } from 'zod';
import type { ListOwner, ListPath } from '../../api/startups';

// One list of rows (yearly figures, awards, risks ...) described as data, so one component can edit all of them.
export type FieldKind =
  | 'text'
  | 'textarea'
  | 'select'
  | 'date'
  | 'url'
  | 'lakh'
  | 'crore'
  | 'checkbox'
  | 'number' // a whole number, see range
  | 'decimal' // up to 2 decimals, see range
  | 'tags'; // words separated by commas, sent as a list

export type FieldSpec = {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  max?: number;
  placeholder?: string;
  // A small line under the input
  hint?: string;
  options?: [string, string][];
  // An extra check on top of the kind, for example the form FY25
  pattern?: [RegExp, string];
  // The smallest and largest value of a number or decimal
  range?: [number, number];
  // What a new row starts with (the default is empty, or unticked)
  initial?: string | boolean;
  // Sent when the row is created, not when it is changed
  createOnly?: boolean;
};

export type Item = { id: string } & Record<string, unknown>;
export type Values = Record<string, string | boolean>;

export type ListConfig = {
  path: ListPath;
  owner?: ListOwner; // whose list it is, the default is a startup
  title: string;
  noun: string; // "year", "award": used in "+ Add year"
  empty: string;
  fields: FieldSpec[];
  // The two lines shown for a saved row
  summary: (item: Item) => { title: string; detail: string };
};

const money = (value: unknown) => (typeof value === 'string' ? formatRupees(BigInt(value)) : '');
const label = (options: [string, string][], value: unknown) =>
  options.find(([id]) => id === value)?.[1] ?? '';
const join = (...parts: string[]) => parts.filter(Boolean).join(' · ');

const achievementKinds: [string, string][] = [
  ['AWARD', 'Award'],
  ['INCUBATOR', 'Incubator or accelerator'],
  ['GRANT', 'Grant'],
  ['MEDIA', 'Media coverage'],
  ['PILOT', 'Pilot'],
  ['PARTNERSHIP', 'Partnership'],
  ['TENDER', 'Tender'],
];
const ipKinds: [string, string][] = [
  ['PATENT', 'Patent'],
  ['TRADEMARK', 'Trademark'],
  ['COPYRIGHT', 'Copyright'],
  ['DESIGN', 'Design'],
];
const riskKinds: [string, string][] = [
  ['LEGAL_CASE', 'Legal case'],
  ['LICENCE', 'Licence'],
  ['KEY_RISK', 'Key risk'],
  ['ESG', 'Environment, social or governance'],
];

export const financialsList: ListConfig = {
  path: 'financials',
  title: 'Yearly figures',
  noun: 'year',
  empty: 'Add the revenue of at least one year.',
  fields: [
    {
      name: 'fiscalYear',
      label: 'Financial year',
      kind: 'text',
      required: true,
      placeholder: 'FY25',
      pattern: [/^FY\d{2}$/, 'Use the form FY25'],
    },
    { name: 'revenuePaise', label: 'Revenue (₹ lakh)', kind: 'lakh' },
    { name: 'profitPaise', label: 'Profit (₹ lakh)', kind: 'lakh' },
    { name: 'isAudited', label: 'These figures are audited', kind: 'checkbox' },
  ],
  summary: (item) => ({
    title: String(item.fiscalYear),
    detail: join(
      item.revenuePaise ? `Revenue ${money(item.revenuePaise)}` : '',
      item.profitPaise ? `Profit ${money(item.profitPaise)}` : '',
      item.isAudited ? 'audited' : '',
    ),
  }),
};

export const priorFundingList: ListConfig = {
  path: 'prior-funding',
  title: 'Money raised before',
  noun: 'round',
  empty: 'Nothing added. Skip this if you have not raised money yet.',
  fields: [
    {
      name: 'roundName',
      label: 'Round',
      kind: 'text',
      required: true,
      max: 100,
      placeholder: 'Pre-seed',
    },
    { name: 'amountPaise', label: 'Amount raised (₹ lakh)', kind: 'lakh' },
    { name: 'valuationPaise', label: 'Valuation then (₹ crore)', kind: 'crore' },
    { name: 'date', label: 'Date', kind: 'date' },
    { name: 'investorsText', label: 'Investors', kind: 'textarea', max: 1000 },
  ],
  summary: (item) => ({
    title: String(item.roundName),
    detail: join(
      item.amountPaise ? money(item.amountPaise) : '',
      item.valuationPaise ? `valuation ${money(item.valuationPaise)}` : '',
      typeof item.date === 'string' ? item.date : '',
    ),
  }),
};

export const achievementsList: ListConfig = {
  path: 'achievements',
  title: 'Awards, grants and pilots',
  noun: 'achievement',
  empty: 'Nothing added yet.',
  fields: [
    { name: 'kind', label: 'Type', kind: 'select', required: true, options: achievementKinds },
    { name: 'title', label: 'Title', kind: 'text', required: true, max: 200 },
    { name: 'issuer', label: 'Given by', kind: 'text', max: 200 },
    { name: 'date', label: 'Date', kind: 'date' },
    { name: 'url', label: 'Link', kind: 'url', max: 200, placeholder: 'https://' },
  ],
  summary: (item) => ({
    title: String(item.title),
    detail: join(
      label(achievementKinds, item.kind),
      typeof item.issuer === 'string' ? item.issuer : '',
      typeof item.date === 'string' ? item.date : '',
    ),
  }),
};

export const ipList: ListConfig = {
  path: 'ip',
  title: 'Patents and trademarks',
  noun: 'item',
  empty: 'Nothing added yet.',
  fields: [
    { name: 'kind', label: 'Type', kind: 'select', required: true, options: ipKinds },
    { name: 'title', label: 'Title', kind: 'text', required: true, max: 200 },
    { name: 'number', label: 'Number', kind: 'text', max: 100 },
    {
      name: 'status',
      label: 'Status',
      kind: 'select',
      required: true,
      options: [
        ['FILED', 'Filed'],
        ['GRANTED', 'Granted'],
      ],
    },
  ],
  summary: (item) => ({
    title: String(item.title),
    detail: join(
      label(ipKinds, item.kind),
      item.status === 'GRANTED' ? 'granted' : 'filed',
      typeof item.number === 'string' ? item.number : '',
    ),
  }),
};

export const risksList: ListConfig = {
  path: 'risks',
  title: 'Risks and compliance',
  noun: 'risk',
  empty: 'Nothing added. Investors trust profiles that name their risks.',
  fields: [
    { name: 'kind', label: 'Type', kind: 'select', required: true, options: riskKinds },
    { name: 'description', label: 'What is it', kind: 'textarea', required: true, max: 2000 },
  ],
  summary: (item) => ({
    title: label(riskKinds, item.kind),
    detail: String(item.description),
  }),
};

// --- form values <-> API body ---

export function emptyValues(fields: FieldSpec[]): Values {
  return Object.fromEntries(
    fields.map((f) => [f.name, f.initial ?? (f.kind === 'checkbox' ? false : '')]),
  );
}

export function valuesOf(fields: FieldSpec[], item: Item): Values {
  const values = emptyValues(fields);
  for (const field of fields) {
    const saved = item[field.name];
    if (saved === null || saved === undefined) continue;
    if (field.kind === 'checkbox') values[field.name] = Boolean(saved);
    else if (field.kind === 'lakh' || field.kind === 'crore') {
      values[field.name] = paiseToUnitText(BigInt(String(saved)), field.kind);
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
// A field that only belongs to a new row is left out when a row is changed (isChange).
export function bodyOf(
  fields: FieldSpec[],
  values: Values,
  isChange = false,
): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    if (isChange && field.createOnly) continue;
    const value = values[field.name];
    if (typeof value === 'boolean') body[field.name] = value;
    else if (!value.trim()) body[field.name] = null;
    else if (field.kind === 'lakh' || field.kind === 'crore')
      body[field.name] = String(unitToPaise(value, field.kind));
    else if (field.kind === 'url') body[field.name] = normaliseWebsite(value);
    else if (field.kind === 'number' || field.kind === 'decimal') body[field.name] = Number(value);
    else if (field.kind === 'tags') body[field.name] = tagsOf(value);
    else body[field.name] = value.trim();
  }
  return body;
}
