import { Badge } from '../../components/ui/Badge';

// Two small sample pictures inside the founder and investor cards. Fixed sample numbers.

export function RoundSample() {
  return (
    <div className="rounded-lg bg-canvas p-[18px]">
      <div className="mb-2 flex justify-between font-mono text-[11px] uppercase tracking-[0.06em]">
        <span className="text-muted">Seed round · ₹40 lakh</span>
        <span className="text-green-ink">38% soft committed</span>
      </div>
      <div aria-hidden="true" className="h-2 rounded bg-line">
        <div className="h-2 w-[38%] rounded bg-green" />
      </div>
      <div className="mt-3.5 flex justify-between text-[13px] text-ink">
        <span>6 investors in pipeline</span>
        <span>23 docs opened</span>
        <span>2 meetings</span>
      </div>
    </div>
  );
}

const thesis = [
  { label: 'AgriTech', on: true },
  { label: 'Seed', on: true },
  { label: '₹10–50L', on: false },
  { label: 'Gujarat', on: false },
];

export function ThesisSample() {
  return (
    <div className="rounded-lg bg-canvas p-[18px]">
      <div className="flex flex-wrap gap-1.5">
        {thesis.map((item) => (
          <span
            key={item.label}
            className={`rounded-full border px-3 py-[7px] text-[13px] ${
              item.on ? 'border-ink bg-ink text-white' : 'border-field bg-white text-ink'
            }`}
          >
            {item.label}
          </span>
        ))}
      </div>
      <div className="mt-3.5 flex items-center justify-between rounded-[10px] border border-line bg-white px-3.5 py-3">
        <span className="text-sm font-semibold text-ink">
          Krishi Grid Labs <Badge variant="verified">✓ Verified</Badge>
        </span>
        <span className="text-[26px] font-light text-ink">92</span>
      </div>
    </div>
  );
}
