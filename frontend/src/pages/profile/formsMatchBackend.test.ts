import { describe, expect, it } from 'vitest';
import { backendProblem } from '../../test/backendSchemas';
import { ids, lookups } from '../../test/mockApi';
import { profileBody } from '../../api/investors';
import { fieldTabs } from '../investor/investorFields';
import { exitsList, portfolioList } from '../investor/investorLists';
import { bodyOf, emptyValues, problemsIn, type Values } from './itemForm';
import {
  achievementsList,
  financialsList,
  ipList,
  priorFundingList,
  risksList,
  type FieldSpec,
} from './itemLists';

const sample: Record<string, string | boolean> = {
  date: '2025-03-01',
  url: 'example.com',
  lakh: '25',
  crore: '2.5',
  checkbox: true,
  decimal: '3.25',
  tags: 'SaaS, fintech',
};

// A form with every field filled: option number n of each select, the longest text, and the
// largest (even n) or smallest (odd n) number
function filled(fields: FieldSpec[], n: number): Values {
  return Object.fromEntries(
    fields.map((field) => {
      if (field.options) return [field.name, field.options[n % field.options.length][0]];
      if (field.name === 'fiscalYear') return [field.name, 'FY25'];
      if (field.kind === 'number') return [field.name, String(field.range![n % 2 === 0 ? 1 : 0])];
      if (field.kind === 'text' || field.kind === 'textarea') {
        return [field.name, 'x'.repeat(field.max ?? 10)];
      }
      return [field.name, sample[field.kind]];
    }),
  );
}
// Only what must be filled, the rest stays empty
function required(fields: FieldSpec[]): Values {
  const all = filled(fields, 0);
  const needed = fields
    .filter((field) => field.required)
    .map((field) => [field.name, all[field.name]]);
  return { ...emptyValues(fields), ...Object.fromEntries(needed) };
}
const mostOptions = (fields: FieldSpec[]) =>
  Math.max(2, ...fields.map((f) => f.options?.length ?? 1));

describe('what the lists send is accepted by the backend schemas', () => {
  const mainSectors = lookups.sectors.filter((sector) => sector.parentId === null);
  const configs = [
    financialsList,
    priorFundingList,
    achievementsList,
    ipList,
    risksList,
    portfolioList(mainSectors, lookups.stages),
    exitsList([{ id: ids.s1, companyName: 'Krishi Grid' }]),
  ];

  it.each(configs.map((config) => [config.path, config] as const))('%s', (path, config) => {
    const url = `/api/v1/${config.owner ?? 'startups'}/o1/${path}`;
    const forms = [required(config.fields)];
    for (let n = 0; n < mostOptions(config.fields); n++) forms.push(filled(config.fields, n));
    for (const values of forms) {
      expect(problemsIn(config.fields, values)).toEqual({});
      expect(backendProblem(`POST ${url}`, bodyOf(config.fields, values))).toBeNull();
      expect(
        backendProblem(`PATCH ${url}/x1`, bodyOf(config.fields, values, { id: 'x1' })),
      ).toBeNull();
    }
  });
});

describe('what the investor field tabs send is accepted by the backend schema', () => {
  it.each(Object.entries(fieldTabs))('%s', (_id, { fields }) => {
    for (let n = 0; n < mostOptions(fields); n++) {
      const values = filled(fields, n);
      expect(problemsIn(fields, values)).toEqual({});
      const body = profileBody(null, { investorType: 'ANGEL', ...bodyOf(fields, values) });
      expect(backendProblem('PUT /api/v1/investors/o1', body)).toBeNull();
    }
  });
});

it('notices a save the backend would refuse', () => {
  const key = 'PUT /api/v1/investors/o1/preferences';
  const row = { kind: 'SECTOR', refId: ids.s1 };
  expect(backendProblem(key, { preferences: [row] })).toBeNull();
  expect(backendProblem(key, { preferences: [{ ...row, value: null }] })).toMatch(
    /Unrecognized key/,
  );
});
