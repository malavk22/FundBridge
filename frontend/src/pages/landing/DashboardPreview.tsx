import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { BarChart } from '../../components/ui/BarChart';
import { CurveArrow } from '../../components/ui/CurveArrow';
import { ScoreBar } from '../../components/ui/ScoreBar';

// Sample numbers for the picture of the dashboard. Nothing here comes from the API.
const kpis = [
  { label: 'New matches', value: '14', note: '+5 since Monday' },
  { label: 'Avg match', value: '81', note: 'Top 20 startups' },
  { label: 'Verified', value: '92%', note: 'Of profiles shown' },
];

const weeks = [79, 96, 88, 121, 109, 138, 128, 155, 147, 193].map((value, index) => ({
  label: `W${index + 1}`,
  value,
}));

const feed = [
  {
    initials: 'KG',
    name: 'Krishi Grid Labs',
    verified: true,
    meta: 'AgriTech · Seed · 2 min ago',
    score: 92,
  },
  {
    initials: 'KF',
    name: 'KhataFlow',
    verified: true,
    meta: 'FinTech · Seed · 6 min ago',
    score: 87,
  },
  {
    initials: 'VR',
    name: 'VoltRide Mobility',
    verified: false,
    meta: 'EV · Pre-seed · 11 min ago',
    score: 81,
  },
  {
    initials: 'SB',
    name: 'ShikshaBox',
    verified: true,
    meta: 'EdTech · Seed · 18 min ago',
    score: 78,
  },
  {
    initials: 'LS',
    name: 'LoomStack',
    verified: true,
    meta: 'D2C · Pre-seed · 25 min ago',
    score: 72,
  },
];

const notes = [
  { label: 'At a glance', title: 'Your week in three numbers', width: 'lg:w-[250px]' },
  { label: 'Trend', title: 'Interest, week by week', width: 'lg:w-[420px]' },
  { label: 'Live feed', title: 'New matches, best first', width: 'lg:flex-1' },
];

// The three notes sit over the three panels, each with a green arrow pointing down at its panel.
export function DashboardPreview() {
  return (
    <div className="mx-auto mt-11 max-w-[1100px] text-left">
      <div className="hidden lg:flex" aria-hidden="false">
        {notes.map((note) => (
          <div key={note.label} className={`flex flex-col items-center text-center ${note.width}`}>
            <p className="font-mono text-label uppercase text-green-ink">{note.label}</p>
            <p className="mt-1 text-base font-medium text-ink">{note.title}</p>
            <CurveArrow className="mt-2" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-preview lg:-mt-0.5">
        <div className="flex justify-between border-b border-line-soft px-5 py-3 font-mono text-[11px] uppercase tracking-[0.06em]">
          <span className="text-muted">Investor dashboard · R. Shah</span>
          <span className="text-green-ink">● Updating</span>
        </div>
        <div className="flex flex-col lg:flex-row">
          <div className="flex flex-col lg:w-[250px] lg:border-r lg:border-line-soft">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="flex-1 border-b border-line-soft px-[22px] py-[18px]">
                <p className="font-mono text-label uppercase text-muted">{kpi.label}</p>
                <p className="mt-1.5 text-[40px] font-light leading-none tracking-[-0.04em] text-ink">
                  {kpi.value}
                </p>
                <p className="mt-1.5 text-xs text-green-ink">{kpi.note}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col border-line-soft px-[22px] py-[18px] lg:w-[420px] lg:border-r">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-ink">Matches per week</span>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-green-ink">
                ▲ 31% vs last week
              </span>
            </div>
            <div className="mt-3.5 flex-1">
              <BarChart data={weeks} height={240} showValues={false} />
            </div>
          </div>
          <ul className="min-w-0 flex-1">
            {feed.map((row) => (
              <li
                key={row.name}
                className="flex items-center gap-3 border-b border-line-soft px-[18px] py-[13px]"
              >
                <Avatar initials={row.initials} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-ink">{row.name}</span>
                    <Badge variant={row.verified ? 'verified' : 'review'}>
                      {row.verified ? '✓ Verified' : 'In review'}
                    </Badge>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
                    {row.meta}
                  </span>
                  <div className="mt-[7px]">
                    <ScoreBar value={row.score} tone="green" size="thin" />
                  </div>
                </div>
                <span className="w-9 text-right text-2xl font-light text-ink">{row.score}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
