// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { roundDisclaimer } from '../../lib/disclaimer';
import { backendProblem } from '../../test/backendSchemas';
import { calls, fail, logIn, ok, renderApp, route, userFor } from '../../test/mockApi';
import { bodyOf } from '../profile/itemLists';
import { hundredths, totalLine, usageItems, usageTotal, usageValues } from './fundUsage';
import { amountProblems, instruments, roundFields } from './roundFields';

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
const draft = {
  id: 'r1',
  status: 'DRAFT',
  amountPaise: '2000000000',
  instrument: 'EQUITY',
  preMoneyPaise: null,
  minTicketPaise: '50000000',
  closeDate: '2027-03-31',
  milestones: null,
  exitRoute: null,
  openedAt: null,
  closedAt: null,
  fundUsage: [
    { category: 'PRODUCT', pct: 60 },
    { category: 'HIRING', pct: 40 },
  ],
};

function asFounder(rounds: object[], permission = 'OWNER', profile: object | null = { id: 'p1' }) {
  logIn(() => ({ ...userFor('FOUNDER_OWNER', org), permission }));
  route('GET /startups/o1', () => ok({ profile }));
  route('GET /startups/o1/rounds', () => ok(rounds));
}
const sent = (prefix: string) => calls.filter((call) => call.key.startsWith(prefix));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const enabled = (name: string) =>
  !(screen.getByRole('button', { name }) as HTMLButtonElement).disabled;
const confirmIn = (title: string, name: string) => {
  const dialog = [...document.querySelectorAll('dialog')].find((d) =>
    d.textContent?.includes(title),
  );
  expect(dialog?.hasAttribute('open')).toBe(true);
  fireEvent.click(within(dialog!).getByText(name, { selector: 'button' }));
};

describe('use of funds sums', () => {
  it('adds percentages exactly and says what is left or too much', () => {
    const values = usageValues([
      { category: 'PRODUCT', pct: 33.33 },
      { category: 'HIRING', pct: 66.67 },
    ]);
    expect(usageTotal(values)).toBe(10000);
    expect(totalLine(10000)).toBe('Total 100%');
    expect(totalLine(9050)).toBe('Total 90.5%. 9.5% is left to assign.');
    expect(totalLine(11000)).toBe('Total 110%. That is 10% too much.');
    expect(usageItems(values)).toHaveLength(2); // the empty ones are not sent
  });

  it('knows what is not a percentage', () => {
    expect(hundredths('')).toBe(0);
    expect(hundredths('12.5')).toBe(1250);
    for (const text of ['abc', '-5', '1.234', '1e2']) expect(hundredths(text)).toBeNull();
  });
});

describe('the amounts of a round', () => {
  it('must be above zero, and the ticket not above the round', () => {
    expect(amountProblems({ amountPaise: '200', minTicketPaise: '5' })).toEqual({});
    expect(Object.keys(amountProblems({ amountPaise: '0', minTicketPaise: '0' }))).toHaveLength(2);
    expect(amountProblems({ amountPaise: '5', minTicketPaise: '200' })).toHaveProperty(
      'minTicketPaise',
    );
  });

  it('every instrument and a full form fit the backend schema', () => {
    for (const [instrument] of instruments) {
      const body = bodyOf(roundFields, {
        amountPaise: '200',
        minTicketPaise: '5',
        instrument,
        preMoneyPaise: '8.5',
        closeDate: '2027-03-31',
        milestones: 'x'.repeat(5000),
        exitRoute: 'x'.repeat(2000),
      });
      expect(backendProblem('POST /api/v1/rounds', body)).toBeNull();
      expect(backendProblem('PATCH /api/v1/rounds/r1', body)).toBeNull();
    }
  });
});

describe('the round page', () => {
  it('a first round: saves a draft, then the split, then it can be opened', async () => {
    asFounder([]);
    route('POST /rounds', () => ok({ ...draft, fundUsage: [] }));
    route('PUT /rounds/r1/fund-usage', () => ok(draft));
    route('POST /rounds/r1/open', () => ok({ ...draft, status: 'OPEN' }));
    renderApp('/app/round');

    await screen.findByRole('heading', { name: 'Round details' });
    expect(screen.getByText(roundDisclaimer)).toBeTruthy();
    expect(enabled('Save use of funds')).toBe(false);
    expect(enabled('Open round')).toBe(false);

    type('Amount to raise (₹ lakh)', '200');
    type('Minimum ticket (₹ lakh)', '5');
    type('Instrument', 'EQUITY');
    type('Close date', '2027-03-31');
    press('Save round details');
    expect(await screen.findByText('₹2 crore')).toBeTruthy();
    expect(sent('POST /api/v1/rounds')[0].body).toEqual({
      amountPaise: '2000000000',
      minTicketPaise: '50000000',
      instrument: 'EQUITY',
      preMoneyPaise: null,
      closeDate: '2027-03-31',
      milestones: null,
      exitRoute: null,
    });
    expect(screen.getByText('✓ Saved')).toBeTruthy();
    expect(enabled('Open round')).toBe(false); // the split is still missing

    type('Product', '60');
    type('Hiring', '30');
    press('Save use of funds');
    expect(await screen.findByText(/must add up to 100%. Total 90%/)).toBeTruthy();
    expect(sent('PUT')).toHaveLength(0);
    type('Hiring', '40');
    expect(screen.getByRole('img', { name: 'Use of funds: Product 60%, Hiring 40%' })).toBeTruthy();
    press('Save use of funds');
    await waitFor(() => expect(enabled('Open round')).toBe(true));
    expect(sent('PUT /api/v1/rounds/r1/fund-usage')[0].body).toEqual({ items: draft.fundUsage });

    press('Open round');
    confirmIn('Open this round?', 'Open round');
    expect(await screen.findByText('Investors can see this round.')).toBeTruthy();
  });

  it('a saved draft is changed with PATCH, and cannot be opened with unsaved changes', async () => {
    asFounder([draft]);
    route('PATCH /rounds/r1', () => ok({ ...draft, amountPaise: '3000000000' }));
    renderApp('/app/round');
    const amount = (await screen.findByLabelText('Amount to raise (₹ lakh)')) as HTMLInputElement;
    expect(amount.value).toBe('200');
    expect(enabled('Open round')).toBe(true);

    type('Amount to raise (₹ lakh)', '300');
    expect(enabled('Open round')).toBe(false);
    expect(screen.getByText('Save your changes first.')).toBeTruthy();
    press('Save round details');
    expect(await screen.findByText('₹3 crore')).toBeTruthy();
    expect(enabled('Open round')).toBe(true);
  });

  it('checks the ticket before sending', async () => {
    asFounder([draft]);
    renderApp('/app/round');
    await screen.findByLabelText('Amount to raise (₹ lakh)');
    type('Minimum ticket (₹ lakh)', '500');
    press('Save round details');
    expect(await screen.findByText('This cannot be more than the amount to raise')).toBeTruthy();
    expect(sent('PATCH')).toHaveLength(0);
  });

  it('closing asks first, then lists the round and starts an empty form', async () => {
    asFounder([{ ...draft, status: 'OPEN' }]);
    route('POST /rounds/r1/close', () =>
      ok({ ...draft, status: 'CLOSED', closedAt: '2027-01-02T10:00:00.000Z' }),
    );
    renderApp('/app/round');
    fireEvent.click(await screen.findByRole('button', { name: 'Close round' }));
    expect(sent('POST /api/v1/rounds/r1/close')).toHaveLength(0);
    confirmIn('Close this round?', 'Close round');

    expect(await screen.findByText('Closed rounds')).toBeTruthy();
    expect(screen.getByText('Closed 2027-01-02')).toBeTruthy();
    const amount = screen.getByLabelText('Amount to raise (₹ lakh)') as HTMLInputElement;
    expect(amount.value).toBe('');
  });

  it('shows why the server refused to open it', async () => {
    asFounder([draft]);
    route('POST /rounds/r1/open', () => fail(409, 'ROUND_ALREADY_OPEN', 'You already have one'));
    renderApp('/app/round');
    fireEvent.click(await screen.findByRole('button', { name: 'Open round' }));
    confirmIn('Open this round?', 'Open round');
    expect(await screen.findByText('You already have one')).toBeTruthy();
  });

  it('a viewer can look but not change or open', async () => {
    asFounder([draft], 'VIEWER');
    renderApp('/app/round');
    await screen.findByRole('heading', { name: 'Round details' });
    expect(enabled('Save round details')).toBe(false);
    expect(enabled('Save use of funds')).toBe(false);
    expect(screen.queryByRole('button', { name: 'Open round' })).toBeNull();
  });

  it('needs the basics first', async () => {
    asFounder([], 'OWNER', null);
    renderApp('/app/round');
    expect(await screen.findByText('Start with the basics')).toBeTruthy();
  });

  it('sends an investor away', async () => {
    logIn(() => userFor('INVESTOR_OWNER', { id: 'o2', kind: 'INVESTOR', name: 'Blume Angels' }));
    renderApp('/app/round');
    expect(await screen.findByText(/^Hello/)).toBeTruthy();
  });
});
