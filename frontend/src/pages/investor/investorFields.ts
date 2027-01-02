import { unitToPaise } from '../../lib/money';
import type { Values } from '../profile/itemForm';
import type { FieldSpec } from '../profile/itemLists';

const investorTypes: [string, string][] = [
  ['ANGEL', 'Angel'],
  ['ANGEL_NETWORK', 'Angel network'],
  ['VC_FUND', 'VC fund'],
  ['CVC', 'Corporate VC'],
  ['FAMILY_OFFICE', 'Family office'],
  ['CSR_FUND', 'CSR fund'],
  ['GOVT_SCHEME', 'Government scheme'],
  ['DEBT_LENDER', 'Debt lender'],
  ['INCUBATOR', 'Incubator'],
];

// The tabs that are only fields of the investor profile. Each is saved with one PUT.
type FieldsTab = {
  fields: FieldSpec[];
  // An extra check across fields, returns the problems by field name
  check?: (values: Values) => Record<string, string>;
};

const lakh = (values: Values, name: string) => {
  const text = String(values[name]).trim();
  return text ? unitToPaise(text, 'lakh') : null;
};

// smallest <= typical <= largest, like the server checks
function ticketCheck(values: Values) {
  const low = lakh(values, 'ticketMinPaise');
  const high = lakh(values, 'ticketMaxPaise');
  const typical = lakh(values, 'typicalChequePaise');
  const problems: Record<string, string> = {};
  if (low !== null && high !== null && low > high) {
    problems.ticketMaxPaise = 'Largest ticket cannot be less than the smallest ticket';
  }
  if (typical !== null && low !== null && typical < low) {
    problems.typicalChequePaise = 'Typical cheque cannot be less than the smallest ticket';
  }
  if (typical !== null && high !== null && typical > high) {
    problems.typicalChequePaise = 'Typical cheque cannot be more than the largest ticket';
  }
  return problems;
}

export const fieldTabs: Record<'basics' | 'thesis' | 'ticket' | 'process', FieldsTab> = {
  basics: {
    fields: [
      {
        name: 'investorType',
        label: 'Type of investor',
        kind: 'select',
        required: true,
        options: investorTypes,
      },
      { name: 'yearsInvesting', label: 'Years investing', kind: 'number', range: [0, 80] },
      { name: 'sebiRegNumber', label: 'SEBI registration number', kind: 'text', max: 50 },
      {
        name: 'aifCategory',
        label: 'AIF category',
        kind: 'select',
        options: [
          ['CAT_I', 'Category I'],
          ['CAT_II', 'Category II'],
          ['CAT_III', 'Category III'],
        ],
      },
      {
        name: 'expertise',
        label: 'Areas of expertise',
        kind: 'tags',
        placeholder: 'SaaS, fintech',
        hint: 'Separated by commas',
      },
      { name: 'isAccredited', label: 'Accredited investor', kind: 'checkbox' },
      { name: 'openToInvest', label: 'Open to new investments', kind: 'checkbox', initial: true },
    ],
  },
  thesis: {
    fields: [
      { name: 'thesis', label: 'Investment thesis', kind: 'textarea', max: 5000 },
      { name: 'mustHaves', label: 'Must-haves', kind: 'textarea', max: 2000 },
    ],
  },
  ticket: {
    fields: [
      { name: 'ticketMinPaise', label: 'Smallest ticket (₹ lakh)', kind: 'lakh' },
      { name: 'ticketMaxPaise', label: 'Largest ticket (₹ lakh)', kind: 'lakh' },
      { name: 'typicalChequePaise', label: 'Typical cheque (₹ lakh)', kind: 'lakh' },
      {
        name: 'yearlyBudgetBand',
        label: 'Yearly budget',
        kind: 'select',
        options: [
          ['LT_1CR', 'Under ₹1 crore'],
          ['CR_1_10', '₹1 to 10 crore'],
          ['CR_10_100', '₹10 to 100 crore'],
          ['GT_100CR', 'Over ₹100 crore'],
        ],
      },
      { name: 'dealsPerYear', label: 'Deals per year', kind: 'number', range: [0, 1000] },
    ],
    check: ticketCheck,
  },
  process: {
    fields: [
      {
        name: 'boardSeat',
        label: 'Board seat',
        kind: 'select',
        options: [
          ['NEVER', 'Never'],
          ['SOMETIMES', 'Sometimes'],
          ['ALWAYS', 'Always'],
        ],
      },
      {
        name: 'typicalTimelineDays',
        label: 'Days from first call to money',
        kind: 'number',
        range: [1, 730],
      },
      { name: 'leadsRounds', label: 'Usually leads the round', kind: 'checkbox' },
      { name: 'followOnPolicy', label: 'Follow-on policy', kind: 'textarea', max: 1000 },
      { name: 'decisionProcess', label: 'How you decide', kind: 'textarea', max: 2000 },
      {
        name: 'docsUsuallyNeeded',
        label: 'Documents you usually need',
        kind: 'textarea',
        max: 2000,
      },
      { name: 'typicalTerms', label: 'Typical terms', kind: 'textarea', max: 2000 },
    ],
  },
};
