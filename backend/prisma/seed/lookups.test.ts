import { StageCode } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { citiesByState, docTypes, sectors, stages } from './lookups.data.js';

describe('lookups data', () => {
  it('has every stage code from the schema, in order', () => {
    const codes = stages.map((stage) => stage.code);
    expect(codes).toEqual(Object.values(StageCode));
    expect(stages.map((stage) => stage.sortOrder)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('has the doc type codes used by the docs, with no duplicates', () => {
    const codes = docTypes.map((docType) => docType.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const needed of [
      'INCORPORATION_CERT',
      'DPIIT_CERT',
      'SEBI_CERT',
      'AUDITED_FS',
      'CA_CERT',
      'PAN',
      'GST_CERT',
    ]) {
      expect(codes).toContain(needed);
    }
  });

  it('has about 25 top-level sectors with no duplicate names', () => {
    const names = sectors.map((sector) => sector.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThanOrEqual(20);
    expect(names.length).toBeLessThanOrEqual(30);
  });

  it('has no duplicate sub-sector inside one sector', () => {
    for (const sector of sectors) {
      expect(new Set(sector.children).size).toBe(sector.children.length);
    }
  });

  it('covers 28 states and 8 union territories', () => {
    expect(Object.keys(citiesByState)).toHaveLength(36);
  });

  it('has about 150 cities, each with at least one per state and no duplicates', () => {
    let total = 0;
    for (const [state, cities] of Object.entries(citiesByState)) {
      expect(cities.length, `${state} has no cities`).toBeGreaterThan(0);
      expect(new Set(cities).size, `${state} repeats a city`).toBe(cities.length);
      total += cities.length;
    }
    expect(total).toBeGreaterThanOrEqual(150);
  });

  it('includes the demo city Ahmedabad in Gujarat', () => {
    expect(citiesByState['Gujarat']).toContain('Ahmedabad');
  });
});
