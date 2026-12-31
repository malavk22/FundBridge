// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DataRoomSection } from '../pages/landing/DataRoomSection';
import { VerificationSection } from '../pages/landing/VerificationSection';
import { PublicLayout } from './PublicLayout';

const scrolled: string[] = [];

beforeEach(() => {
  scrolled.length = 0;
  // jsdom has no scrollIntoView
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled.push(this.id);
  };
});

afterEach(cleanup);

function LandingStub() {
  return (
    <>
      <section id="founders">founders</section>
      <section id="trust">trust</section>
    </>
  );
}

describe('footer links to a section of the landing page', () => {
  it('scrolls to the section when a footer link is clicked', async () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingStub />} />
            <Route path="/about" element={<p>about</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const footer = within(screen.getByRole('contentinfo')); // the header has links with the same names
    fireEvent.click(footer.getByRole('link', { name: 'For founders' }));
    await waitFor(() => expect(scrolled).toEqual(['founders']));

    fireEvent.click(footer.getByRole('link', { name: 'Verification' }));
    await waitFor(() => expect(scrolled).toEqual(['founders', 'trust']));
  });

  it('does not scroll when the address has no section', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingStub />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(scrolled).toEqual([]);
  });
});

describe('landing text matches docs/06-security.md', () => {
  it('does not claim a phone code in the verification levels', () => {
    render(<VerificationSection />);

    expect(screen.getByText('Identity check')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/phone|sms/i);
  });

  it('says two-factor login is available for everyone and required for admins', () => {
    render(<DataRoomSection />);

    expect(screen.getByText(/Available for every account, and required for admins/)).toBeTruthy();
  });
});
