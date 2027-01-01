import { useState } from 'react';
import { useSavePreferences, type Preference } from '../../api/investors';
import { useLocations, useSectors, useStages } from '../../api/lookups';
import { InvestorFieldsTab } from './InvestorFieldsTab';
import { PreferencePicker } from './PreferencePicker';
import type { InvestorTabProps } from './investorTabProps';

// The same set in a fixed order, so two lists with the same choices compare as equal
const fingerprint = (rows: Preference[]) =>
  rows
    .map((row) => `${row.kind}|${row.refId ?? ''}|${row.value ?? ''}`)
    .sort()
    .join(',');

// The thesis text and the preferences. One Save button saves both.
export function ThesisTab({ orgId, profile, canEdit, onDirty }: InvestorTabProps) {
  const sectors = useSectors().data ?? [];
  const stages = useStages().data ?? [];
  const locations = useLocations().data ?? [];
  const savePreferences = useSavePreferences(orgId);
  const [baseline, setBaseline] = useState<Preference[]>(profile?.preferences ?? []);
  const [preferences, setPreferences] = useState<Preference[]>(baseline);
  const changed = fingerprint(preferences) !== fingerprint(baseline);

  async function save() {
    if (!changed) return;
    await savePreferences.mutateAsync(preferences);
    setBaseline(preferences);
  }

  return (
    <InvestorFieldsTab
      id="thesis"
      orgId={orgId}
      profile={profile}
      canEdit={canEdit}
      onDirty={onDirty}
      extra={{
        dirty: changed,
        save,
        node: (
          <PreferencePicker
            value={preferences}
            onChange={setPreferences}
            sectors={sectors.filter((sector) => sector.parentId === null)}
            stages={stages}
            locations={locations}
          />
        ),
      }}
    />
  );
}
