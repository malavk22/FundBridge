import { useSectors, useStages } from '../../api/lookups';
import { useProfileList } from '../../api/startups';
import { ItemList } from '../profile/ItemList';
import type { Item } from '../profile/itemLists';
import { SectionCard } from '../profile/SectionCard';
import { exitsList, portfolioList } from './investorLists';
import { infoOf } from './investorSections';
import type { InvestorTabProps } from './investorTabProps';

// The portfolio and exits tabs are lists of rows. Each row is saved at once, so there is no save bar.
export function InvestorListsTab({
  id,
  orgId,
  canEdit,
  onDirty,
}: InvestorTabProps & { id: 'portfolio' | 'exits' }) {
  const sectors = useSectors().data ?? [];
  const stages = useStages().data ?? [];
  const portfolio = useProfileList<Item>(orgId, 'portfolio', 'investors');
  const config =
    id === 'portfolio'
      ? portfolioList(
          sectors.filter((sector) => sector.parentId === null),
          stages,
        )
      : exitsList(portfolio.data ?? []);
  const needsCompany = id === 'exits' && portfolio.data?.length === 0;
  return (
    <SectionCard info={infoOf(id)}>
      {needsCompany && (
        <p className="text-sm">Add a portfolio company first. An exit belongs to one.</p>
      )}
      {!needsCompany && (
        <ItemList orgId={orgId} config={config} canEdit={canEdit} onDirty={onDirty} />
      )}
    </SectionCard>
  );
}
