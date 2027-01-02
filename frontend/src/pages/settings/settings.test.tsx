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
const done = () => new Response(null, { status: 204 });
const sent = (key: string) => {
  const [method, path] = key.split(' ');
  return calls.filter((call) => call.key === `${method} /api/v1${path}`).map((call) => call.body);
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('settings: account', () => {
  it('/app/settings opens Account, and saving the name updates the page', async () => {
    let me = userFor('FOUNDER_OWNER', org);
    logIn(() => me);
    route('PATCH /me', (body) => {
      me = { ...me, ...(body as object) };
      return ok(me);
    });
    renderApp('/app/settings');
    expect(await screen.findByDisplayValue('Aarav Patel')).toBeTruthy();
    expect(screen.getByText('Your permission').nextSibling?.textContent).toBe('Owner');

    type('Full name', 'A');
    click('Save name');
    expect(await screen.findByText('Enter your full name')).toBeTruthy();
    type('Full name', 'Asha Patel');
    click('Save name');
    expect(await screen.findByText('✓ Saved')).toBeTruthy();
    expect(sent('PATCH /me')).toEqual([{ fullName: 'Asha Patel' }]);
  });

  it('an unknown tab goes to Account, and the header name leads to settings', async () => {
    logIn(() => userFor('FOUNDER_OWNER', org));
    renderApp('/app/settings/nope');
    expect(await screen.findByRole('heading', { name: 'Account' })).toBeTruthy();
    const link = screen.getByRole('link', { name: /Krishi Grid Labs · Founder/ });
    expect(link.getAttribute('href')).toBe('/app/settings');
  });
});

describe('settings: security', () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Safari/537.36';
  const here = { id: 's1', userAgent: chrome, ip: '1.2.3.4', lastActiveAt: '', current: true };
  const phone = {
    id: 's2',
    userAgent: 'Mozilla/5.0 (iPhone) Version/18.0 Safari/604.1',
    ip: '5.6.7.8',
    lastActiveAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    current: false,
  };
  let totpEnabled = false;

  async function open(isOn = false) {
    totpEnabled = isOn;
    logIn(() => ({ ...userFor('FOUNDER_OWNER', org), totpEnabled }));
    let list = [here, phone];
    route('GET /auth/sessions', () => ok(list));
    route('DELETE /auth/sessions/s2', () => {
      list = [here];
      return done();
    });
    route('POST /auth/logout-others', () => {
      list = [here];
      return done();
    });
    renderApp('/app/settings/security');
    await screen.findByText('Safari · iPhone');
  }

  it('changes the password, after checking the two new ones are the same', async () => {
    await open();
    route('POST /auth/change-password', done);
    type('Current password', 'old-password-1');
    type('New password', 'Another-horse-10');
    type('Repeat new password', 'Another-horse-11');
    click('Update password');
    expect(await screen.findByText('The passwords are not the same')).toBeTruthy();
    expect(sent('POST /auth/change-password')).toEqual([]);

    type('Repeat new password', 'Another-horse-10');
    click('Update password');
    expect(await screen.findByText(/Password changed/)).toBeTruthy();
    expect(sent('POST /auth/change-password')).toEqual([
      { currentPassword: 'old-password-1', newPassword: 'Another-horse-10' },
    ]);
    expect(screen.getByLabelText('New password')).toHaveProperty('value', '');
  });

  it('a wrong current password shows on its field and is sent only once', async () => {
    await open();
    const message = 'Your current password is not right';
    route('POST /auth/change-password', () => fail(400, 'WRONG_PASSWORD', message));
    type('Current password', 'wrong');
    type('New password', 'Another-horse-10');
    type('Repeat new password', 'Another-horse-10');
    click('Update password');
    expect(await screen.findByText(message)).toBeTruthy();
    expect(sent('POST /auth/change-password')).toHaveLength(1);
  });

  it('two-factor: key, code and password, then the backup codes once', async () => {
    await open();
    route('POST /auth/totp/setup', () =>
      ok({ otpauthUrl: 'otpauth://totp/FundBridge:a%40b.in?secret=ABCDEFGH&issuer=FundBridge' }),
    );
    let isRight = false;
    route('POST /auth/totp/enable', () => {
      if (sent('POST /auth/totp/enable').length === 1) return fail(400, 'WRONG_PASSWORD');
      if (!isRight) return fail(400, 'INVALID_CODE');
      totpEnabled = true;
      return ok({ backupCodes: ['aaaaa-11111', 'bbbbb-22222'] });
    });
    click('Turn on');
    expect(await screen.findByTitle('QR code for your authenticator app')).toBeTruthy();
    expect((await screen.findByTestId('totp-key')).textContent).toBe('ABCDEFGH');
    type('2. The 6 digit code it shows', '123 456');
    click('Turn on two-factor');
    expect(await screen.findByText('Enter your password')).toBeTruthy();
    expect(sent('POST /auth/totp/enable')).toEqual([]);
    type('3. Your password', 'wrong');
    click('Turn on two-factor');
    expect(await screen.findByText('That password is not right')).toBeTruthy();
    type('3. Your password', 'my-password-1');
    click('Turn on two-factor');
    expect(await screen.findByText('That code is not right. Try the newest one.')).toBeTruthy();
    isRight = true;
    click('Turn on two-factor');
    expect(await screen.findByText('aaaaa-11111')).toBeTruthy();
    expect(sent('POST /auth/totp/enable')[1]).toEqual({
      password: 'my-password-1',
      code: '123456',
    });
    expect(await screen.findByText('✓ On')).toBeTruthy();
    click('I have saved them');
    expect(screen.queryByText('aaaaa-11111')).toBeNull();
    expect(screen.getByRole('button', { name: 'Turn off' })).toBeTruthy();
  });

  it('turning two-factor off needs the password and a code', async () => {
    await open(true);
    route('POST /auth/totp/disable', () => {
      totpEnabled = false;
      return done();
    });
    click('Turn off');
    click('Turn off two-factor');
    expect(await screen.findByText('Enter your password')).toBeTruthy();
    type('Password', 'my-password-1');
    type('6 digit code', '654321');
    click('Turn off two-factor');
    expect(await screen.findByRole('button', { name: 'Turn on' })).toBeTruthy();
    expect(sent('POST /auth/totp/disable')).toEqual([
      { password: 'my-password-1', code: '654321' },
    ]);
  });

  it('signs out one device; this device has no button', async () => {
    await open();
    expect(screen.getByText('This device')).toBeTruthy();
    expect(screen.getAllByText('2 hours ago').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Sign out Chrome · Windows' })).toBeNull();
    click('Sign out Safari · iPhone');
    await waitFor(() => expect(screen.queryByText('Safari · iPhone')).toBeNull());
    expect(screen.queryByRole('button', { name: 'Sign out of all other sessions' })).toBeNull();
  });

  it('signs out all the others', async () => {
    await open();
    click('Sign out of all other sessions');
    await waitFor(() => expect(screen.queryByText('Safari · iPhone')).toBeNull());
    expect(sent('POST /auth/logout-others')).toHaveLength(1);
  });
});

describe('settings: team and invites', () => {
  const member = (id: string, userId: string, fullName: string, permission: string) => ({
    id,
    userId,
    fullName,
    email: `${userId}@x.in`,
    permission,
    joinedAt: '2026-12-01',
  });
  const expiresAt = '2027-01-09T10:00:00Z';

  function openTeam(permission: string) {
    logIn(() => ({ ...userFor('FOUNDER_OWNER', org), permission }));
    let members = [
      member('m1', 'u1', 'Aarav Patel', permission),
      member('m2', 'u2', 'Nikhil Joshi', 'VIEWER'),
    ];
    let invites: object[] = [];
    route('GET /orgs/o1/members', () => ok(members));
    route('PATCH /orgs/o1/members/m2', (body) => {
      members = [members[0], { ...members[1], ...(body as object) }];
      return ok({});
    });
    route('DELETE /orgs/o1/members/m2', () => {
      members = [members[0]];
      return done();
    });
    route('GET /orgs/o1/invites', () => ok(invites));
    route('POST /orgs/o1/invites', (body) => {
      const { email } = body as { email: string };
      if (email === 'u2@x.in') {
        return fail(409, 'ALREADY_MEMBER', 'This person is already a member');
      }
      invites = [{ id: 'i1', ...(body as object), expiresAt }];
      return ok(invites[0]);
    });
    route('DELETE /orgs/o1/invites/i1', () => {
      invites = [];
      return done();
    });
    renderApp('/app/settings/team');
  }

  it('the owner changes a permission and removes a member, but not themselves', async () => {
    openTeam('OWNER');
    const select = await screen.findByLabelText('Permission of Nikhil Joshi');
    expect(screen.queryByLabelText('Permission of Aarav Patel')).toBeNull();
    fireEvent.change(select, { target: { value: 'EDITOR' } });
    await waitFor(() =>
      expect(screen.getByLabelText('Permission of Nikhil Joshi')).toHaveProperty('value', 'EDITOR'),
    );
    expect(sent('PATCH /orgs/o1/members/m2')).toEqual([{ permission: 'EDITOR' }]);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Remove Nikhil Joshi' })).toBeTruthy(),
    );
    click('Remove Nikhil Joshi');
    expect(sent('DELETE /orgs/o1/members/m2')).toEqual([]);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(screen.queryByText('Nikhil Joshi')).toBeNull());
  });

  it('the owner invites somebody and cancels the invite', async () => {
    openTeam('OWNER');
    expect(await screen.findByText('No open invites.')).toBeTruthy();
    type('Email', 'u2@x.in');
    click('Send invite');
    expect(await screen.findByText('This person is already a member')).toBeTruthy();
    type('Email', 'New@X.in');
    type('Permission', 'VIEWER');
    click('Send invite');
    expect(await screen.findByText('✓ Invite sent to new@x.in')).toBeTruthy();
    expect(sent('POST /orgs/o1/invites')[1]).toEqual({ email: 'new@x.in', permission: 'VIEWER' });
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel the invite to new@x.in' }));
    expect(await screen.findByText('No open invites.')).toBeTruthy();
    expect(screen.queryByText(/Invite sent/)).toBeNull();
  });

  it('a viewer sees the team, and no buttons or invites', async () => {
    openTeam('VIEWER');
    expect(await screen.findByText('Nikhil Joshi')).toBeTruthy();
    expect(screen.queryByLabelText('Permission of Nikhil Joshi')).toBeNull();
    expect(screen.queryByText('Invites')).toBeNull();
    expect(sent('GET /orgs/o1/invites')).toEqual([]);
  });
});
