import { Link } from 'react-router-dom';
import { buttonClass } from './Button';
import { Logo } from './Logo';

type PublicHeaderProps = { links: { href: string; label: string }[] };

export function PublicHeader({ links }: PublicHeaderProps) {
  return (
    <header className="border-b border-line-soft bg-white">
      <div className="mx-auto flex max-w-site items-center justify-between gap-4 px-8 py-4">
        <Logo size="lg" />
        <nav
          aria-label="Main"
          className="flex gap-[30px] font-mono text-xs uppercase tracking-[0.08em] text-ink"
        >
          {links.map((link) => (
            <a key={link.href} href={link.href} className="hover:underline">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <Link to="/login" className="px-3.5 py-2.5 font-medium text-ink">
            Log in
          </Link>
          <Link to="/register" className={buttonClass('primary')}>
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
