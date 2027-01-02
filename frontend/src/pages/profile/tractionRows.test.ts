import { describe, expect, it } from 'vitest';
import type { MetricSnapshot } from '../../api/startups';
import {
  growthOf,
  monthLabel,
  nextMonth,
  operationsFor,
  problemIn,
  toRows,
  type Row,
} from './tractionRows';

const snapshot = (
  id: string,
  month: string,
  mrrPaise: string | null,
  customers: number | null,
  burnPaise: string | null,
): MetricSnapshot => ({
  id,
  month,
  mrrPaise,
  customers,
  activeUsers: null,
  burnPaise,
});

const row = (month: string, mrr = '', customers = '', burn = '', id?: string): Row => ({
  key: id ?? `new-${month}`,
  id,
  month,
  mrr,
  customers,
  burn,
});

describe('toRows', () => {
  it('shows the oldest month first, with money in lakh', () => {
    const rows = toRows([
      snapshot('b', '2026-08-01', '19000000', 3450, '39000000'),
      snapshot('a', '2026-07-01', '16000000', 3100, null),
    ]);
    expect(rows.map((r) => r.month)).toEqual(['2026-07', '2026-08']);
    expect(rows[0]).toMatchObject({ id: 'a', mrr: '1.6', customers: '3100', burn: '' });
    expect(rows[1]).toMatchObject({ mrr: '1.9', burn: '3.9' });
  });
});

describe('monthLabel and nextMonth', () => {
  it('writes a month like the design', () => {
    expect(monthLabel('2026-07')).toBe('Jul 2026');
  });

  it('continues after the latest month, also over a year end', () => {
    expect(nextMonth([row('2026-11'), row('2026-12')])).toBe('2027-01');
    expect(nextMonth([row('2026-03')])).toBe('2026-04');
  });

  it('starts at the current month for an empty table', () => {
    expect(nextMonth([], new Date('2026-05-20T10:00:00Z'))).toBe('2026-05');
  });
});

describe('problemIn', () => {
  it('accepts a table with empty cells', () => {
    expect(problemIn([row('2026-07', '1.6', '100', '2'), row('2026-08')])).toBeNull();
  });

  it('names the month with the problem', () => {
    expect(problemIn([row('2026-07', 'abc')])).toBe(
      'Jul 2026: MRR must be an amount in lakh, like 2.5',
    );
    expect(problemIn([row('2026-07', '', '', '1.23456789')])).toMatch(/Jul 2026: Burn/);
    expect(problemIn([row('2026-07', '', '1.5')])).toBe(
      'Jul 2026: customers must be a whole number',
    );
    expect(problemIn([row('')])).toBe('A new row: choose a month');
    expect(problemIn([row('2026-07'), row('2026-07')])).toBe('Jul 2026 is in the table twice');
  });
});

describe('operationsFor', () => {
  const saved = [
    row('2026-07', '1.6', '3100', '3.8', 'a'),
    row('2026-08', '1.9', '3450', '3.9', 'b'),
  ];

  it('sends nothing when nothing changed', () => {
    expect(
      operationsFor(
        saved,
        saved.map((r) => ({ ...r })),
      ),
    ).toEqual([]);
  });

  it('deletes removed rows, updates changed ones, creates new ones, in that order', () => {
    const rows = [{ ...saved[0], mrr: '1.7' }, row('2026-09', '2.2', '3800', '')];
    expect(operationsFor(saved, rows)).toEqual([
      { kind: 'delete', id: 'b' },
      {
        kind: 'update',
        id: 'a',
        body: { mrrPaise: '17000000', customers: 3100, burnPaise: '38000000' },
      },
      {
        kind: 'create',
        body: { month: '2026-09', mrrPaise: '22000000', customers: 3800, burnPaise: null },
      },
    ]);
  });

  it('clears a cell by sending null', () => {
    const rows = [{ ...saved[0], mrr: '' }, saved[1]];
    expect(operationsFor(saved, rows)).toEqual([
      { kind: 'update', id: 'a', body: { mrrPaise: null, customers: 3100, burnPaise: '38000000' } },
    ]);
  });

  it('can remove a month and add it again', () => {
    const rows = [saved[1], row('2026-07', '2', '', '')];
    expect(operationsFor(saved, rows).map((op) => op.kind)).toEqual(['delete', 'create']);
  });
});

describe('growthOf', () => {
  it('is the change of the last MRR against the one before, to one decimal', () => {
    expect(growthOf([row('2026-11', '2.8'), row('2026-12', '3.2')])).toBe('+14.3%');
    expect(growthOf([row('2026-11', '3.2'), row('2026-12', '2.8')])).toBe('-12.5%');
  });

  it('skips months without an MRR, and is empty with fewer than two', () => {
    expect(growthOf([row('2026-10', '2'), row('2026-11'), row('2026-12', '3')])).toBe('+50.0%');
    expect(growthOf([row('2026-12', '3')])).toBeNull();
    expect(growthOf([row('2026-11', '0'), row('2026-12', '3')])).toBeNull();
  });
});
