import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';
import { VisibilityControl } from './VisibilityControl';

const rows = [
  {
    section: 'basics',
    title: 'Basics',
    note: 'Also covers Product, Market, Achievements and patents.',
  },
  { section: 'team', title: 'Team', note: 'The founders and their experience.' },
  {
    section: 'traction',
    title: 'Traction',
    note: 'The monthly numbers. The money columns are shown only after a connection.',
  },
] as const;

// One switch per part of the profile. Each change is saved at once. Financials are not in the list:
// they are always shown only after a connection is accepted.
export function PrivacyTab({ orgId, profile, isOwner }: TabProps) {
  return (
    <SectionCard id="privacy">
      {rows.map((row) => (
        <div
          key={row.section}
          className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft pb-5"
        >
          <div className="max-w-[300px]">
            <h2 className="text-[17px] font-semibold text-ink">{row.title}</h2>
            <p className="text-[13px]">{row.note}</p>
          </div>
          <VisibilityControl
            orgId={orgId}
            profile={profile!}
            section={row.section}
            isOwner={isOwner}
            hideLabel
          />
        </div>
      ))}
      <div className="max-w-[460px]">
        <h2 className="text-[17px] font-semibold text-ink">Financials and risks</h2>
        <p className="text-[13px]">
          Always shown only to people you have accepted a connection with. This cannot be changed.
        </p>
      </div>
    </SectionCard>
  );
}
