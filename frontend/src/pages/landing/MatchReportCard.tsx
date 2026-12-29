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
      <div className="flex flex-col gap-3 px-6 pb-2 pt-[22px] sm:flex-row sm:items-end sm:gap-5">
        <div className="flex-1">
          <p className="text-[26px] font-medium tracking-[-0.02em] text-ink">Krishi Grid Labs</p>
          <p className="mt-[5px] text-sm">AgriTech · Seed · Ahmedabad · Raising ₹40L</p>
          <div data-arrow="badges-to" className="mt-3 flex gap-1.5">
            <Badge variant="verified">✓ CIN verified</Badge>
            <Badge variant="verified">✓ DPIIT</Badge>
          </div>
        </div>
        <div data-arrow="score-to" className="sm:text-right">
          <ScoreNumber value={92} caption="Match / 100" size={88} />
        </div>
      </div>
      <div className="px-6 pb-[22px] pt-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3.5 gap-y-1.5 border-t border-line-soft py-[11px] sm:grid-cols-[150px_1fr_auto]"
          >
            <span className="text-sm text-ink">{row.label}</span>
            {/* On a phone the bar goes on its own line under the label and the score (order-1 moves it last) */}
            <div className="order-1 col-span-2 sm:order-none sm:col-span-1">
              <ScoreBar value={row.score} max={row.max} size="lg" />
            </div>
            <span className="font-mono text-[13px] text-ink">
              {row.score} / {row.max}
            </span>
          </div>
        ))}
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          <span className={`${buttonClass('primary')} min-w-[150px] flex-1`}>
            Request financials
          </span>
          <span className={buttonClass('ghost')}>Shortlist</span>
        </div>
      </div>
    </div>
  );
}
