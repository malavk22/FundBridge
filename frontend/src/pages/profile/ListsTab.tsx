import type { SectionId } from './sections';
import { ItemList } from './ItemList';
import {
  achievementsList,
  financialsList,
  ipList,
  priorFundingList,
  risksList,
  type ListConfig,
} from './itemLists';
import { SectionCard } from './SectionCard';
import type { TabProps } from './tabProps';

// Tabs that are only lists of rows. Each row is saved at once, so there is no save bar.
const lists: Record<string, ListConfig[]> = {
  financials: [financialsList, priorFundingList],
  achievements: [achievementsList, ipList],
  risks: [risksList],
};

export function ListsTab({ id, orgId, canEdit, onDirty }: TabProps & { id: SectionId }) {
  return (
    <SectionCard id={id}>
      {lists[id].map((config) => (
        <ItemList
          key={config.path}
          orgId={orgId}
          config={config}
          canEdit={canEdit}
          onDirty={onDirty}
        />
      ))}
    </SectionCard>
  );
}
