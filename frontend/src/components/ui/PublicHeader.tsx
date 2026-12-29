import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonClass } from './Button';
import { Logo } from './Logo';

type PublicHeaderProps = { links: { href: string; label: string }[] };

export function PublicHeader({ links }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="border-b border-line-soft bg-white">
      <div className="mx-auto flex max-w-site items-center justify-between gap-4 px-8 py-4">
        <Logo size="lg" />
        <nav
          aria-label="Main"
          className="hidden gap-[30px] font-mono text-xs uppercase tracking-[0.08em] text-ink md:flex"
        >
          {links.map((link) => (
            <a key={link.href} href={link.href} className="hover:underline">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-2.5 md:flex">
          <Link to="/login" className="px-3.5 py-2.5 font-medium text-ink">
            Log in
          </Link>
          <Link to="/register" className={buttonClass('primary')}>
            Get started
          </Link>
        </div>
        <button
          ref={menuButton}
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-field text-ink md:hidden"
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>
      {menuOpen && (
        <div id="mobile-menu" className="border-t border-line-soft px-8 pb-6 pt-2 md:hidden">
          <nav
            aria-label="Main"
            className="flex flex-col font-mono text-xs uppercase tracking-[0.08em] text-ink"
          >
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="border-b border-line-soft py-3.5"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-5 flex flex-col gap-2.5">
            <Link to="/login" onClick={closeMenu} className={buttonClass('ghost')}>
              Log in
            </Link>
            <Link to="/register" onClick={closeMenu} className={buttonClass('primary')}>
              Get started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
