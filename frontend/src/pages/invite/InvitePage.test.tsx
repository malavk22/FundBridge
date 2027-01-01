// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { calls, fail, logIn, ok, renderApp, route, userFor } from '../../test/mockApi';

const org = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs' };

const preview = () =>
  route('GET /invites/abc123/preview', () =>
    ok({ orgName: 'Krishi Grid Labs', permission: 'EDITOR' }),
  );

describe('/invite/:token', () => {
  beforeEach(preview);

  it('asks a visitor to log in or create an account, without calling the server', async () => {
    route('POST /auth/refresh', () => fail(401, 'INVALID_REFRESH_TOKEN'));
    renderApp('/invite/abc123');

    expect(await screen.findByRole('heading', { name: 'Join Krishi Grid Labs' })).toBeTruthy();
    expect(screen.getByText(/with permission to edit/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Log in' }).getAttribute('href')).toBe('/login');
    expect(screen.getByRole('link', { name: 'Create account' }).getAttribute('href')).toBe(
      '/register',
    );
    expect(screen.queryByRole('button', { name: 'Accept invite' })).toBeNull();
    expect(calls.some((call) => call.key.includes('/accept'))).toBe(false);
  });

  it('accepts the invite only when the button is pressed, then refreshes the user and opens the app', async () => {
    let joined = false;
    logIn(() => userFor('FOUNDER_MEMBER', joined ? org : null));
    route('POST /invites/abc123/accept', () => {
      joined = true;
      return ok({});
    });
    renderApp('/invite/abc123');

    expect(await screen.findByText('user@demo.fundbridge')).toBeTruthy();
    expect(calls.some((call) => call.key.includes('/accept'))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Accept invite' }));

    expect(await screen.findByText(/Hello, Aarav Patel/)).toBeTruthy();
    expect(screen.getByText(/Organisation: Krishi Grid Labs/)).toBeTruthy();
    expect(calls.filter((call) => call.key === 'POST /api/v1/invites/abc123/accept')).toHaveLength(
      1,
    );
  });

  it.each([
    ['INVALID_TOKEN', 'This invite is invalid or has expired'],
    ['INVITE_EMAIL_MISMATCH', 'This invite was sent to a different email address'],
    ['ACCOUNT_TYPE_MISMATCH', 'founders join startups and investors join investor firms'],
    ['ALREADY_IN_ORG', 'You already belong to an organisation'],
  ])('explains %s in plain words', async (code, text) => {
    logIn(() => userFor('FOUNDER_MEMBER', null));
    route('POST /invites/abc123/accept', () => fail(code === 'INVALID_TOKEN' ? 400 : 403, code));
    renderApp('/invite/abc123');

    fireEvent.click(await screen.findByRole('button', { name: 'Accept invite' }));

    expect((await screen.findByRole('alert')).textContent).toContain(text);
    expect(screen.getByRole('button', { name: 'Accept invite' })).toBeTruthy(); // can try again
  });
});

describe('/invite/:token with a bad token', () => {
  it('says the invite is not valid, and offers no buttons', async () => {
    route('POST /auth/refresh', () => fail(401, 'INVALID_REFRESH_TOKEN'));
    route('GET /invites/abc123/preview', () => fail(404, 'NOT_FOUND'));
    renderApp('/invite/abc123');

    expect(await screen.findByRole('heading', { name: 'Invite not valid' })).toBeTruthy();
    expect(screen.getByText(/invalid or has expired/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Log in' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Accept invite' })).toBeNull();
  });
});

describe('an invited new user', () => {
  it('signs up, verifies the email and logs in, and lands on the invite page again', async () => {
    let loggedIn = false;
    route('POST /auth/refresh', () =>
      loggedIn ? ok({ accessToken: 'a1' }) : fail(401, 'INVALID_REFRESH_TOKEN'),
    );
    route('GET /invites/abc123/preview', () =>
      ok({ orgName: 'Krishi Grid Labs', permission: 'EDITOR' }),
    );
    route('POST /auth/register', () => ok({}));
    route('POST /auth/verify-email', () => ok({}));
    const user = userFor('FOUNDER_OWNER', null);
    route('POST /auth/login', () => {
      loggedIn = true;
      return ok({ accessToken: 'a1', user });
    });
    route('GET /me', () => ok(user));
    renderApp('/invite/abc123');

    fireEvent.click(await screen.findByRole('link', { name: 'Create account' }));
    fireEvent.change(await screen.findByLabelText('Full name'), {
      target: { value: 'Aarav Patel' },
    });
    fireEvent.change(screen.getByLabelText('Work email'), {
      target: { value: 'user@demo.fundbridge' },
    });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Long-enough-1' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    fireEvent.change(await screen.findByLabelText('Verification code'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify/i }));

    expect(await screen.findByText('Email verified. You can log in now.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@demo.fundbridge' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Long-enough-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    // back on the invite page, with the button to join
    expect(await screen.findByRole('heading', { name: 'Join Krishi Grid Labs' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Accept invite' })).toBeTruthy();
  });
});
