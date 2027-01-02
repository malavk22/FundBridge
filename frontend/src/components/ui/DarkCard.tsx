import type { ReactNode } from 'react';

type DarkCardProps = {
  label: string;
  status: string;
  amount: string;
  ofText?: string;
  // The terms of the round, under the amount
  note?: string;
  // Left out while there is nothing to measure: the bar is not shown
  percent?: number;
  rows: { label: string; value: string }[];
  footer?: string;
  action?: ReactNode;
};

// The funding round card: black, with a green progress bar.
export function DarkCard({
  label,
  status,
  amount,
  ofText,
  note,
  percent,
  rows,
  footer,
  action,
}: DarkCardProps) {
  return (
    <div className="rounded-xl bg-ink p-[22px] text-field">
      <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.06em]">
        <span>{label}</span>
        <span className="text-green-on-dark">{status}</span>
      </div>
      <p className="mt-3 text-[44px] font-light tracking-[-0.04em] text-white">
        {amount} {ofText && <span className="text-xl text-field/70">{ofText}</span>}
      </p>
      {note && <p className="mb-4 mt-1 text-[13px] text-dark-text">{note}</p>}
      {percent !== undefined && (
        <div className="my-4 h-2 rounded bg-dark-line" aria-hidden="true">
          <div className="h-2 rounded bg-green-on-dark" style={{ width: `${percent}%` }} />
        </div>
      )}
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex justify-between border-t border-dark-line py-[9px] text-[13px]"
        >
          <span>{row.label}</span>
          <span className="font-mono text-white">{row.value}</span>
        </div>
      ))}
      {footer && (
        <p className="border-t border-dark-line pt-3 font-mono text-label uppercase text-dark-muted">
          {footer}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
