// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RegisterPage from './RegisterPage';

const fetchMock = vi.fn();

function VerifyEmail() {
  const state = useLocation().state as { email: string };
  return <p>Code sent to {state.email}</p>;
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: {} }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
      </Routes>
    </MemoryRouter>,
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fillForm() {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: ' Aarav Patel ' } });
  fireEvent.change(screen.getByLabelText('Work email'), {
    target: { value: '  Aarav@Demo.FundBridge ' },
  });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Long-enough-1' } });
}

describe('register page', () => {
  it('sends the cleaned values, with the terms as true, and goes to verify-email', async () => {
    fillForm();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Code sent to aarav@demo.fundbridge')).toBeTruthy();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/auth/register');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      accountType: 'FOUNDER',
      fullName: 'Aarav Patel',
      email: 'aarav@demo.fundbridge',
      password: 'Long-enough-1',
      acceptedTerms: true,
    });
  });

  it('does not call the server until the terms are accepted', async () => {
    fillForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('You need to accept the terms to continue')).toBeTruthy();
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it('uses the same password rule as the reset page: at least 10 characters', async () => {
    fillForm();
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Use at least 10 characters')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
