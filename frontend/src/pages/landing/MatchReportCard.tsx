import { Badge } from '../../components/ui/Badge';
import { buttonClass } from '../../components/ui/Button';
import { ScoreBar } from '../../components/ui/ScoreBar';
import { ScoreNumber } from '../../components/ui/ScoreNumber';

const rows = [
  { label: 'Sector fit', score: 30, max: 30 },
  { label: 'Stage fit', score: 20, max: 20 },
  { label: 'Ticket size', score: 22, max: 25 },
  { label: 'Location and thesis', score: 20, max: 25 },
];

// A sample match report. Fixed sample numbers; the buttons are only part of the picture.
export function MatchReportCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white text-left shadow-preview">
      <div className="flex justify-between border-b border-line-soft px-[22px] py-[13px] font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
        <span>Match report</span>
        <span>Sample</span>
      </div>
      <div className="flex items-end gap-5 px-6 pb-2 pt-[22px]">
        <div className="flex-1">
          <p className="text-[26px] font-medium tracking-[-0.02em] text-ink">Krishi Grid Labs</p>
          <p className="mt-[5px] text-sm">AgriTech · Seed · Ahmedabad · Raising ₹40L</p>
          <div data-arrow="badges-to" className="mt-3 flex gap-1.5">
            <Badge variant="verified">✓ CIN verified</Badge>
            <Badge variant="verified">✓ DPIIT</Badge>
          </div>
        </div>
        <div data-arrow="score-to" className="text-right">
          <ScoreNumber value={92} caption="Match / 100" size={88} />
        </div>
      </div>
      <div className="px-6 pb-[22px] pt-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center gap-3.5 border-t border-line-soft py-[11px]"
          >
            <span className="w-[150px] text-sm text-ink">{row.label}</span>
            <div className="flex-1">
              <ScoreBar value={row.score} max={row.max} size="lg" />
            </div>
            <span className="font-mono text-[13px] text-ink">
              {row.score} / {row.max}
            </span>
          </div>
        ))}
        <div className="mt-3.5 flex gap-2.5">
          <span className={`${buttonClass('primary')} flex-1`}>Request financials</span>
          <span className={buttonClass('ghost')}>Shortlist</span>
        </div>
      </div>
    </div>
  );
}
