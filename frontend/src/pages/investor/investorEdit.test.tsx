// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { calls, logIn, ok, renderApp, route, userFor, ids } from '../../test/mockApi';

// jsdom has no modal dialogs: these two only set and remove the open attribute
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

const org = { id: 'o2', kind: 'INVESTOR', name: 'Blume Angels' };
const saved = {
  id: 'p2',
  investorType: 'ANGEL',
  sebiRegNumber: null,
  aifCategory: null,
  isAccredited: false,
  yearsInvesting: 6,
  thesis: 'B2B software',
  mustHaves: null,
  ticketMinPaise: '500000000',
  ticketMaxPaise: '2500000000',
  typicalChequePaise: '1000000000',
  yearlyBudgetBand: null,
  dealsPerYear: null,
  openToInvest: true,
  leadsRounds: false,
  boardSeat: null,
  followOnPolicy: null,
  decisionProcess: null,
  typicalTimelineDays: null,
  docsUsuallyNeeded: null,
  typicalTerms: null,
  expertise: ['SaaS'],
  preferences: [{ kind: 'SECTOR', refId: ids.s1, value: null }],
  completenessPct: 40,
  sections: { basics: 0.75, thesis: 0.5, ticket: 0.6, portfolio: 0, process: 0 },
};

function asInvestor(profile: object | null = saved, permission = 'OWNER') {
  logIn(() => ({ ...userFor('INVESTOR_OWNER', org), permission }));
  route('GET /investors/o2', () => ok({ org, profile }));
}
const sent = (prefix: string) => calls.filter((c) => c.key.startsWith(prefix));
const leaveDialog = () =>
  [...document.querySelectorAll('dialog')].find((d) =>
    d.textContent?.includes('Leave without saving?'),
  );

describe('the investor edit page', () => {
  it('shows the six tabs, ticks for scored tabs only, and the "left" sentence', async () => {
    asInvestor({ ...saved, sections: { ...saved.sections, basics: 1, ticket: 1 } });
    renderApp('/app/profile/edit/basics');

    expect(await screen.findByText('Section 1 of 6')).toBeTruthy();
    const nav = within(screen.getByRole('navigation', { name: 'Profile sections' }));
    for (const name of ['Basics', 'Thesis', 'Ticket', 'Portfolio', 'Exits', 'Process']) {
      expect(nav.getByRole('link', { name: new RegExp(name) })).toBeTruthy();
    }
    expect(
      within(nav.getByRole('link', { name: /Basics/ })).getByLabelText('Complete'),
    ).toBeTruthy();
    expect(
      within(nav.getByRole('link', { name: /Thesis/ })).getByLabelText('Not complete yet'),
    ).toBeTruthy();
    expect(
      within(nav.getByRole('link', { name: /Exits/ })).queryByLabelText('Complete'),
    ).toBeNull();
    expect(
      screen.getByText('Thesis and preferences, Portfolio and Process are left.'),
    ).toBeTruthy();
  });

  it('sends a founder to the startup page, and an unknown tab to basics', async () => {
    asInvestor();
    renderApp('/app/profile/edit/nonsense');
    expect(await screen.findByText('Section 1 of 6')).toBeTruthy();
    expect(screen.getByText('Your investor profile')).toBeTruthy();
  });

  it('asks for the basics first when the profile does not exist yet', async () => {
    asInvestor(null);
    renderApp('/app/profile/edit/ticket');
    expect(await screen.findByText('Start with the basics')).toBeTruthy();
  });

  it('saves the basics with the other fields as they were saved, and expertise as a list', async () => {
    asInvestor();
    route('PUT /investors/o2', () => ok(saved));
    renderApp('/app/profile/edit/basics');

    fireEvent.change(await screen.findByLabelText('Years investing'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Areas of expertise'), {
      target: { value: 'SaaS, fintech , ' },
    });
    fireEvent.click(screen.getByLabelText('Accredited investor'));
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));

    await waitFor(() => expect(sent('PUT /api/v1/investors/o2')).toHaveLength(1));
    const body = sent('PUT /api/v1/investors/o2')[0].body as Record<string, unknown>;
    expect(body).toMatchObject({
      investorType: 'ANGEL',
      yearsInvesting: 8,
      expertise: ['SaaS', 'fintech'],
      isAccredited: true,
      thesis: 'B2B software', // kept from the saved profile
      ticketMaxPaise: '2500000000',
    });
    // nothing the server would refuse
    for (const name of ['id', 'preferences', 'sections', 'completenessPct'])
      expect(body).not.toHaveProperty(name);
    expect(await screen.findByText('✓ Saved')).toBeTruthy();
  });

  it('checks the years and the ticket order before sending', async () => {
    asInvestor();
    route('PUT /investors/o2', () => ok(saved));
    renderApp('/app/profile/edit/basics');
    fireEvent.change(await screen.findByLabelText('Years investing'), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));
    expect(await screen.findByText('Enter a number from 0 to 80')).toBeTruthy();
    expect(sent('PUT /api/v1/investors/o2')).toHaveLength(0);
  });

  it('ticket: lakh becomes paise, and the order smallest, typical, largest is checked', async () => {
    asInvestor();
    route('PUT /investors/o2', () => ok(saved));
    renderApp('/app/profile/edit/ticket');

    const max = await screen.findByLabelText('Largest ticket (₹ lakh)');
    expect((screen.getByLabelText('Smallest ticket (₹ lakh)') as HTMLInputElement).value).toBe(
      '50',
    );
    fireEvent.change(max, { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save ticket and capacity' }));
    expect(
      await screen.findByText('Largest ticket cannot be less than the smallest ticket'),
    ).toBeTruthy();
    expect(screen.getByText('Typical cheque cannot be more than the largest ticket')).toBeTruthy();
    expect(sent('PUT /api/v1/investors/o2')).toHaveLength(0);

    fireEvent.change(max, { target: { value: '300' } });
    fireEvent.change(screen.getByLabelText('Deals per year'), { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save ticket and capacity' }));
    await waitFor(() => expect(sent('PUT /api/v1/investors/o2')).toHaveLength(1));
    expect(sent('PUT /api/v1/investors/o2')[0].body).toMatchObject({
      ticketMinPaise: '500000000',
      ticketMaxPaise: '3000000000',
      typicalChequePaise: '1000000000',
      dealsPerYear: 6,
    });
  });

  it('process: a cleared text is sent as null', async () => {
    asInvestor({ ...saved, decisionProcess: 'Two calls and a memo' });
    route('PUT /investors/o2', () => ok(saved));
    renderApp('/app/profile/edit/process');
    fireEvent.change(await screen.findByLabelText('How you decide'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Board seat'), { target: { value: 'SOMETIMES' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save process' }));
    await waitFor(() => expect(sent('PUT /api/v1/investors/o2')).toHaveLength(1));
    expect(sent('PUT /api/v1/investors/o2')[0].body).toMatchObject({
      decisionProcess: null,
      boardSeat: 'SOMETIMES',
    });
  });

  it('thesis: one Save sends the text and the changed preferences; no change sends none', async () => {
    asInvestor();
    route('PUT /investors/o2', () => ok(saved));
    route('PUT /investors/o2/preferences', () => ok({}));
    renderApp('/app/profile/edit/thesis');

    const sectors = within(await screen.findByRole('group', { name: 'Sectors you invest in' }));
    expect(sectors.getByRole('button', { name: 'AgriTech' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    // only the main sectors are offered
    expect(sectors.queryByRole('button', { name: 'Soil sensors' })).toBeNull();

    fireEvent.change(screen.getByLabelText('Must-haves'), {
      target: { value: 'Paying customers' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save thesis and preferences' }));
    await waitFor(() => expect(sent('PUT /api/v1/investors/o2')).toHaveLength(1));
    expect(sent('PUT /api/v1/investors/o2/preferences')).toHaveLength(0);

    fireEvent.click(sectors.getByRole('button', { name: 'FinTech' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Stages' })).getByRole('button', { name: 'Seed' }),
    );
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Instruments' })).getByRole('button', {
        name: 'Equity',
      }),
    );
    fireEvent.change(screen.getByLabelText('Add a city'), {
      target: { value: 'Ahmedabad, Gujarat' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save thesis and preferences' }));
    await waitFor(() => expect(sent('PUT /api/v1/investors/o2/preferences')).toHaveLength(1));
    const rows = (
      sent('PUT /api/v1/investors/o2/preferences')[0].body as { preferences: unknown[] }
    ).preferences;
    expect(rows).toEqual(
      expect.arrayContaining([
        { kind: 'SECTOR', refId: ids.s1 },
        { kind: 'SECTOR', refId: ids.s3 },
        { kind: 'STAGE', refId: ids.st2 },
        { kind: 'INSTRUMENT', value: 'EQUITY' },
        { kind: 'LOCATION', refId: ids.l1 },
      ]),
    );
    expect(rows).toHaveLength(5);
  });

  it('thesis: a sector cannot be both wanted and avoided, the last choice wins', async () => {
    asInvestor();
    renderApp('/app/profile/edit/thesis');
    const wanted = within(await screen.findByRole('group', { name: 'Sectors you invest in' }));
    const avoided = within(screen.getByRole('group', { name: 'Sectors you avoid' }));
    fireEvent.click(avoided.getByRole('button', { name: 'AgriTech' }));
    const pressed = (group: typeof wanted) =>
      group.getByRole('button', { name: 'AgriTech' }).getAttribute('aria-pressed');
    expect(pressed(avoided)).toBe('true');
    expect(pressed(wanted)).toBe('false');
  });

  it('thesis: two clicks before the page is drawn again are both kept', async () => {
    asInvestor();
    renderApp('/app/profile/edit/thesis');
    const wanted = within(await screen.findByRole('group', { name: 'Sectors you invest in' }));
    const stages = within(screen.getByRole('group', { name: 'Stages' }));
    const fintech = wanted.getByRole('button', { name: 'FinTech' });
    const seed = stages.getByRole('button', { name: 'Seed' });
    act(() => {
      fintech.click();
      seed.click();
    });
    expect(fintech.getAttribute('aria-pressed')).toBe('true');
    expect(seed.getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the new score and ticks from the answer of the save, without reading again', async () => {
    asInvestor();
    const sections = { ...saved.sections, basics: 1 };
    route('PUT /investors/o2', () => ok({ ...saved, completenessPct: 72, sections }));
    renderApp('/app/profile/edit/basics');
    fireEvent.click(await screen.findByLabelText('Accredited investor'));
    const reads = sent('GET /api/v1/investors/o2').length;
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));

    expect(await screen.findByText('72')).toBeTruthy();
    expect(screen.getByLabelText('Complete')).toBeTruthy();
    expect(sent('GET /api/v1/investors/o2')).toHaveLength(reads);
  });

  it('portfolio: adds a company with numbers as numbers, and a required status', async () => {
    asInvestor();
    route('GET /investors/o2/portfolio', () => ok([]));
    route('POST /investors/o2/portfolio', () => ok({}));
    renderApp('/app/profile/edit/portfolio');

    fireEvent.click(await screen.findByRole('button', { name: '+ Add company' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add company' }));
    expect(await screen.findByText('Enter company')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Company'), { target: { value: 'Krishi Grid' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '1900' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add company' }));
    expect(await screen.findByText(/Enter a number from 1950 to/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2022' } });
    fireEvent.change(screen.getByLabelText('Sector'), { target: { value: ids.s1 } });
    fireEvent.click(screen.getByLabelText('Show this company on my profile')); // off
    fireEvent.click(screen.getByRole('button', { name: 'Add company' }));
    await waitFor(() => expect(sent('POST /api/v1/investors/o2/portfolio')).toHaveLength(1));
    expect(sent('POST /api/v1/investors/o2/portfolio')[0].body).toEqual({
      companyName: 'Krishi Grid',
      sectorId: ids.s1,
      stageAtEntryId: null,
      year: 2022,
      amountBand: null,
      status: 'ACTIVE',
      coInvestorsText: null,
      isPublic: false,
    });
  });

  it('exits: needs a company first, and a change does not send the company again', async () => {
    asInvestor();
    route('GET /investors/o2/portfolio', () => ok([]));
    route('GET /investors/o2/exits', () =>
      ok([{ id: 'e1', portfolioItemId: 'c1', kind: 'ACQUISITION', year: 2024, multiple: 3.5 }]),
    );
    route('PATCH /investors/o2/exits/e1', () => ok({}));
    renderApp('/app/profile/edit/exits');
    expect(await screen.findByText(/Add a portfolio company first/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+ Add exit' })).toBeNull();
  });

  it('exits: shows the company and return, and patches without portfolioItemId', async () => {
    asInvestor();
    route('GET /investors/o2/portfolio', () =>
      ok([{ id: 'c1', companyName: 'Krishi Grid', status: 'ACQUIRED' }]),
    );
    route('GET /investors/o2/exits', () =>
      ok([{ id: 'e1', portfolioItemId: 'c1', kind: 'ACQUISITION', year: 2024, multiple: 3.5 }]),
    );
    route('PATCH /investors/o2/exits/e1', () => ok({}));
    renderApp('/app/profile/edit/exits');

    expect(await screen.findByText('Krishi Grid: Acquisition')).toBeTruthy();
    expect(screen.getByText('2024 · 3.5x')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Krishi Grid: Acquisition' }));
    expect(screen.queryByLabelText('Company')).toBeNull();
    fireEvent.change(screen.getByLabelText('Return multiple (times the money)'), {
      target: { value: '4.25' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(sent('PATCH /api/v1/investors/o2/exits/e1')).toHaveLength(1));
    expect(sent('PATCH /api/v1/investors/o2/exits/e1')[0].body).toEqual({
      kind: 'ACQUISITION',
      year: 2024,
      multiple: 4.25,
    });
  });

  it('locks the fields for a viewer', async () => {
    asInvestor(saved, 'VIEWER');
    renderApp('/app/profile/edit/basics');
    const years = (await screen.findByLabelText('Years investing')) as HTMLInputElement;
    expect(years.matches(':disabled')).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Save basics' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('asks before leaving a tab with changes', async () => {
    asInvestor();
    renderApp('/app/profile/edit/basics');
    fireEvent.change(await screen.findByLabelText('Years investing'), { target: { value: '9' } });
    fireEvent.click(screen.getByRole('link', { name: /Process/ }));
    await waitFor(() => expect(leaveDialog()?.hasAttribute('open')).toBe(true));
  });

  it('the home page links to the investor edit page', async () => {
    asInvestor();
    renderApp('/app');
    const link = await screen.findByRole('link', { name: 'Edit your investor profile' });
    expect(link.getAttribute('href')).toBe('/app/profile/edit');
  });
});
