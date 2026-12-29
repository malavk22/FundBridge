import { Badge } from '../../components/ui/Badge';
import { CurveUnderline } from '../../components/ui/CurveUnderline';

// Fixed sample names, like the screen design. They are not real investors.
const matches = [
  {
    initials: 'WS',
    name: 'Western Seed Fund',
    badge: '✓ SEBI',
    detail: 'AIF CAT I · ₹25L–1CR',
    score: 88,
  },
  { initials: 'RS', name: 'R. Shah', badge: '✓ Verified', detail: 'Angel · ₹10–25L', score: 84 },
  {
    initials: 'SA',
    name: 'Sabarmati Angels',
    badge: '✓ Verified',
    detail: 'Network · ₹10–50L',
    score: 79,
  },
];

// Right-hand panel on the sign-up page (shown from 1280px up by AuthLayout)
export function SignUpPanel() {
  return (
    <div className="w-[470px] max-w-full">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-green-ink">
        What you get
      </p>
      <h2 className="mb-6 mt-3 text-[40px] font-normal leading-[1.1] tracking-[-0.04em] text-ink">
        Investors who fit your round, <CurveUnderline>verified.</CurveUnderline>
      </h2>
      <div className="rounded-[14px] border border-line bg-white p-5">
        <div className="flex justify-between font-mono text-label uppercase tracking-[0.08em] text-muted">
          <span>Your first matches</span>
          <span>Sample</span>
        </div>
        {matches.map((match) => (
          <div
            key={match.name}
            className="mt-2.5 flex items-center gap-3 border-t border-line-soft py-3"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink text-[11px] font-semibold text-ink"
            >
              {match.initials}
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-ink">
                {match.name} <Badge variant="verified">{match.badge}</Badge>
              </p>
              <span className="font-mono text-label uppercase tracking-[0.06em] text-muted">
                {match.detail}
              </span>
            </div>
            <span className="text-2xl font-light text-ink">{match.score}</span>
          </div>
        ))}
      </div>
      <p className="mt-[18px] font-mono text-label text-muted">
        Discovery and collaboration only. FundBridge never handles money.
      </p>
    </div>
  );
}
