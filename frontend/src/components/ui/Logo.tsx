import { Link } from 'react-router-dom';

type LogoProps = { size?: 'md' | 'lg'; onDark?: boolean; to?: string };

// The 12px square and the name. Used in every header and the footer.
export function Logo({ size = 'md', onDark = false, to = '/' }: LogoProps) {
  return (
    <Link to={to} className="flex items-center gap-[9px]">
      <span
        aria-hidden="true"
        className={`inline-block h-3 w-3 ${onDark ? 'bg-white' : 'bg-ink'}`}
      />
      <span
        className={`font-semibold ${size === 'lg' ? 'text-xl tracking-[-0.01em]' : 'text-lg'} ${
          onDark ? 'text-white' : 'text-ink'
        }`}
      >
        FundBridge
      </span>
    </Link>
  );
}
