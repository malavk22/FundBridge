import type { Round } from '../../api/rounds';
import { DarkCard } from '../../components/ui/DarkCard';
import { ErrorState } from '../../components/ui/ErrorState';
import { usageColors } from '../../lib/colors';
import { formatRupees } from '../../lib/money';
import { usageCategories, usageTotal, usageValues } from '../round/fundUsage';
import { FundUsagePie } from '../round/FundUsagePie';
import { instruments } from '../round/roundFields';
import { Facts, ViewCard } from './ViewCard';

const money = (paise: string | null) => (paise ? formatRupees(BigInt(paise)) : null);
const nameOf = (instrument: string) => instruments.find(([id]) => id === instrument)?.[1] ?? '';
const labelOf = (category: string) =>
  usageCategories.find((item) => item.id === category)?.label ?? category;
const statusWords = { DRAFT: 'Draft', OPEN: '● Open', CLOSED: 'Closed' };

// "2027-02-28" -> "28 Feb 2027"
const dayText = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// The black card next to every tab
export function RoundCard({ round }: { round: Round }) {
  const terms = [
    nameOf(round.instrument),
    round.preMoneyPaise && `Pre-money ${money(round.preMoneyPaise)}`,
    `Min ticket ${money(round.minTicketPaise)}`,
  ];
  return (
    <DarkCard
      label="Funding round"
      status={statusWords[round.status]}
      amount={money(round.amountPaise) ?? ''}
      note={terms.filter(Boolean).join(' · ')}
      rows={round.fundUsage.map((item) => ({
        label: labelOf(item.category),
        value: `${item.pct}%`,
      }))}
      footer={round.closeDate ? `Closes ${dayText(round.closeDate)}` : undefined}
    />
  );
}

// The rounds could not be read, so nobody knows if there is an open one
export function RoundProblem() {
  return (
    <ErrorState title="Could not load the funding round">Reload the page to try again.</ErrorState>
  );
}

// The Funding round tab
export function RoundSection({ round }: { round: Round | null }) {
  if (!round) {
    return (
      <ViewCard title="Funding round">
        <p className="p-5 text-sm">There is no open round right now.</p>
      </ViewCard>
    );
  }
  const values = usageValues(round.fundUsage);
  return (
    <>
      <ViewCard title="Funding round" note={statusWords[round.status]}>
        <div className="p-5">
          <Facts
            items={[
              ['Raising', money(round.amountPaise)],
              ['Minimum ticket', money(round.minTicketPaise)],
              ['Instrument', nameOf(round.instrument)],
              ['Pre-money valuation', money(round.preMoneyPaise)],
              ['Close date', round.closeDate && dayText(round.closeDate)],
              ['What the money will achieve', round.milestones],
              ['How investors could exit', round.exitRoute],
            ]}
          />
        </div>
      </ViewCard>
      {round.fundUsage.length > 0 && (
        <ViewCard title="Use of funds">
          <div className="grid items-center gap-6 p-5 sm:grid-cols-2">
            <ul className="flex flex-col gap-3 text-sm text-ink sm:max-w-[320px]">
              {round.fundUsage.map((item) => (
                <li key={item.category} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: usageColors[item.category] }}
                  />
                  <span className="flex-1">{labelOf(item.category)}</span>
                  <span className="font-mono">{item.pct}%</span>
                </li>
              ))}
            </ul>
            <FundUsagePie values={values} total={usageTotal(values)} />
          </div>
        </ViewCard>
      )}
    </>
  );
}
