import { unitToPaise } from '../../lib/money';
import type { Values } from '../profile/itemForm';
import type { FieldSpec } from '../profile/itemLists';

export const instruments: [string, string][] = [
  ['EQUITY', 'Equity'],
  ['SAFE', 'SAFE'],
  ['CONVERTIBLE_NOTE', 'Convertible note'],
  ['DEBT', 'Debt'],
  ['GRANT', 'Grant'],
];

export const roundFields: FieldSpec[] = [
  { name: 'amountPaise', label: 'Amount to raise (₹ crore)', kind: 'crore', required: true },
  { name: 'minTicketPaise', label: 'Minimum ticket (₹ lakh)', kind: 'lakh', required: true },
  {
    name: 'instrument',
    label: 'Instrument',
    kind: 'select',
    required: true,
    options: instruments,
  },
  {
    name: 'preMoneyPaise',
    label: 'Pre-money valuation (₹ crore)',
    kind: 'crore',
    hint: 'Optional',
  },
  { name: 'closeDate', label: 'Close date', kind: 'date', hint: 'Optional' },
  {
    name: 'milestones',
    label: 'What this money will achieve',
    kind: 'textarea',
    max: 5000,
  },
  { name: 'exitRoute', label: 'How investors could exit', kind: 'textarea', max: 2000 },
];

// The checks the server also makes: both amounts above zero, and the ticket not above the round
export function amountProblems(values: Values): Record<string, string> {
  const amount = unitToPaise(String(values.amountPaise), 'crore');
  const ticket = unitToPaise(String(values.minTicketPaise), 'lakh');
  const problems: Record<string, string> = {};
  if (amount === 0n) problems.amountPaise = 'Enter an amount above zero';
  if (ticket === 0n) problems.minTicketPaise = 'Enter an amount above zero';
  else if (amount && ticket && ticket > amount) {
    problems.minTicketPaise = 'This cannot be more than the amount to raise';
  }
  return problems;
}
