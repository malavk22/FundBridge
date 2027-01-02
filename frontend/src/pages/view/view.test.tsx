// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { roundDisclaimer } from '../../lib/disclaimer';
import { calls, fail, ids, logIn, ok, renderApp, route, userFor } from '../../test/mockApi';
import { UserLink } from './ViewCard';

const startupOrg = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs', city: null, state: null };
const investorOrg = {
  id: 'o2',
  kind: 'INVESTOR',
  name: 'Western Seed Fund',
  city: 'Ahmedabad',
  state: 'Gujarat',
};
const basics = {
  legalName: 'Krishi Grid Labs Pvt Ltd',
  foundedYear: 2024,
  tagline: 'Fair prices for farmers',
  description: null,
  sectorId: ids.s1,
  businessType: 'B2B2C',
  stageId: ids.st2,
  locationId: ids.l1,
  teamSize: 8,
  website: 'https://krishigrid.in',
  demoVideoUrl: null,
};
const openRound = {
  id: 'r1',
  status: 'OPEN',
  amountPaise: '400000000',
  instrument: 'EQUITY',
  preMoneyPaise: '3500000000',
  minTicketPaise: '50000000',
  closeDate: '2027-02-28',
  milestones: 'Reach 200 villages',
  exitRoute: null,
  fundUsage: [
    { category: 'PRODUCT', pct: 60 },
    { category: 'HIRING', pct: 40 },
  ],
};
const founder = {
  id: 'f1',
  fullName: 'Asha Patel',
  roleTitle: 'CEO',
  isFullTime: true,
  yearsExperience: 6,
  domainYears: null,
  education: [{ degree: 'B.Tech', institution: 'IIT', year: 2016 }],
  pastRoles: null,
  pastStartupsCount: 1,
  pastExitsCount: 0,
  linkedinUrl: null,
  equityPct: 60,
};
const counts = { id: 'm1', month: '2026-12-01', customers: 4800, activeUsers: 3100 };

function startup(locked: string[], months: object[] = [counts]) {
  const profile = { id: 'p1', basics, product: null, market: null, locked };
  route('GET /startups/o1', () => ok({ org: startupOrg, profile }));
  route('GET /startups/o1/rounds', () => ok([openRound]));
  route('GET /startups/o1/founders', () => ok([founder]));
  route('GET /startups/o1/metrics', () => ok(months));
  route('GET /startups/o1/achievements', () => ok([]));
  route('GET /startups/o1/ip', () => ok([]));
}
const asInvestor = () => logIn(() => userFor('INVESTOR_OWNER', investorOrg));
const asFounder = () => logIn(() => userFor('FOUNDER_OWNER', startupOrg));
const asked = (key: string) => calls.some((call) => call.key === `GET /api/v1/${key}`);
const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));

describe('the startup profile, seen by an investor', () => {
  it('shows the header, the round, the team and the disclaimer', async () => {
    asInvestor();
    startup(['financials']);
    renderApp('/app/startups/o1');

    expect(await screen.findByRole('heading', { name: 'Krishi Grid Labs' })).toBeTruthy();
    expect(
      await screen.findByText('AgriTech · B2B2C · Seed · Ahmedabad, Gujarat · Founded 2024'),
    ).toBeTruthy();
    expect(await screen.findByText('₹40 lakh')).toBeTruthy();
    expect(screen.getByText('Equity · Pre-money ₹3.5 crore · Min ticket ₹5 lakh')).toBeTruthy();
    expect(screen.getByText('Closes 28 Feb 2027')).toBeTruthy();
    expect(await screen.findByText('Asha Patel · CEO')).toBeTruthy();
    expect(screen.getByText(roundDisclaimer)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Edit profile' })).toBeNull();
  });

  it('shows customers but locks MRR and burn when the server leaves the money out', async () => {
    asInvestor();
    startup(['financials']);
    renderApp('/app/startups/o1?tab=traction');
    expect(await screen.findByText('4,800')).toBeTruthy();
    expect(screen.getByText('MRR and burn are locked')).toBeTruthy();
    expect(screen.queryByText('MRR')).toBeNull();
  });

  it('a locked section says when it unlocks, and its list is not even asked for', async () => {
    asInvestor();
    startup(['team', 'financials']);
    renderApp('/app/startups/o1');
    await screen.findByText('Team and Financials are locked');

    tab('Team · locked');
    expect(screen.getByText('Team is locked')).toBeTruthy();
    tab('Financials · locked');
    expect(screen.getByText('Financials are locked')).toBeTruthy();
    expect(screen.getAllByText('Unlocks after connection.').length).toBeGreaterThan(1);
    expect(asked('startups/o1/founders')).toBe(false);
    expect(asked('startups/o1/financials')).toBe(false);
  });

  it('the round tab has the terms and the use of funds', async () => {
    asInvestor();
    startup(['financials']);
    renderApp('/app/startups/o1?tab=round');
    expect(await screen.findByText('Reach 200 villages')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Use of funds: Product 60%, Hiring 40%' })).toBeTruthy();
  });

  it('says the round could not be loaded, and never that there is none', async () => {
    asInvestor();
    startup(['financials']);
    route('GET /startups/o1/rounds', () => fail(500, 'INTERNAL'));
    renderApp('/app/startups/o1');
    expect(await screen.findByText('Could not load the funding round')).toBeTruthy();

    tab('Funding round');
    expect(screen.getAllByText('Could not load the funding round')).toHaveLength(1);
    expect(screen.queryByText('There is no open round right now.')).toBeNull();
  });

  it('says so when the startup does not exist', async () => {
    asInvestor();
    route('GET /startups/nope', () => fail(404, 'NOT_FOUND'));
    route('GET /startups/nope/rounds', () => fail(404, 'NOT_FOUND'));
    renderApp('/app/startups/nope');
    expect(await screen.findByText('This startup was not found')).toBeTruthy();
  });
});

describe('the startup profile, seen by its own team', () => {
  it('has nothing locked, shows the money, and links to the edit page', async () => {
    asFounder();
    const money = { mrrPaise: '32000000', burnPaise: '41000000' };
    startup([], [{ ...counts, ...money }]);
    renderApp('/app/startups/o1');
    expect(await screen.findByText('₹3.2 lakh')).toBeTruthy();
    expect(screen.getByText('₹4.1 lakh')).toBeTruthy();
    expect(screen.queryByText(/Unlocks after connection/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Edit profile' })).toBeTruthy();
  });
});

describe('the investor profile, seen by a founder', () => {
  const profile = {
    id: 'i1',
    investorType: 'VC_FUND',
    yearsInvesting: 7,
    openToInvest: true,
    leadsRounds: false,
    thesis: 'Early teams building for Bharat',
    mustHaves: 'Real revenue',
    ticketMinPaise: '250000000',
    ticketMaxPaise: '1000000000',
    typicalChequePaise: null,
    decisionProcess: 'Two calls, then a partner meeting',
    expertise: ['SaaS'],
    preferences: [
      { kind: 'SECTOR', refId: ids.s1, value: null },
      { kind: 'STAGE', refId: ids.st2, value: null },
      { kind: 'AVOID_SECTOR', refId: ids.s3, value: null },
      { kind: 'INSTRUMENT', refId: null, value: 'SAFE' },
    ],
  };
  const company = { id: 'c1', companyName: 'Paybook', sectorId: ids.s3, year: 2021, status: 'IPO' };

  function investor(saved: object | null = profile) {
    asFounder();
    route('GET /investors/o2', () => ok({ org: investorOrg, profile: saved }));
    route('GET /investors/o2/portfolio', () => ok([company]));
    route('GET /investors/o2/exits', () =>
      ok([{ id: 'e1', portfolioItemId: 'c1', kind: 'IPO', year: 2025, multiple: 3.1 }]),
    );
  }

  it('shows the thesis, the ticket, the preferences and the portfolio', async () => {
    investor();
    renderApp('/app/investors/o2');
    expect(
      await screen.findByText('VC fund · Ahmedabad, Gujarat · 7 years investing'),
    ).toBeTruthy();
    expect(screen.getByText('Open to invest')).toBeTruthy();
    expect(screen.getByText('₹25 lakh – ₹1 crore')).toBeTruthy();
    expect(await screen.findByText('AgriTech')).toBeTruthy();
    const table = within(await screen.findByRole('table'));
    expect(table.getByText('Paybook')).toBeTruthy();
    expect(table.getByText('Listed (IPO)')).toBeTruthy();
  });

  it('the other tabs: thesis in full, exits and process', async () => {
    investor();
    renderApp('/app/investors/o2?tab=thesis');
    expect(await screen.findByText('Real revenue')).toBeTruthy();
    expect(screen.getByText('SAFE')).toBeTruthy();
    tab('Exits');
    expect(await screen.findByText('Paybook: IPO')).toBeTruthy();
    tab('Process');
    expect(screen.getByText('Two calls, then a partner meeting')).toBeTruthy();
  });

  it('says so when the profile is still empty', async () => {
    investor(null);
    renderApp('/app/investors/o2');
    expect(await screen.findByText('Nothing here yet')).toBeTruthy();
  });
});

it('a link typed by a user is only clickable when it is http or https', () => {
  render(
    <>
      <UserLink url="javascript:alert(1)" />
      <UserLink url="https://www.krishigrid.in/" />
    </>,
  );
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(screen.getByRole('link', { name: 'krishigrid.in' })).toBeTruthy();
});
