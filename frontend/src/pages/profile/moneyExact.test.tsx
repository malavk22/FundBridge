// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calls, logIn, ok, renderApp, route, userFor } from '../../test/mockApi';

// A form must never change a saved amount. Every form with money is opened with an odd amount, another
// field is edited and saved, and the same paise must go back to the server.
const startupOrg = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs' };
const investorOrg = { id: 'o2', kind: 'INVESTOR', name: 'Blume Angels' };

function asFounder(market: object | null = null) {
  logIn(() => userFor('FOUNDER_OWNER', startupOrg));
  const profile = { id: 'p1', basics: null, product: null, market, completenessPct: 10 };
  route('GET /startups/o1', () => ok({ org: startupOrg, profile }));
}

type Form = {
  name: string;
  fields: string[]; // the money fields, all saved with the same amount
  page: string;
  load: (money: Record<string, string>) => void;
  edit: () => Promise<void>; // changes something that is not money, and saves
  save: string;
};

const type = async (label: string, value: string) =>
  fireEvent.change(await screen.findByLabelText(label), { target: { value } });
const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }));

const forms: Form[] = [
  {
    name: 'market',
    fields: ['tamPaise', 'samPaise', 'somPaise'],
    page: '/app/profile/edit/market',
    load: (money) => asFounder({ ...money, marketSources: null, competitors: null }),
    edit: async () => {
      await type('Competitors', 'Two others');
      await click(/^Save market/);
    },
    save: 'PUT /startups/o1/market',
  },
  {
    name: 'traction',
    fields: ['mrrPaise', 'burnPaise'],
    page: '/app/profile/edit/traction',
    load: (money) => {
      asFounder();
      const month = { id: 'm1', month: '2026-12-01', customers: 10, activeUsers: null };
      route('GET /startups/o1/metrics', () => ok([{ ...month, ...money }]));
    },
    edit: async () => {
      await type('Customers for Dec 2026', '11');
      await click(/^Save traction/);
    },
    save: 'PATCH /startups/o1/metrics/m1',
  },
  {
    name: 'yearly figures',
    fields: ['revenuePaise', 'profitPaise'],
    page: '/app/profile/edit/financials',
    load: (money) => {
      asFounder();
      const year = { id: 'f1', fiscalYear: 'FY25', isAudited: false };
      route('GET /startups/o1/financials', () => ok([{ ...year, ...money }]));
      route('GET /startups/o1/prior-funding', () => ok([]));
    },
    edit: async () => {
      await click('Edit FY25');
      fireEvent.click(await screen.findByLabelText('These figures are audited'));
      await click('Save changes');
    },
    save: 'PATCH /startups/o1/financials/f1',
  },
  {
    name: 'prior funding',
    fields: ['amountPaise', 'valuationPaise'],
    page: '/app/profile/edit/financials',
    load: (money) => {
      asFounder();
      const round = { id: 'x1', roundName: 'Pre-seed', date: null, investorsText: null };
      route('GET /startups/o1/prior-funding', () => ok([{ ...round, ...money }]));
      route('GET /startups/o1/financials', () => ok([]));
    },
    edit: async () => {
      await click('Edit Pre-seed');
      await type('Investors', 'Two angels');
      await click('Save changes');
    },
    save: 'PATCH /startups/o1/prior-funding/x1',
  },
  {
    name: 'funding round',
    fields: ['amountPaise', 'minTicketPaise', 'preMoneyPaise'],
    page: '/app/round',
    load: (money) => {
      asFounder();
      const round = {
        id: 'r1',
        status: 'DRAFT',
        instrument: 'EQUITY',
        closeDate: null,
        milestones: null,
        exitRoute: null,
        openedAt: null,
        closedAt: null,
        fundUsage: [],
      };
      route('GET /startups/o1/rounds', () => ok([{ ...round, ...money }]));
    },
    edit: async () => {
      await type('What this money will achieve', 'Reach 200 villages');
      await click('Save round details');
    },
    save: 'PATCH /rounds/r1',
  },
  {
    name: 'investor ticket',
    fields: ['ticketMinPaise', 'ticketMaxPaise', 'typicalChequePaise'],
    page: '/app/profile/edit/ticket',
    load: (money) => {
      logIn(() => userFor('INVESTOR_OWNER', investorOrg));
      const profile = { id: 'p2', investorType: 'ANGEL', preferences: [], ...money };
      route('GET /investors/o2', () => ok({ org: investorOrg, profile }));
    },
    edit: async () => {
      await type('Deals per year', '4');
      await click(/^Save ticket/);
    },
    save: 'PUT /investors/o2',
  },
];

const amounts = [
  ['₹1,23,45,678.90', '1234567890'],
  ['₹999.99', '99999'],
];

describe.each(forms)('the $name form', ({ fields, page, load, edit, save }) => {
  it.each(amounts)('sends %s back as the same paise', async (_text, paise) => {
    const money = Object.fromEntries(fields.map((field) => [field, paise]));
    load(money);
    // Only what is sent matters here, so the answer is just the same amounts
    route(save, () => ok({ id: 'r1', status: 'DRAFT', preferences: [], fundUsage: [], ...money }));
    renderApp(page);
    await edit();

    const [method, path] = save.split(' ');
    const sent = () => calls.find((call) => call.key === `${method} /api/v1${path}`);
    await waitFor(() => expect(sent()).toBeTruthy());
    expect(sent()!.body).toMatchObject(money);
  });
});
