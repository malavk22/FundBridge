// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calls, fail, logIn, ok, renderApp, route, userFor } from '../../test/mockApi';

const org = { id: 'o1', kind: 'STARTUP', name: 'Krishi Grid Labs' };

describe('/invite/:token', () => {
  it('asks a visitor to log in or create an account, without calling the server', async () => {
    route('POST /auth/refresh', () => fail(401, 'INVALID_REFRESH_TOKEN'));
    renderApp('/invite/abc123');

    expect(await screen.findByRole('heading', { name: 'Join a team' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Log in' }).getAttribute('href')).toBe('/login');
    expect(screen.getByRole('link', { name: 'Create account' }).getAttribute('href')).toBe(
      '/register',
    );
    expect(screen.queryByRole('button', { name: 'Accept invite' })).toBeNull();
    expect(calls.some((call) => call.key.includes('/invites/'))).toBe(false);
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
    expect(calls.some((call) => call.key.includes('/invites/'))).toBe(false);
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
