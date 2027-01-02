import type { Sector, Stage } from '../../api/lookups';
import type { Item, ListConfig } from '../profile/itemLists';

const join = (...parts: string[]) => parts.filter(Boolean).join(' · ');
const nameOf = (options: [string, string][], value: unknown) =>
  options.find(([id]) => id === value)?.[1] ?? '';
const thisYear = new Date().getFullYear();

export const portfolioStatuses: [string, string][] = [
  ['ACTIVE', 'Active'],
  ['ACQUIRED', 'Acquired'],
  ['IPO', 'Listed (IPO)'],
  ['SHUT_DOWN', 'Shut down'],
  ['WRITTEN_OFF', 'Written off'],
];
const amountBands: [string, string][] = [
  ['LT_25L', 'Under ₹25 lakh'],
  ['L25_CR1', '₹25 lakh to ₹1 crore'],
  ['CR_1_5', '₹1 to 5 crore'],
  ['GT_5CR', 'Over ₹5 crore'],
];
const exitKinds: [string, string][] = [
  ['ACQUISITION', 'Acquisition'],
  ['IPO', 'IPO'],
  ['BUYBACK', 'Buyback'],
  ['SECONDARY', 'Secondary sale'],
];

// The main sectors and the stages come from the lookup lists, so the config is made when they are known
export function portfolioList(sectors: Sector[], stages: Stage[]): ListConfig {
  const sectorOptions = sectors.map((sector): [string, string] => [sector.id, sector.name]);
  const stageOptions = stages.map((stage): [string, string] => [stage.id, stage.label]);
  return {
    path: 'portfolio',
    owner: 'investors',
    title: 'Companies you invested in',
    noun: 'company',
    empty: 'Add the companies you have invested in.',
    fields: [
      { name: 'companyName', label: 'Company', kind: 'text', required: true, max: 200 },
      { name: 'sectorId', label: 'Sector', kind: 'select', options: sectorOptions },
      {
        name: 'stageAtEntryId',
        label: 'Stage when you invested',
        kind: 'select',
        options: stageOptions,
      },
      { name: 'year', label: 'Year', kind: 'number', range: [1950, thisYear] },
      { name: 'amountBand', label: 'Amount', kind: 'select', options: amountBands },
      {
        name: 'status',
        label: 'Status',
        kind: 'select',
        required: true,
        options: portfolioStatuses,
        initial: 'ACTIVE',
      },
      { name: 'coInvestorsText', label: 'Co-investors', kind: 'textarea', max: 1000 },
      {
        name: 'isPublic',
        label: 'Show this company on my profile',
        kind: 'checkbox',
        initial: true,
      },
    ],
    summary: (item) => ({
      title: String(item.companyName),
      detail: join(
        nameOf(sectorOptions, item.sectorId),
        nameOf(stageOptions, item.stageAtEntryId),
        item.year ? String(item.year) : '',
        nameOf(portfolioStatuses, item.status),
        item.isPublic === false ? 'private' : '',
      ),
    }),
  };
}

// An exit belongs to one portfolio company, chosen when it is added
export function exitsList(portfolio: Item[]): ListConfig {
  const companies = portfolio.map((item): [string, string] => [item.id, String(item.companyName)]);
  return {
    path: 'exits',
    owner: 'investors',
    title: 'Exits',
    noun: 'exit',
    empty: 'Add an exit when a company you invested in was sold or listed.',
    fields: [
      {
        name: 'portfolioItemId',
        label: 'Company',
        kind: 'select',
        required: true,
        createOnly: true,
        options: companies,
      },
      { name: 'kind', label: 'Type of exit', kind: 'select', required: true, options: exitKinds },
      { name: 'year', label: 'Year', kind: 'number', range: [1950, thisYear] },
      {
        name: 'multiple',
        label: 'Return multiple (times the money)',
        kind: 'decimal',
        range: [0, 999999.99],
      },
    ],
    summary: (item) => ({
      title: `${nameOf(companies, item.portfolioItemId) || 'Company'}: ${nameOf(exitKinds, item.kind)}`,
      detail: join(item.year ? String(item.year) : '', item.multiple ? `${item.multiple}x` : ''),
    }),
  };
}
