import { CurveUnderline } from '../../components/ui/CurveUnderline';

// Fixed sample numbers, like the sign-up panel. They are not real activity.
const rows = [
  { label: 'New matches', detail: 'Since Tuesday', value: '7' },
  { label: 'Replies waiting', detail: 'From investors', value: '2' },
  { label: 'Next meeting', detail: 'With Western Seed Fund', value: 'Thu 11:00' },
];

// Right-hand panel on the login page (shown from 1280px up by AuthLayout)
export function LoginPanel() {
  return (
    <div className="w-[470px] max-w-full">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-green-ink">
        Welcome back
      </p>
      <h2 className="mb-6 mt-3 text-[40px] font-normal leading-[1.1] tracking-[-0.04em] text-ink">
        Pick up where you <CurveUnderline>left off.</CurveUnderline>
      </h2>
      <div className="rounded-[14px] border border-line bg-white p-5">
        <div className="flex justify-between font-mono text-label uppercase tracking-[0.08em] text-muted">
          <span>Since your last visit</span>
          <span>Sample</span>
        </div>
        {rows.map((row) => (
          <div
            key={row.label}
            className="mt-2.5 flex items-center gap-3 border-t border-line-soft py-3"
          >
            <div className="flex-1">
              <p className="text-sm font-semibold text-ink">{row.label}</p>
              <span className="font-mono text-label uppercase tracking-[0.06em] text-muted">
                {row.detail}
              </span>
            </div>
            <span className="text-2xl font-light text-ink">{row.value}</span>
          </div>
        ))}
      </div>
      <p className="mt-[18px] font-mono text-label text-muted">
        Discovery and collaboration only. FundBridge never handles money.
      </p>
    </div>
  );
}
