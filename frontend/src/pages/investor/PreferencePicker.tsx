import type { Location, Sector, Stage } from '../../api/lookups';
import type { Preference, PreferenceKind } from '../../api/investors';
import { Chip } from '../../components/ui/Chip';
import { Select } from '../../components/ui/Select';

const instruments: [string, string][] = [
  ['EQUITY', 'Equity'],
  ['SAFE', 'SAFE'],
  ['CONVERTIBLE_NOTE', 'Convertible note'],
  ['DEBT', 'Debt'],
  ['GRANT', 'Grant'],
];
const businessTypes: [string, string][] = [
  ['B2B', 'B2B'],
  ['B2C', 'B2C'],
  ['B2B2C', 'B2B2C'],
  ['D2C', 'D2C'],
  ['MARKETPLACE', 'Marketplace'],
  ['SAAS', 'SaaS'],
  ['OTHER', 'Other'],
];

type Props = {
  value: Preference[];
  // Takes a function, so two quick clicks both build on the newest choices
  onChange: (update: (current: Preference[]) => Preference[]) => void;
  sectors: Sector[]; // the main sectors only
  stages: Stage[];
  locations: Location[];
};

// What a row points to: a lookup id for sector, stage and city rows, a fixed word for the others
const byLookup: PreferenceKind[] = ['SECTOR', 'AVOID_SECTOR', 'STAGE', 'LOCATION'];
const keyOf = (row: Preference) => (row.refId ?? row.value) as string;

// The choices after one click on a chip
function toggled(rows: Preference[], kind: PreferenceKind, key: string): Preference[] {
  const without = (other: string) => rows.filter((row) => row.kind !== other || keyOf(row) !== key);
  if (rows.some((row) => row.kind === kind && keyOf(row) === key)) return without(kind);
  const isLookup = byLookup.includes(kind);
  const added = { kind, refId: isLookup ? key : null, value: isLookup ? null : key };
  // A sector is either wanted or avoided (the server refuses both), so the last choice wins
  if (kind === 'SECTOR') return [...without('AVOID_SECTOR'), added];
  if (kind === 'AVOID_SECTOR') return [...without('SECTOR'), added];
  return [...rows, added];
}

export function PreferencePicker({ value, onChange, sectors, stages, locations }: Props) {
  const has = (kind: PreferenceKind, key: string) =>
    value.some((row) => row.kind === kind && keyOf(row) === key);

  const toggle = (kind: PreferenceKind, key: string) =>
    onChange((current) => toggled(current, kind, key));

  const groups: { kind: PreferenceKind; label: string; options: [string, string][] }[] = [
    { kind: 'SECTOR', label: 'Sectors you invest in', options: sectors.map((s) => [s.id, s.name]) },
    {
      kind: 'AVOID_SECTOR',
      label: 'Sectors you avoid',
      options: sectors.map((s) => [s.id, s.name]),
    },
    { kind: 'STAGE', label: 'Stages', options: stages.map((s) => [s.id, s.label]) },
    { kind: 'INSTRUMENT', label: 'Instruments', options: instruments },
    { kind: 'BUSINESS_TYPE', label: 'Business models', options: businessTypes },
  ];

  const place = (id: string) => locations.find((location) => location.id === id);
  const chosenPlaces = value.filter((row) => row.kind === 'LOCATION');
  const freePlaces = locations.filter((location) => !has('LOCATION', location.id));

  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.kind} role="group" aria-label={group.label}>
          <p className="mb-2 text-[13px] font-medium text-ink">{group.label}</p>
          <div className="flex flex-wrap gap-1.5">
            {group.options.map(([key, name]) => (
              <Chip
                key={key}
                selected={has(group.kind, key)}
                onClick={() => toggle(group.kind, key)}
              >
                {name}
              </Chip>
            ))}
          </div>
        </div>
      ))}
      <div role="group" aria-label="Cities you prefer">
        <p className="mb-2 text-[13px] font-medium text-ink">Cities you prefer</p>
        <div className="flex flex-wrap gap-1.5">
          {chosenPlaces.map((row) => (
            <Chip key={keyOf(row)} selected onClick={() => toggle('LOCATION', keyOf(row))}>
              {place(keyOf(row))?.city ?? 'City'} ✕
            </Chip>
          ))}
        </div>
        <div className="mt-2 max-w-[260px]">
          <Select
            aria-label="Add a city"
            value=""
            onChange={(event) => event.target.value && toggle('LOCATION', event.target.value)}
          >
            <option value="">Add a city</option>
            {freePlaces.map((location) => (
              <option key={location.id} value={location.id}>
                {location.city}, {location.state}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}
