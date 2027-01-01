import type { StartupProfile } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { sectionShares, startupCompleteness, type RowCounts } from './completeness.js';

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

describe('sectionShares', () => {
  it('is 0 for the row sections and the field share for the others when nothing is filled', () => {
    expect(sectionShares(emptyProfile, noRows)).toEqual({
      basics: 0.1, // only the legal name, 1 of 10 fields
      team: 0,
      product: 0,
      market: 0,
      traction: 0,
      financials: 0,
      round: 0,
    });
  });

  it('is 1 for every section that is complete, and traction needs 3 months', () => {
    expect(sectionShares(fullProfile, allRows)).toEqual({
      basics: 1,
      team: 1,
      product: 1,
      market: 1,
      traction: 1,
      financials: 1,
      round: 1,
    });
    expect(sectionShares(fullProfile, { ...allRows, metricMonths: 2 }).traction).toBe(0);
  });

  it('adds up to the same total as startupCompleteness', () => {
    const weights = {
      basics: 20,
      team: 20,
      product: 15,
      market: 10,
      traction: 15,
      financials: 10,
      round: 10,
    };
    const shares = sectionShares(emptyProfile, { ...noRows, founders: 2 });
    const total = Object.entries(weights).reduce(
      (sum, [name, weight]) => sum + weight * shares[name as keyof typeof shares],
      0,
    );
    expect(Math.round(total * 100) / 100).toBe(
      startupCompleteness(emptyProfile, { ...noRows, founders: 2 }),
    );
  });
});
