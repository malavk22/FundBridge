import { Badge } from '../../components/ui/Badge';
import { ScoreBar } from '../../components/ui/ScoreBar';
import { SectionHeading } from './SectionHeading';

const levels = [
  {
    level: 'L1',
    title: 'Email and phone',
    text: 'Confirmed by code on sign-up.',
    who: 'Everyone',
    percent: 25,
  },
  {
    level: 'L2',
    title: 'Company check',
    text: 'CIN format and officer review against company documents.',
    who: 'Startups',
    percent: 50,
  },
  {
    level: 'L3',
    title: 'DPIIT or SEBI',
    text: 'DPIIT recognition for startups, SEBI registration for funds.',
    who: 'Both sides',
    percent: 75,
  },
  {
    level: 'L4',
    title: 'CA-certified revenue',
    text: 'A chartered accountant signs off the revenue numbers.',
    who: 'Startups',
    percent: 100,
  },
];

export function VerificationSection() {
  return (
    <section id="trust" className="scroll-mt-6 border-t border-line-soft bg-white">
      <div className="mx-auto max-w-site px-8 py-24">
        <SectionHeading
          label="Verification"
          title="Four levels of trust"
          intro="Each level adds a badge to the profile and raises the trust score. Nothing is hidden behind a paywall."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {levels.map((item) => (
            <div key={item.level} className="rounded-xl border border-line bg-white p-[22px]">
              <div className="flex items-center justify-between">
                <p className="text-5xl font-light leading-none tracking-[-0.04em] text-ink">
                  {item.level}
                </p>
                <Badge variant="verified">✓ {item.level}</Badge>
              </div>
              <div className="mb-3 mt-4">
                <ScoreBar value={item.percent} tone="green" size="slim" />
              </div>
              <p className="text-lg font-medium text-ink">{item.title}</p>
              <p className="mb-3 mt-1.5 text-sm leading-[1.55]">{item.text}</p>
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
                For: {item.who}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
