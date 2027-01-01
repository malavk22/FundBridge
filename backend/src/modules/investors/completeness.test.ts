import type { InvestorProfile } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { investorCompleteness, sectionShares, type Counts } from './completeness.js';

const empty = {
  investorType: 'ANGEL',
  sebiRegNumber: null,
  isAccredited: false,
  yearsInvesting: null,
  thesis: null,
  mustHaves: null,
  ticketMinPaise: null,
  ticketMaxPaise: null,
  typicalChequePaise: null,
  yearlyBudgetBand: null,
  dealsPerYear: null,
  boardSeat: null,
  followOnPolicy: null,
  decisionProcess: null,
  typicalTimelineDays: null,
  docsUsuallyNeeded: null,
  typicalTerms: null,
  expertise: [],
} as unknown as InvestorProfile;

const noCounts: Counts = { sectorPrefs: 0, stagePrefs: 0, portfolio: 0 };
const pct = (profile: Partial<InvestorProfile>, counts: Partial<Counts> = {}) =>
  investorCompleteness({ ...empty, ...profile }, { ...noCounts, ...counts });

describe('investorCompleteness', () => {
  it('gives a quarter of the basics for the type alone', () => {
    expect(pct({})).toBe(6.25); // 25 x 1/4
  });

  it('splits the basics weight over type, years, expertise and registration', () => {
    expect(pct({ yearsInvesting: 5 })).toBe(12.5);
    expect(pct({ expertise: ['SaaS'] })).toBe(12.5);
    expect(pct({ sebiRegNumber: 'IN/AIF2/20-21/0001' })).toBe(12.5);
    expect(pct({ isAccredited: true })).toBe(12.5);
    // SEBI number and accreditation are one part, not two
    expect(pct({ isAccredited: true, sebiRegNumber: 'IN/AIF2/20-21/0001' })).toBe(12.5);
  });

  it('counts the thesis, the must-haves and one sector and one stage preference', () => {
    expect(pct({ thesis: 'B2B SaaS' }, {})).toBe(6.25 + 6.25);
    expect(pct({}, { sectorPrefs: 3 })).toBe(6.25 + 6.25);
    expect(pct({}, { sectorPrefs: 1, stagePrefs: 1 })).toBe(6.25 + 12.5);
  });

  it('gives the ticket 20 over five fields and the process 10 over six', () => {
    expect(pct({ dealsPerYear: 4 })).toBe(6.25 + 4);
  });

  it('gives the portfolio 20 points once there is one item', () => {
    expect(pct({}, { portfolio: 1 })).toBe(26.25);
  });

  it('is 100 when everything is filled, rounded to two decimals', () => {
    const full = {
      yearsInvesting: 8,
      expertise: ['SaaS'],
      sebiRegNumber: 'IN/AIF2/20-21/0001',
      thesis: 'x',
      mustHaves: 'x',
      ticketMinPaise: 1n,
      ticketMaxPaise: 2n,
      typicalChequePaise: 1n,
      yearlyBudgetBand: 'CR_1_10',
      dealsPerYear: 4,
      boardSeat: 'NEVER',
      followOnPolicy: 'x',
      decisionProcess: 'x',
      typicalTimelineDays: 30,
      docsUsuallyNeeded: 'x',
      typicalTerms: 'x',
    } as Partial<InvestorProfile>;
    expect(pct(full, { sectorPrefs: 1, stagePrefs: 1, portfolio: 1 })).toBe(100);
  });
});

describe('sectionShares', () => {
  it('gives the share of each section from 0 to 1', () => {
    expect(sectionShares(empty, noCounts)).toEqual({
      basics: 0.25,
      thesis: 0,
      ticket: 0,
      portfolio: 0,
      process: 0,
    });
    const shares = sectionShares(
      { ...empty, dealsPerYear: 4, thesis: 'x' },
      { ...noCounts, portfolio: 2 },
    );
    expect(shares).toMatchObject({ thesis: 0.25, ticket: 0.2, portfolio: 1 });
  });

  it('adds up to the same total as investorCompleteness', () => {
    const profile = { ...empty, yearsInvesting: 3, typicalTerms: 'x', dealsPerYear: 1 };
    const counts = { sectorPrefs: 1, stagePrefs: 0, portfolio: 1 };
    const s = sectionShares(profile, counts);
    const total = 25 * s.basics + 25 * s.thesis + 20 * s.ticket + 20 * s.portfolio + 10 * s.process;
    expect(Math.round(total * 100) / 100).toBe(investorCompleteness(profile, counts));
  });
});
