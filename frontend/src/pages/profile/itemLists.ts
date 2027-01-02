import { formatRupees } from '../../lib/money';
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
