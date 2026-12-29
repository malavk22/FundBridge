import { Link } from 'react-router-dom';
import { Logo } from './Logo';

type FooterColumn = { title: string; links: { to: string; label: string }[] };

type FooterProps = { tagline: string; columns: FooterColumn[]; disclaimer: string };

export function Footer({ tagline, columns, disclaimer }: FooterProps) {
  return (
    <footer className="bg-ink text-dark-muted">
      <div className="mx-auto max-w-site px-8 pb-9 pt-14">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-[360px]">
            <Logo size="lg" onDark />
            <p className="mt-3.5 text-sm leading-[1.6]">{tagline}</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:flex sm:gap-[72px]">
            {columns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <p className="font-mono text-label uppercase text-dark-faint">{column.title}</p>
                {column.links.map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="mt-2.5 block text-sm text-dark-link hover:underline"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-11 flex flex-col justify-between gap-2 border-t border-dark-line pt-5 font-mono text-xs tracking-[0.06em] text-dark-faint md:flex-row md:gap-6">
          <span>{disclaimer}</span>
          <span className="whitespace-nowrap">© {new Date().getFullYear()} FUNDBRIDGE</span>
        </div>
      </div>
    </footer>
  );
}
