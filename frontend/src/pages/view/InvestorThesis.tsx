import type { InvestorProfile, PreferenceKind } from '../../api/investors';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { cityName } from '../../components/ui/CityPicker';
import { formatRupees } from '../../lib/money';
import { businessTypes, instruments } from '../investor/preferenceOptions';
import { Facts, ViewCard } from './ViewCard';

// "₹25 lakh – ₹1 crore", "From ₹25 lakh", "Up to ₹1 crore"
function ticketText(profile: InvestorProfile) {
  const low = profile.ticketMinPaise as string | null;
  const high = profile.ticketMaxPaise as string | null;
  if (low && high) return `${formatRupees(BigInt(low))} – ${formatRupees(BigInt(high))}`;
  if (low) return `From ${formatRupees(BigInt(low))}`;
  return high ? `Up to ${formatRupees(BigInt(high))}` : null;
}

// full: the Thesis tab, with the must-haves and all of the preferences
export function InvestorThesis({
  profile,
  full = false,
}: {
  profile: InvestorProfile;
  full?: boolean;
}) {
  const sectors = useSectors().data ?? [];
  const stages = useStages().data ?? [];
  const locations = useLocations().data ?? [];

  const names: [string, string][] = [
    ...sectors.map((item): [string, string] => [item.id, item.name]),
    ...stages.map((item): [string, string] => [item.id, item.label]),
    ...locations.map((item): [string, string] => [item.id, cityName(item)]),
    ...instruments,
    ...businessTypes,
  ];
  const chips = (kind: PreferenceKind) => {
    const chosen = profile.preferences
      .filter((row) => row.kind === kind)
      .map((row) => names.find(([id]) => id === (row.refId ?? row.value))?.[1])
      .filter(Boolean);
    if (chosen.length === 0) return null;
    return (
      <span className="flex flex-wrap gap-1.5">
        {chosen.map((name) => (
          <span key={name} className="rounded-full border border-field px-3 py-1 text-[13px]">
            {name}
          </span>
        ))}
      </span>
    );
  };

  return (
    <ViewCard title="Investment thesis">
      <div className="flex flex-col gap-5 p-5">
        <p className="whitespace-pre-line break-words text-[15px] leading-[1.6] text-ink">
          {profile.thesis ?? 'No thesis written yet.'}
        </p>
        <Facts
          items={[
            ['Sectors', chips('SECTOR')],
            ['Stages', chips('STAGE')],
            ['Ticket size', ticketText(profile)],
            ['Cities', chips('LOCATION')],
            ...(full
              ? ([
                  ['Instruments', chips('INSTRUMENT')],
                  ['Business models', chips('BUSINESS_TYPE')],
                  ['Sectors they avoid', chips('AVOID_SECTOR')],
                  ['Must-haves', profile.mustHaves as string | null],
                ] as [string, React.ReactNode][])
              : []),
          ]}
        />
      </div>
    </ViewCard>
  );
}
