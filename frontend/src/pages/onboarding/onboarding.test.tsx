// @vitest-environment jsdom
import { fireEvent, screen, within, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calls, fail, logIn, ok, renderApp, route, userFor, ids } from '../../test/mockApi';

const org = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs' };
const investorOrg = { id: 'o2', kind: 'INVESTOR', name: 'Blume Angels' };
const publicOrg = (kind: string, name: string, id: string) => ({
  id,
  kind,
  name,
  slug: 'org',
  website: 'https://krishigrid.in',
  city: 'Ahmedabad',
  state: 'Gujarat',
});

const savedBasics = {
  legalName: 'Krishi Grid Labs Pvt Ltd',
  entityType: 'PVT_LTD',
  cinOrLlpin: 'U01100GJ2024PTC000001',
  gstin: null,
  dpiitNumber: null,
  udyamNumber: null,
  foundedYear: 2024,
  tagline: null,
  description: 'Soil sensors and a farm app',
  sectorId: ids.s1,
  subSectorId: ids.s2,
  businessType: null,
  stageId: null,
  locationId: ids.l1,
  teamSize: 8,
  website: 'https://krishigrid.in',
  demoVideoUrl: null,
};

// A founder with an organisation, and the startup answer the page reads
function founderWithOrg(profile: unknown = null) {
  logIn(() => userFor('FOUNDER_OWNER', org));
  route('GET /orgs/o1', () => ok(publicOrg('STARTUP', org.name, 'o1')));
  route('GET /startups/o1', () => ok({ org, profile }));
}

const button = (name: string) => screen.findByRole('button', { name });

describe('sending people to onboarding', () => {
  it('sends a founder without an organisation from /app to step 1', async () => {
    logIn(() => userFor('FOUNDER_OWNER', null));
    renderApp('/app');

    expect(await screen.findByRole('heading', { name: 'Set up your startup' })).toBeTruthy();
    expect(screen.getByText('Setting up · Aarav Patel')).toBeTruthy();
  });

  it('says firm and founders for an investor', async () => {
    logIn(() => userFor('INVESTOR_OWNER', null));
    renderApp('/app');

    expect(await screen.findByRole('heading', { name: 'Set up your firm' })).toBeTruthy();
    expect(screen.getByLabelText('Firm name')).toBeTruthy();
  });

  it('leaves admins alone: they have no organisation and need none', async () => {
    logIn(() => userFor('ADMIN', null));
    renderApp('/app');

    expect(await screen.findByText(/Hello, Aarav Patel/)).toBeTruthy();
  });

  it('moves on when the address does not fit: no organisation goes to step 1, an organisation skips step 1', async () => {
    logIn(() => userFor('FOUNDER_OWNER', null));
    renderApp('/app/onboarding/verification');
    expect(await screen.findByRole('heading', { name: 'Set up your startup' })).toBeTruthy();
  });

  it('skips step 1 for someone who has an organisation', async () => {
    founderWithOrg();
    renderApp('/app/onboarding/organisation');

    expect(await screen.findByRole('heading', { name: 'Tell investors the basics' })).toBeTruthy();
  });
});

describe('step 1: organisation', () => {
  it('creates the organisation with the cleaned values and goes to step 2', async () => {
    let created = false;
    logIn(() => userFor('FOUNDER_OWNER', created ? org : null));
    route('POST /orgs', () => {
      created = true;
      return ok(publicOrg('STARTUP', org.name, 'o1'));
    });
    route('GET /orgs/o1', () => ok(publicOrg('STARTUP', org.name, 'o1')));
    route('GET /startups/o1', () => ok({ org, profile: null }));
    renderApp('/app/onboarding/organisation');

    fireEvent.change(await screen.findByLabelText('Startup name'), {
      target: { value: '  Krishi Grid Labs ' },
    });
    fireEvent.change(screen.getByLabelText('Website'), { target: { value: 'krishigrid.in' } });
    await waitFor(() =>
      expect(document.querySelector('option[value="Ahmedabad, Gujarat"]')).toBeTruthy(),
    );
    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Ahmedabad, Gujarat' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('heading', { name: 'Tell investors the basics' })).toBeTruthy();
    const post = calls.find((call) => call.key === 'POST /api/v1/orgs');
    expect(post?.body).toEqual({
      name: 'Krishi Grid Labs',
      website: 'https://krishigrid.in',
      city: 'Ahmedabad',
      state: 'Gujarat',
    });
    // the name and the website are already filled in on the next step
    expect((screen.getByLabelText('Startup name') as HTMLInputElement).value).toBe(
      'Krishi Grid Labs',
    );
    expect((screen.getByLabelText('Website') as HTMLInputElement).value).toBe(
      'https://krishigrid.in',
    );
  });

  it('does not call the server for a short name or a bad website', async () => {
    logIn(() => userFor('FOUNDER_OWNER', null));
    renderApp('/app/onboarding/organisation');

    fireEvent.change(await screen.findByLabelText('Startup name'), { target: { value: 'K' } });
    fireEvent.change(screen.getByLabelText('Website'), { target: { value: 'not a site' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText('Enter a name of at least 2 characters')).toBeTruthy();
    expect(screen.getByText('Enter a valid website, like krishigrid.in')).toBeTruthy();
    expect(calls.some((call) => call.key.startsWith('POST /api/v1/orgs'))).toBe(false);
  });

  it('shows the server message when creating fails', async () => {
    logIn(() => userFor('FOUNDER_OWNER', null));
    route('POST /orgs', () =>
      fail(409, 'ORG_CONFLICT', 'Could not create the organisation, please try again'),
    );
    renderApp('/app/onboarding/organisation');

    fireEvent.change(await screen.findByLabelText('Startup name'), {
      target: { value: 'Krishi Grid Labs' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not create the organisation',
    );
  });
});

describe('step 2: startup basics', () => {
  it('asks for a sector, a stage and a business model before Continue', async () => {
    founderWithOrg();
    renderApp('/app/onboarding/basics');

    fireEvent.click(await button('Continue'));

    expect(await screen.findByText('Choose a sector')).toBeTruthy();
    expect(screen.getByText('Choose a stage')).toBeTruthy();
    expect(screen.getByText('Please choose a business model')).toBeTruthy();
    expect(calls.some((call) => call.key.startsWith('PUT'))).toBe(false);
  });

  it('shows only the main sectors as chips, and counts the pitch', async () => {
    founderWithOrg();
    renderApp('/app/onboarding/basics');

    const sector = within(await screen.findByRole('group', { name: 'Sector' }));
    expect(sector.getByRole('button', { name: 'AgriTech' })).toBeTruthy();
    expect(sector.queryByRole('button', { name: 'Soil sensors' })).toBeNull(); // a sub-sector
    fireEvent.change(screen.getByLabelText('One-line pitch'), {
      target: { value: 'Price discovery for farmers.' },
    });
    expect(screen.getByText('28 / 120 characters')).toBeTruthy();
  });

  it('saves the whole section, keeps what the form does not show, and goes to step 3', async () => {
    founderWithOrg({ id: 'p1', basics: savedBasics, completenessPct: 12 });
    route('PUT /startups/o1/basics', () => ok({}));
    renderApp('/app/onboarding/basics');

    expect(((await screen.findByLabelText('Startup name')) as HTMLInputElement).value).toBe(
      'Krishi Grid Labs Pvt Ltd',
    );
    fireEvent.click(screen.getByRole('button', { name: 'FinTech' })); // another sector than the saved one
    fireEvent.click(screen.getByRole('button', { name: 'Seed' }));
    fireEvent.change(screen.getByLabelText('Founded'), { target: { value: '2023' } });
    fireEvent.change(screen.getByLabelText('One-line pitch'), {
      target: { value: '  Price discovery for farmers.  ' },
    });
    fireEvent.change(screen.getByLabelText('Business model'), { target: { value: 'SAAS' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(
      await screen.findByRole('heading', { name: 'Build trust with a quick check' }),
    ).toBeTruthy();
    const put = calls.find((call) => call.key === 'PUT /api/v1/startups/o1/basics');
    expect(put?.body).toEqual({
      ...savedBasics,
      foundedYear: 2023,
      sectorId: ids.s3,
      subSectorId: null, // the sector changed, so the old sub-sector goes
      stageId: ids.st2,
      tagline: 'Price discovery for farmers.',
      businessType: 'SAAS',
    });
  });

  it('keeps the sub-sector when the sector stays the same', async () => {
    founderWithOrg({ id: 'p1', basics: savedBasics });
    route('PUT /startups/o1/basics', () => ok({}));
    renderApp('/app/onboarding/basics');

    await screen.findByLabelText('Startup name');
    fireEvent.click(screen.getByRole('button', { name: 'Seed' }));
    fireEvent.change(screen.getByLabelText('Business model'), { target: { value: 'B2B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await screen.findByRole('heading', { name: 'Build trust with a quick check' });
    const put = calls.find((call) => call.key === 'PUT /api/v1/startups/o1/basics');
    expect((put?.body as { subSectorId: string }).subSectorId).toBe(ids.s2);
  });

  it('"Save and finish later" saves a half filled form and leaves for the dashboard', async () => {
    founderWithOrg();
    route('PUT /startups/o1/basics', () => ok({}));
    renderApp('/app/onboarding/basics');

    await screen.findByLabelText('Startup name');
    fireEvent.click(screen.getByRole('button', { name: 'Save and finish later' }));

    expect(await screen.findByText(/Hello, Aarav Patel/)).toBeTruthy();
    const put = calls.find((call) => call.key === 'PUT /api/v1/startups/o1/basics');
    expect(put?.body).toMatchObject({
      legalName: 'Krishi Grid Labs',
      website: 'https://krishigrid.in',
      locationId: ids.l1,
      sectorId: null,
      stageId: null,
      businessType: null,
    });
  });

  it('"Save and finish later" still needs a name, and shows the server message when saving fails', async () => {
    founderWithOrg();
    route('PUT /startups/o1/basics', () => fail(400, 'VALIDATION_ERROR', 'Invalid input'));
    renderApp('/app/onboarding/basics');

    fireEvent.change(await screen.findByLabelText('Startup name'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save and finish later' }));
    expect(await screen.findByText('Enter your startup name')).toBeTruthy();
    expect(calls.some((call) => call.key.startsWith('PUT'))).toBe(false);

    fireEvent.change(screen.getByLabelText('Startup name'), {
      target: { value: 'Krishi Grid Labs' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save and finish later' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Invalid input');
  });

  it('shows the completeness from the server in the strength card', async () => {
    founderWithOrg({
      id: 'p1',
      basics: { ...savedBasics, stageId: ids.st2, businessType: 'SAAS' },
      completenessPct: 18.5,
    });
    renderApp('/app/onboarding/basics');

    // the card shows 0 until the profile has loaded
    expect(await screen.findByText('19')).toBeTruthy();
    const card = within(screen.getByText('Profile strength').closest('aside') as HTMLElement);
    expect(card.getAllByLabelText('Done')).toHaveLength(2); // organisation and basics
    expect(card.getAllByLabelText('Not done')).toHaveLength(2);
  });
});

describe('step 3: verification', () => {
  it('has a Back button that returns to step 2', async () => {
    founderWithOrg();
    renderApp('/app/onboarding/verification');

    expect(await screen.findByText(/photo ID/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('heading', { name: 'Tell investors the basics' })).toBeTruthy();
  });

  it('Skip for now leaves onboarding', async () => {
    founderWithOrg();
    renderApp('/app/onboarding/verification');

    fireEvent.click(await button('Skip for now'));

    expect(await screen.findByText(/Hello, Aarav Patel/)).toBeTruthy();
  });
});

describe('step 2: investor basics', () => {
  function investorWithOrg(profile: unknown) {
    logIn(() => userFor('INVESTOR_OWNER', investorOrg));
    route('GET /orgs/o2', () => ok(publicOrg('INVESTOR', investorOrg.name, 'o2')));
    route('GET /investors/o2', () => ok({ org: investorOrg, profile }));
  }

  it('needs the type of investor', async () => {
    investorWithOrg(null);
    renderApp('/app/onboarding/basics');

    fireEvent.click(await button('Continue'));

    expect(await screen.findByText('Choose the type of investor you are')).toBeTruthy();
    expect(calls.some((call) => call.key.startsWith('PUT'))).toBe(false);
  });

  it('saves the profile and keeps the fields the step does not show', async () => {
    investorWithOrg({
      id: 'i1',
      investorType: 'ANGEL',
      yearsInvesting: 3,
      thesis: null,
      ticketMinPaise: '50000000',
      isAccredited: true,
      preferences: [{ kind: 'STAGE', refId: ids.st1, value: null }],
      completenessPct: 10,
      sections: { basics: 0.5, thesis: 0, ticket: 0, portfolio: 0, process: 0 },
    });
    route('PUT /investors/o2', () => ok({}));
    renderApp('/app/onboarding/basics');

    await screen.findByRole('heading', { name: 'Tell founders who you are' });
    fireEvent.click(screen.getByRole('button', { name: 'VC fund' }));
    fireEvent.change(screen.getByLabelText('Years investing'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('What you look for'), {
      target: { value: ' B2B software ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(
      await screen.findByRole('heading', { name: 'Build trust with a quick check' }),
    ).toBeTruthy();
    const put = calls.find((call) => call.key === 'PUT /api/v1/investors/o2');
    expect(put?.body).toEqual({
      investorType: 'VC_FUND',
      yearsInvesting: 8,
      thesis: 'B2B software',
      ticketMinPaise: '50000000', // money stays a string
      isAccredited: true,
    });
  });
});
