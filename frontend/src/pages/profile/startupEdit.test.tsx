// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { calls, fail, logIn, ok, renderApp, route, userFor } from '../../test/mockApi';

// jsdom has no modal dialogs: these two only set and remove the open attribute
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

const org = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs' };

const basics = {
  legalName: 'Krishi Grid Labs Pvt Ltd',
  entityType: 'PVT_LTD',
  cinOrLlpin: 'U01100GJ2024PTC000001',
  gstin: null,
  dpiitNumber: null,
  udyamNumber: null,
  foundedYear: 2024,
  tagline: 'Prices for farmers',
  description: 'Soil sensors',
  sectorId: 's1',
  subSectorId: 's2',
  businessType: 'SAAS',
  stageId: 'st1',
  locationId: 'l1',
  teamSize: 8,
  website: 'https://krishigrid.in',
  demoVideoUrl: null,
};

const visibility = {
  basics: 'PUBLIC',
  team: 'PUBLIC',
  traction: 'VERIFIED_INVESTORS',
  financials: 'CONNECTIONS_ONLY',
};

function profile(extra: object = {}) {
  return {
    id: 'p1',
    basics,
    product: {
      problem: 'Farmers guess prices',
      solution: null,
      uniqueValue: null,
      revenueModel: null,
      pricing: null,
      targetCustomer: null,
      gtmPlan: null,
      trl: 4,
    },
    market: {
      tamPaise: '1200000000000',
      samPaise: null,
      somPaise: null,
      marketSources: null,
      competitors: null,
    },
    completenessPct: 61.5,
    visibility,
    ...extra,
  };
}

function asFounder(startup: unknown, role = 'FOUNDER_OWNER', permission = 'OWNER') {
  logIn(() => ({ ...userFor(role, org), permission }));
  route('GET /startups/o1', () => ok({ org, profile: startup }));
}

const put = (path: string) => calls.find((call) => call.key === `PUT /api/v1/startups/o1/${path}`);
const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value;

describe('the edit page', () => {
  it('opens on the basics tab and lists the sections', async () => {
    asFounder(profile());
    renderApp('/app/profile/edit');

    expect(await screen.findByRole('heading', { name: 'Basics' })).toBeTruthy();
    expect(screen.getByText('Section 1 of 9')).toBeTruthy();
    const nav = within(screen.getByRole('navigation', { name: 'Profile sections' }));
    for (const name of [
      'Basics',
      'Team',
      'Product',
      'Market',
      'Traction',
      'Financials',
      'Achievements',
      'Risks',
      'Privacy',
    ]) {
      expect(nav.getByRole('link', { name })).toBeTruthy();
    }
    expect(screen.getByText('62')).toBeTruthy(); // completeness, rounded
  });

  it('sends an investor to the dashboard, and an unknown tab to basics', async () => {
    logIn(() => userFor('INVESTOR_OWNER', { id: 'o2', kind: 'INVESTOR', name: 'Blume' }));
    renderApp('/app/profile/edit/basics');
    expect(await screen.findByText(/Hello, Aarav Patel/)).toBeTruthy();
  });

  it('redirects an unknown tab to basics', async () => {
    asFounder(profile());
    renderApp('/app/profile/edit/nonsense');
    expect(await screen.findByText('Section 1 of 9')).toBeTruthy();
  });

  it('asks for the basics first when the profile does not exist yet', async () => {
    asFounder(null);
    renderApp('/app/profile/edit/product');

    expect(await screen.findByText('Start with the basics')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save product' })).toBeNull();
  });

  it('locks the fields for a viewer', async () => {
    asFounder(profile(), 'FOUNDER_MEMBER', 'VIEWER');
    renderApp('/app/profile/edit/basics');

    await screen.findByRole('heading', { name: 'Basics' });
    expect(screen.getByLabelText('Startup name').matches(':disabled')).toBe(true); // locked by the fieldset
    expect(
      (screen.getByRole('button', { name: 'Save basics' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});

describe('basics tab', () => {
  it('starts with the saved values, and saves every field of the section', async () => {
    asFounder(profile());
    route('PUT /startups/o1/basics', () => ok({}));
    renderApp('/app/profile/edit/basics');

    await screen.findByDisplayValue('Krishi Grid Labs Pvt Ltd');
    expect(value('Founded')).toBe('2024');
    fireEvent.change(screen.getByLabelText('Website'), { target: { value: 'krishigrid.com' } });
    fireEvent.change(screen.getByLabelText('GSTIN'), { target: { value: '24ABCDE1234F1Z5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));

    expect(await screen.findByText('✓ Saved')).toBeTruthy();
    expect(put('basics')?.body).toEqual({
      ...basics,
      website: 'https://krishigrid.com',
      gstin: '24ABCDE1234F1Z5',
    });
  });

  it('clears the sub-sector when another sector is chosen', async () => {
    asFounder(profile());
    route('PUT /startups/o1/basics', () => ok({}));
    renderApp('/app/profile/edit/basics');

    await screen.findByDisplayValue('Krishi Grid Labs Pvt Ltd');
    expect(value('Sub-sector')).toBe('s2');
    fireEvent.click(screen.getByRole('button', { name: 'FinTech' }));
    expect(screen.queryByLabelText('Sub-sector')).toBeNull(); // FinTech has none in the test data
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));

    await screen.findByText('✓ Saved');
    expect(put('basics')?.body).toMatchObject({ sectorId: 's3', subSectorId: null });
  });

  it('does not call the server for a bad year or web address', async () => {
    asFounder(profile());
    renderApp('/app/profile/edit/basics');

    await screen.findByDisplayValue('Krishi Grid Labs Pvt Ltd');
    fireEvent.change(screen.getByLabelText('Founded'), { target: { value: '20x4' } });
    fireEvent.change(screen.getByLabelText('Website'), { target: { value: 'not a site' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));

    expect(await screen.findByText(/Enter a whole number from 1800/)).toBeTruthy();
    expect(screen.getByText('Enter a valid web address')).toBeTruthy();
    expect(put('basics')).toBeUndefined();
  });

  it('prefills the name from the organisation when nothing is saved yet', async () => {
    asFounder(null);
    renderApp('/app/profile/edit/basics');
    expect(await screen.findByDisplayValue('Krishi Grid Labs')).toBeTruthy();
  });

  it('shows the server message when saving fails', async () => {
    asFounder(profile());
    route('PUT /startups/o1/basics', () => fail(400, 'VALIDATION_ERROR', 'Unknown sector'));
    renderApp('/app/profile/edit/basics');

    await screen.findByDisplayValue('Krishi Grid Labs Pvt Ltd');
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Unknown sector');
    expect(screen.queryByText('✓ Saved')).toBeNull();
  });
});

describe('who can see this', () => {
  it('saves at once, sending all four settings and keeping financials connected only', async () => {
    asFounder(profile());
    route('PUT /startups/o1/privacy', () => ok({}));
    renderApp('/app/profile/edit/traction');
    route('GET /startups/o1/metrics', () => ok([]));

    fireEvent.click(await screen.findByRole('tab', { name: 'Connected only' }));

    await waitFor(() => expect(put('privacy')).toBeTruthy());
    expect(put('privacy')?.body).toEqual({
      privacyBasics: 'PUBLIC',
      privacyTeam: 'PUBLIC',
      privacyTraction: 'CONNECTIONS_ONLY',
      privacyFinancials: 'CONNECTIONS_ONLY',
    });
  });

  it('changes only its own section: the team setting keeps the others', async () => {
    asFounder(profile());
    route('PUT /startups/o1/privacy', () => ok({}));
    route('GET /startups/o1/founders', () => ok([]));
    renderApp('/app/profile/edit/team');

    fireEvent.click(await screen.findByRole('tab', { name: 'Connected only' }));

    await waitFor(() => expect(put('privacy')).toBeTruthy());
    expect(put('privacy')?.body).toEqual({
      privacyBasics: 'PUBLIC',
      privacyTeam: 'CONNECTIONS_ONLY',
      privacyTraction: 'VERIFIED_INVESTORS',
      privacyFinancials: 'CONNECTIONS_ONLY',
    });
  });

  it('is plain text for an editor who is not an owner', async () => {
    asFounder(profile(), 'FOUNDER_MEMBER', 'EDITOR');
    renderApp('/app/profile/edit/basics');

    expect(await screen.findByText(/only an owner can change this/)).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Everyone' })).toBeNull();
  });
});

describe('product tab', () => {
  it('saves the texts and the level, and sends empty ones as null', async () => {
    asFounder(profile());
    route('PUT /startups/o1/product', () => ok({}));
    renderApp('/app/profile/edit/product');

    expect(await screen.findByDisplayValue('Farmers guess prices')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Your solution'), {
      target: { value: '  A price app  ' },
    });
    fireEvent.change(screen.getByLabelText('How far along is the product'), {
      target: { value: '6' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save product' }));

    expect(await screen.findByText('✓ Saved')).toBeTruthy();
    expect(put('product')?.body).toEqual({
      problem: 'Farmers guess prices',
      solution: 'A price app',
      uniqueValue: null,
      revenueModel: null,
      pricing: null,
      targetCustomer: null,
      gtmPlan: null,
      trl: 6,
    });
  });
});

describe('market tab', () => {
  it('shows the sizes in crore and saves them as paise strings', async () => {
    asFounder(profile());
    route('PUT /startups/o1/market', () => ok({}));
    renderApp('/app/profile/edit/market');

    expect(await screen.findByDisplayValue('1200')).toBeTruthy(); // 1200 crore
    fireEvent.change(screen.getByLabelText(/Market you can serve/), { target: { value: '350.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save market' }));

    expect(await screen.findByText('✓ Saved')).toBeTruthy();
    expect(put('market')?.body).toEqual({
      tamPaise: '1200000000000',
      samPaise: '350500000000',
      somPaise: null,
      marketSources: null,
      competitors: null,
    });
  });

  it('refuses a SAM above the TAM, like the server does', async () => {
    asFounder(profile());
    renderApp('/app/profile/edit/market');

    fireEvent.change(await screen.findByLabelText(/Market you can serve/), {
      target: { value: '5000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save market' }));

    expect(
      await screen.findByText('SAM (market you can serve) cannot be more than TAM (total market)'),
    ).toBeTruthy();
    expect(put('market')).toBeUndefined();
  });
});

describe('team tab', () => {
  const founder = (id: string, fullName: string, equityPct: number | null) => ({
    id,
    fullName,
    roleTitle: 'CEO',
    isFullTime: true,
    yearsExperience: 8,
    domainYears: 4,
    pastStartupsCount: 0,
    pastExitsCount: 0,
    linkedinUrl: null,
    equityPct,
    sortOrder: 0,
  });

  it('lists founders with the equity total, adds one and shows the server message for too much equity', async () => {
    asFounder(profile());
    let list = [founder('f1', 'Aarav Patel', 60)];
    route('GET /startups/o1/founders', () => ok(list));
    renderApp('/app/profile/edit/team');

    expect(await screen.findByText('Aarav Patel')).toBeTruthy();
    expect(screen.getByText('Founders together hold 60% of the equity.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '+ Add founder' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Meera Shah' } });
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'CTO' } });
    fireEvent.change(screen.getByLabelText('Equity held (%)'), { target: { value: '50' } });
    route('POST /startups/o1/founders', () =>
      fail(400, 'VALIDATION_ERROR', 'Founders together cannot hold more than 100% equity'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add founder' }));
    expect((await screen.findByRole('alert')).textContent).toContain('more than 100% equity');

    fireEvent.change(screen.getByLabelText('Equity held (%)'), { target: { value: '30' } });
    route('POST /startups/o1/founders', () => {
      list = [...list, founder('f2', 'Meera Shah', 30)];
      return ok(list[1]);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add founder' }));

    expect(await screen.findByText('Meera Shah')).toBeTruthy();
    const posts = calls.filter((call) => call.key === 'POST /api/v1/startups/o1/founders');
    expect(posts[1].body).toMatchObject({
      fullName: 'Meera Shah',
      roleTitle: 'CTO',
      equityPct: 30,
      isFullTime: true,
      pastStartupsCount: 0,
    });
    expect(await screen.findByText('Founders together hold 90% of the equity.')).toBeTruthy();
  });

  it('edits and removes a founder', async () => {
    asFounder(profile());
    let list = [founder('f1', 'Aarav Patel', 60)];
    route('GET /startups/o1/founders', () => ok(list));
    route('PATCH /startups/o1/founders/f1', () => ok({}));
    route('DELETE /startups/o1/founders/f1', () => {
      list = [];
      return new Response(null, { status: 204 });
    });
    renderApp('/app/profile/edit/team');

    fireEvent.click(await screen.findByRole('button', { name: 'Edit Aarav Patel' }));
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'Chief Executive' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save founder' }));
    await waitFor(() =>
      expect(calls.some((c) => c.key === 'PATCH /api/v1/startups/o1/founders/f1')).toBe(true),
    );
    expect(
      calls.find((c) => c.key === 'PATCH /api/v1/startups/o1/founders/f1')?.body,
    ).toMatchObject({ roleTitle: 'Chief Executive', equityPct: 60 });

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Aarav Patel' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(await screen.findByText('No founders yet')).toBeTruthy();
  });

  it('has no add or edit buttons for a viewer', async () => {
    asFounder(profile(), 'FOUNDER_MEMBER', 'VIEWER');
    route('GET /startups/o1/founders', () => ok([founder('f1', 'Aarav Patel', 60)]));
    renderApp('/app/profile/edit/team');

    expect(await screen.findByText('Aarav Patel')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+ Add founder' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit Aarav Patel' })).toBeNull();
  });
});

describe('traction tab', () => {
  const snap = (id: string, month: string, mrr: string, customers: number, burn: string) => ({
    id,
    month,
    mrrPaise: mrr,
    customers,
    activeUsers: null,
    burnPaise: burn,
  });

  it('shows the months, edits one, adds one, removes one and saves only the differences', async () => {
    asFounder(profile());
    let list = [
      snap('m1', '2026-07-01', '16000000', 3100, '38000000'),
      snap('m2', '2026-08-01', '19000000', 3450, '39000000'),
    ];
    route('GET /startups/o1/metrics', () => ok(list));
    route('PATCH /startups/o1/metrics/m2', () => ok({}));
    route('DELETE /startups/o1/metrics/m1', () => new Response(null, { status: 204 }));
    route('POST /startups/o1/metrics', (body) => {
      list = [list[1], snap('m3', '2026-09-01', '22000000', 3800, '40000000')];
      expect(body).toBeTruthy();
      return ok({});
    });
    renderApp('/app/profile/edit/traction');

    expect(await screen.findByLabelText('MRR for Jul 2026')).toBeTruthy();
    expect((screen.getByLabelText('MRR for Aug 2026') as HTMLInputElement).value).toBe('1.9');
    expect(screen.getByText('+18.8%')).toBeTruthy(); // 1.6 -> 1.9, live preview

    fireEvent.change(screen.getByLabelText('MRR for Aug 2026'), { target: { value: '2.1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove Jul 2026' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add month' }));
    fireEvent.change(screen.getByLabelText('MRR for Sep 2026'), { target: { value: '2.2' } });
    fireEvent.change(screen.getByLabelText('Customers for Sep 2026'), {
      target: { value: '3800' },
    });
    fireEvent.change(screen.getByLabelText('Burn for Sep 2026'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save traction' }));

    expect(await screen.findByText('✓ Saved')).toBeTruthy();
    const sent = calls.filter((c) => /\/metrics/.test(c.key) && !c.key.startsWith('GET'));
    expect(sent.map((c) => c.key)).toEqual([
      'DELETE /api/v1/startups/o1/metrics/m1',
      'PATCH /api/v1/startups/o1/metrics/m2',
      'POST /api/v1/startups/o1/metrics',
    ]);
    expect(sent[1].body).toEqual({ mrrPaise: '21000000', customers: 3450, burnPaise: '39000000' });
    expect(sent[2].body).toEqual({
      month: '2026-09',
      mrrPaise: '22000000',
      customers: 3800,
      burnPaise: '40000000',
    });
    // the table was rebuilt from the server
    expect(screen.queryByLabelText('MRR for Jul 2026')).toBeNull();
    expect(screen.getByLabelText('MRR for Sep 2026')).toBeTruthy();
  });

  it('does not call the server for a bad amount, and names the month', async () => {
    asFounder(profile());
    route('GET /startups/o1/metrics', () =>
      ok([snap('m1', '2026-07-01', '16000000', 3100, '38000000')]),
    );
    renderApp('/app/profile/edit/traction');

    fireEvent.change(await screen.findByLabelText('MRR for Jul 2026'), {
      target: { value: 'lots' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save traction' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Jul 2026: MRR must be an amount in lakh, like 2.5',
    );
    expect(calls.some((c) => /^(PATCH|POST|DELETE) \/api\/v1\/startups/.test(c.key))).toBe(false);
  });

  it('starts again from the server when a save only half worked', async () => {
    asFounder(profile());
    route('GET /startups/o1/metrics', () =>
      ok([snap('m1', '2026-07-01', '16000000', 3100, '38000000')]),
    );
    route('PATCH /startups/o1/metrics/m1', () => fail(400, 'VALIDATION_ERROR', 'Invalid input'));
    renderApp('/app/profile/edit/traction');

    fireEvent.change(await screen.findByLabelText('MRR for Jul 2026'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save traction' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Some changes were not saved: Invalid input',
    );
    expect((screen.getByLabelText('MRR for Jul 2026') as HTMLInputElement).value).toBe('1.6');
    expect(screen.queryByText('✓ Saved')).toBeNull();
  });
});
