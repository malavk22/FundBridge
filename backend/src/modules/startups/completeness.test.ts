import type { StartupProfile } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { startupCompleteness, type RowCounts } from './completeness.js';

const emptyProfile = {
  legalName: 'Krishi Grid Labs',
  entityType: null,
  foundedYear: null,
  tagline: null,
  description: null,
  sectorId: null,
  businessType: null,
  stageId: null,
  locationId: null,
  teamSize: null,
  problem: null,
  solution: null,
  uniqueValue: null,
  revenueModel: null,
  pricing: null,
  targetCustomer: null,
  gtmPlan: null,
  tamPaise: null,
  samPaise: null,
  somPaise: null,
  marketSources: null,
  competitors: null,
} as unknown as StartupProfile;

const fullProfile = {
  ...emptyProfile,
  entityType: 'PVT_LTD',
  foundedYear: 2022,
  tagline: 'x',
  description: 'x',
  sectorId: 'id',
  businessType: 'SAAS',
  stageId: 'id',
  locationId: 'id',
  teamSize: 8,
  problem: 'x',
  solution: 'x',
  uniqueValue: 'x',
  revenueModel: 'x',
  pricing: 'x',
  targetCustomer: 'x',
  gtmPlan: 'x',
  tamPaise: 1n,
  samPaise: 1n,
  somPaise: 1n,
  marketSources: 'x',
  competitors: 'x',
} as unknown as StartupProfile;

const noRows: RowCounts = { founders: 0, metricMonths: 0, financials: 0, rounds: 0 };
const allRows: RowCounts = { founders: 1, metricMonths: 3, financials: 1, rounds: 1 };

describe('startupCompleteness', () => {
  it('gives only the legal name its share when nothing else is filled', () => {
    expect(startupCompleteness(emptyProfile, noRows)).toBe(2); // 1 of 10 basics fields = 2 of 20
  });

  it('gives 100 when every field and every section is filled', () => {
    expect(startupCompleteness(fullProfile, allRows)).toBe(100);
  });

  it('counts the three field sections without any rows: 20 + 15 + 10', () => {
    expect(startupCompleteness(fullProfile, noRows)).toBe(45);
  });

  it('gives the row sections their weight: team 20, financials 10, round 10', () => {
    const base = startupCompleteness(emptyProfile, noRows);

    expect(startupCompleteness(emptyProfile, { ...noRows, founders: 1 })).toBe(base + 20);
    expect(startupCompleteness(emptyProfile, { ...noRows, financials: 1 })).toBe(base + 10);
    expect(startupCompleteness(emptyProfile, { ...noRows, rounds: 1 })).toBe(base + 10);
  });

  it('needs 3 months of metrics before traction counts', () => {
    const base = startupCompleteness(emptyProfile, noRows);

    expect(startupCompleteness(emptyProfile, { ...noRows, metricMonths: 2 })).toBe(base);
    expect(startupCompleteness(emptyProfile, { ...noRows, metricMonths: 3 })).toBe(base + 15);
  });

  it('does not count an empty string as filled', () => {
    const blank = { ...fullProfile, description: '' } as StartupProfile;

    expect(startupCompleteness(blank, noRows)).toBe(43); // 9 of 10 basics fields = 18
  });
});
