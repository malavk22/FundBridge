import type { ReactNode } from 'react';
import { Sparkline } from './Sparkline';

type KpiTileProps = {
  label: string;
  value: ReactNode;
  note?: string;
  // good = green, warn = amber, neutral = grey
  tone?: 'good' | 'warn' | 'neutral';
  bars?: number[];
};

const toneClass = { good: 'text-green-ink', warn: 'text-amber-ink', neutral: 'text-muted' };

export function KpiTile({ label, value, note, tone = 'good', bars }: KpiTileProps) {
  return (
    <div className="flex items-end justify-between rounded-lg border border-line bg-white px-[18px] py-4">
      <div>
        <p className="font-mono text-label uppercase text-muted">{label}</p>
        <p className="mt-2 text-[40px] font-light leading-none tracking-[-0.04em] text-ink">
          {value}
        </p>
        {note && <p className={`mt-1.5 text-xs ${toneClass[tone]}`}>{note}</p>}
      </div>
      {bars && <Sparkline values={bars} />}
    </div>
  );
}
