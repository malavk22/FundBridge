// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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

const org = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs' };
const basics = {
  legalName: 'Krishi Grid Labs Pvt Ltd',
  entityType: null,
  cinOrLlpin: null,
  gstin: null,
  dpiitNumber: null,
  udyamNumber: null,
  foundedYear: 2024,
  tagline: null,
  description: null,
  sectorId: ids.s1,
  subSectorId: null,
  businessType: null,
  stageId: ids.st1,
  locationId: null,
  teamSize: null,
  website: null,
  demoVideoUrl: null,
};
const visibility = {
  basics: 'PUBLIC',
  team: 'PUBLIC',
  traction: 'VERIFIED_INVESTORS',
  financials: 'CONNECTIONS_ONLY',
};
const allDone = { basics: 1, team: 1, product: 1, market: 1, traction: 1, financials: 1, round: 1 };

function asFounder(sections: object = allDone, permission = 'OWNER') {
  logIn(() => ({ ...userFor('FOUNDER_OWNER', org), permission }));
  route('GET /startups/o1', () =>
    ok({
      org,
      profile: {
        id: 'p1',
        basics,
        product: null,
        market: null,
        completenessPct: 70,
        visibility,
        sections,
      },
    }),
  );
}
// The dialog is always in the page, and only "open" when it is asked
const leaveDialog = () =>
  [...document.querySelectorAll('dialog')].find((d) =>
    d.textContent?.includes('Leave without saving?'),
  );
const dialogOpen = () => leaveDialog()?.hasAttribute('open') === true;
const sent = (prefix: string) => calls.filter((c) => c.key.startsWith(prefix));

describe('marks and the "left" sentence', () => {
  it('ticks the finished sections, circles the others, and names what is left', async () => {
    asFounder({ ...allDone, market: 0.4, traction: 0 });
    renderApp('/app/profile/edit/basics');

    // the page shows its layout first, the marks come with the profile
    await screen.findByText('Market and Traction are left.');
    const nav = within(screen.getByRole('navigation', { name: 'Profile sections' }));
    expect(
      within(nav.getByRole('link', { name: /Basics/ })).getByLabelText('Complete'),
    ).toBeTruthy();
    expect(
      within(nav.getByRole('link', { name: /Market/ })).getByLabelText('Not complete yet'),
    ).toBeTruthy();
    expect(
      within(nav.getByRole('link', { name: /Traction/ })).getByLabelText('Not complete yet'),
    ).toBeTruthy();
    // tabs that are not in the score have no mark
    expect(
      within(nav.getByRole('link', { name: /Risks/ })).queryByLabelText('Complete'),
    ).toBeNull();
    expect(
      within(nav.getByRole('link', { name: /Privacy/ })).queryByLabelText('Not complete yet'),
    ).toBeNull();
    expect(screen.getByText('Market and Traction are left.')).toBeTruthy();
  });

  it.each([
    [{ ...allDone, market: 0 }, 'Only Market is left.'],
    [{ ...allDone, round: 0 }, 'Only Funding round is left.'],
    [{ ...allDone, team: 0, market: 0, round: 0 }, 'Team, Market and Funding round are left.'],
    [
      { basics: 0, team: 0, product: 0, market: 0, traction: 0, financials: 0, round: 0 },
      '7 sections are left.',
    ],
    [{ ...allDone, team: 0, market: 0, traction: 0, round: 0 }, '4 sections are left.'],
    [allDone, 'Every part of the score is complete.'],
  ])('says it in words', async (sections, sentence) => {
    asFounder(sections);
    renderApp('/app/profile/edit/basics');
    expect(await screen.findByText(sentence)).toBeTruthy();
  });
});

describe('the list tabs', () => {
  it('financials: adds a year with lakh turned into paise, and shows both lists', async () => {
    asFounder();
    let years: object[] = [];
    route('GET /startups/o1/financials', () => ok(years));
    route('GET /startups/o1/prior-funding', () => ok([]));
    route('POST /startups/o1/financials', () => {
      years = [
        {
          id: 'f1',
          fiscalYear: 'FY25',
          revenuePaise: '250000000',
          profitPaise: null,
          isAudited: true,
        },
      ];
      return ok(years[0]);
    });
    renderApp('/app/profile/edit/financials');

    fireEvent.click(await screen.findByRole('button', { name: '+ Add year' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add year' }));
    expect(await screen.findByText('Enter financial year')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Financial year'), { target: { value: 'FY2025' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add year' }));
    expect(await screen.findByText('Use the form FY25')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Financial year'), { target: { value: 'FY25' } });
    fireEvent.change(screen.getByLabelText('Revenue (₹ lakh)'), { target: { value: '25' } });
    fireEvent.click(screen.getByLabelText('These figures are audited'));
    fireEvent.click(screen.getByRole('button', { name: 'Add year' }));

    expect(await screen.findByText('Revenue ₹25 lakh · audited')).toBeTruthy();
    expect(sent('POST /api/v1/startups/o1/financials')[0].body).toEqual({
      fiscalYear: 'FY25',
      revenuePaise: '250000000',
      profitPaise: null,
      isAudited: true,
    });
    expect(screen.getByText('Money raised before')).toBeTruthy();
  });

  it('prior funding: crore for the valuation, and a cleared field is sent as null', async () => {
    asFounder();
    const rows = [
      {
        id: 'r1',
        roundName: 'Pre-seed',
        amountPaise: '5000000000',
        valuationPaise: null,
        date: '2025-03-01',
        investorsText: 'Angels',
      },
    ];
    route('GET /startups/o1/financials', () => ok([]));
    route('GET /startups/o1/prior-funding', () => ok(rows));
    route('PATCH /startups/o1/prior-funding/r1', () => ok({}));
    renderApp('/app/profile/edit/financials');

    fireEvent.click(await screen.findByRole('button', { name: 'Edit Pre-seed' }));
    expect((screen.getByLabelText('Amount raised (₹ lakh)') as HTMLInputElement).value).toBe('500');
    fireEvent.change(screen.getByLabelText('Valuation then (₹ crore)'), {
      target: { value: '12.5' },
    });
    fireEvent.change(screen.getByLabelText('Investors'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(sent('PATCH /api/v1/startups/o1/prior-funding/r1')).toHaveLength(1));
    expect(sent('PATCH /api/v1/startups/o1/prior-funding/r1')[0].body).toEqual({
      roundName: 'Pre-seed',
      amountPaise: '5000000000',
      valuationPaise: '12500000000',
      date: '2025-03-01',
      investorsText: null,
    });
  });

  it('achievements and patents: a link without https is completed, and a bad one is refused', async () => {
    asFounder();
    route('GET /startups/o1/achievements', () => ok([]));
    route('GET /startups/o1/ip', () => ok([]));
    route('POST /startups/o1/achievements', () => ok({}));
    renderApp('/app/profile/edit/achievements');

    fireEvent.click(await screen.findByRole('button', { name: '+ Add achievement' }));
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'AWARD' } });
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Best AgriTech 2025' } });
    fireEvent.change(screen.getByLabelText('Link'), { target: { value: 'not a link' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add achievement' }));
    expect(await screen.findByText('Enter a valid web address')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Link'), {
      target: { value: 'awards.example.com/2025' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add achievement' }));
    await waitFor(() => expect(sent('POST /api/v1/startups/o1/achievements')).toHaveLength(1));
    expect(sent('POST /api/v1/startups/o1/achievements')[0].body).toEqual({
      kind: 'AWARD',
      title: 'Best AgriTech 2025',
      issuer: null,
      date: null,
      url: 'https://awards.example.com/2025',
    });
    expect(screen.getByText('Patents and trademarks')).toBeTruthy();
  });

  it('risks: shows saved rows and removes one after a confirmation', async () => {
    asFounder();
    let rows = [{ id: 'k1', kind: 'KEY_RISK', description: 'Depends on one supplier' }];
    route('GET /startups/o1/risks', () => ok(rows));
    route('DELETE /startups/o1/risks/k1', () => {
      rows = [];
      return new Response(null, { status: 204 });
    });
    renderApp('/app/profile/edit/risks');

    expect(await screen.findByText('Depends on one supplier')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Key risk' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(await screen.findByText(/Investors trust profiles that name their risks/)).toBeTruthy();
  });

  it('a viewer sees the rows but no add, edit or remove buttons', async () => {
    asFounder(allDone, 'VIEWER');
    route('GET /startups/o1/risks', () =>
      ok([{ id: 'k1', kind: 'ESG', description: 'Water use' }]),
    );
    renderApp('/app/profile/edit/risks');

    expect(await screen.findByText('Water use')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '+ Add risk' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Edit / })).toBeNull();
  });
});

describe('privacy tab', () => {
  it('has a switch for basics, team and traction, and says financials are fixed', async () => {
    asFounder();
    route('PUT /startups/o1/privacy', () => ok({}));
    renderApp('/app/profile/edit/privacy');

    await screen.findByRole('heading', { name: 'Privacy' });
    expect(screen.getAllByRole('tab', { name: 'Connected only' })).toHaveLength(3);
    expect(screen.getByText(/This cannot be changed/)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('tab', { name: 'Verified investors' })[0]); // basics
    await waitFor(() => expect(sent('PUT /api/v1/startups/o1/privacy')).toHaveLength(1));
    expect(sent('PUT /api/v1/startups/o1/privacy')[0].body).toEqual({
      privacyBasics: 'VERIFIED_INVESTORS',
      privacyTeam: 'PUBLIC',
      privacyTraction: 'VERIFIED_INVESTORS',
      privacyFinancials: 'CONNECTIONS_ONLY',
    });
  });

  it('two quick changes are both kept: the second waits for the first', async () => {
    asFounder();
    const now = { ...visibility };
    route('GET /startups/o1', () =>
      ok({ profile: { id: 'p1', basics, product: null, market: null, visibility: { ...now } } }),
    );
    route('PUT /startups/o1/privacy', (body) => {
      const sentNow = body as Record<string, string>;
      now.basics = sentNow.privacyBasics;
      now.team = sentNow.privacyTeam;
      return ok({});
    });
    renderApp('/app/profile/edit/privacy');
    const closed = await screen.findAllByRole('tab', { name: 'Connected only' });
    fireEvent.click(closed[0]); // basics
    fireEvent.click(closed[1]); // team

    await waitFor(() => expect(sent('PUT /api/v1/startups/o1/privacy')).toHaveLength(2));
    expect(sent('PUT /api/v1/startups/o1/privacy')[1].body).toMatchObject({
      privacyBasics: 'CONNECTIONS_ONLY',
      privacyTeam: 'CONNECTIONS_ONLY',
    });
  });
});

describe('founders: education and past roles', () => {
  it('adds rows, checks them, and sends them as lists', async () => {
    asFounder();
    route('GET /startups/o1/founders', () => ok([]));
    route('POST /startups/o1/founders', () => ok({}));
    renderApp('/app/profile/edit/team');

    fireEvent.click(await screen.findByRole('button', { name: '+ Add founder' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Aarav Patel' } });
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'CEO' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Add education' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add past role' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add founder' }));

    expect(await screen.findByText('Enter the degree')).toBeTruthy();
    expect(screen.getByText('Enter the institution')).toBeTruthy();
    expect(screen.getByText('Enter a year like 2016')).toBeTruthy();
    expect(screen.getByText('Enter the company')).toBeTruthy();
    expect(sent('POST /api/v1/startups/o1/founders')).toHaveLength(0);

    fireEvent.change(screen.getByLabelText('Degree'), { target: { value: 'B.Tech' } });
    fireEvent.change(screen.getByLabelText('Institution'), { target: { value: 'IIT Bombay' } });
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2016' } });
    fireEvent.change(screen.getByLabelText('Company'), { target: { value: 'Tata Digital' } });
    fireEvent.change(screen.getAllByLabelText('Role')[1], { target: { value: 'Product lead' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add founder' }));

    await waitFor(() => expect(sent('POST /api/v1/startups/o1/founders')).toHaveLength(1));
    expect(sent('POST /api/v1/startups/o1/founders')[0].body).toMatchObject({
      education: [{ degree: 'B.Tech', institution: 'IIT Bombay', year: 2016 }],
      pastRoles: [{ company: 'Tata Digital', title: 'Product lead' }],
    });
  });

  it('shows them on the card, and removing every row sends null', async () => {
    asFounder();
    route('GET /startups/o1/founders', () =>
      ok([
        {
          id: 'f1',
          fullName: 'Aarav Patel',
          roleTitle: 'CEO',
          isFullTime: true,
          yearsExperience: null,
          domainYears: null,
          education: [{ degree: 'B.Tech', institution: 'IIT Bombay', year: 2016 }],
          pastRoles: [{ company: 'Tata Digital', title: 'Product lead' }],
          pastStartupsCount: 0,
          pastExitsCount: 0,
          linkedinUrl: null,
          equityPct: null,
          sortOrder: 0,
        },
      ]),
    );
    route('PATCH /startups/o1/founders/f1', () => ok({}));
    renderApp('/app/profile/edit/team');

    expect(await screen.findByText('B.Tech, IIT Bombay 2016')).toBeTruthy();
    expect(screen.getByText('Before: Product lead at Tata Digital')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Aarav Patel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove education 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove past role 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save founder' }));

    await waitFor(() => expect(sent('PATCH /api/v1/startups/o1/founders/f1')).toHaveLength(1));
    expect(sent('PATCH /api/v1/startups/o1/founders/f1')[0].body).toMatchObject({
      education: null,
      pastRoles: null,
    });
  });
});

describe('unsaved changes', () => {
  it('asks before leaving a tab with changes, and stays when the person says so', async () => {
    asFounder();
    renderApp('/app/profile/edit/basics');

    fireEvent.change(await screen.findByLabelText('One-line pitch'), {
      target: { value: 'New pitch' },
    });
    fireEvent.click(screen.getByRole('link', { name: /Team/ }));

    await waitFor(() => expect(dialogOpen()).toBe(true));
    fireEvent.click(within(leaveDialog()!).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(dialogOpen()).toBe(false));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Basics' })).toBeTruthy());
    expect((screen.getByLabelText('One-line pitch') as HTMLInputElement).value).toBe('New pitch');
  });

  it('leaves when the person confirms', async () => {
    asFounder();
    route('GET /startups/o1/founders', () => ok([]));
    renderApp('/app/profile/edit/basics');

    fireEvent.change(await screen.findByLabelText('One-line pitch'), {
      target: { value: 'New pitch' },
    });
    fireEvent.click(screen.getByRole('link', { name: /Team/ }));
    await waitFor(() => expect(dialogOpen()).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));

    expect(await screen.findByRole('heading', { name: 'Team' })).toBeTruthy();
  });

  it('does not ask when nothing changed, or after the changes were saved', async () => {
    asFounder();
    route('PUT /startups/o1/basics', () => ok({}));
    route('GET /startups/o1/founders', () => ok([]));
    renderApp('/app/profile/edit/basics');

    fireEvent.change(await screen.findByLabelText('One-line pitch'), {
      target: { value: 'New pitch' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save basics' }));
    await screen.findByText('✓ Saved');
    fireEvent.click(screen.getByRole('link', { name: /Team/ }));

    expect(await screen.findByRole('heading', { name: 'Team' })).toBeTruthy();
    expect(dialogOpen()).toBe(false);
  });

  it('warns about an open founder form, and a browser tab close or reload is asked by the browser', async () => {
    asFounder();
    route('GET /startups/o1/founders', () => ok([]));
    renderApp('/app/profile/edit/team');

    fireEvent.click(await screen.findByRole('button', { name: '+ Add founder' }));
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Meera' } });

    // the page registers the warning a moment after the form became dirty
    await waitFor(() => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });
    fireEvent.click(screen.getByRole('link', { name: /Basics/ }));
    await waitFor(() => expect(dialogOpen()).toBe(true));
  });

  it('sets no beforeunload warning on a clean page', async () => {
    asFounder();
    renderApp('/app/profile/edit/basics');
    await screen.findByLabelText('One-line pitch');

    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('loading', () => {
  it('shows the page layout with a placeholder while the profile is coming, and asks for the tab lists at the same time', async () => {
    asFounder();
    route('GET /startups/o1/founders', () => ok([]));
    renderApp('/app/profile/edit/team');

    // the layout is there before the profile is
    expect(await screen.findByRole('navigation', { name: 'Profile sections' })).toBeTruthy();
    await screen.findByRole('button', { name: '+ Add founder' });
    const keys = calls.map((c) => c.key);
    // asked once, and before the profile answer could start anything
    expect(keys.filter((key) => key.endsWith('/startups/o1/founders'))).toHaveLength(1);
    expect(keys.indexOf('GET /api/v1/startups/o1/founders')).toBeLessThan(
      keys.indexOf('GET /api/v1/lookups/stages') + 2,
    );
  });
});
