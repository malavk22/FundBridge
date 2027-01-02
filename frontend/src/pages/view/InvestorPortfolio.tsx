import { useSectors } from '../../api/lookups';
import { useProfileList } from '../../api/startups';
import { Badge } from '../../components/ui/Badge';
import { DataTable } from '../../components/ui/DataTable';
import { portfolioStatuses } from '../investor/investorLists';
import { ListBody, ViewCard } from './ViewCard';

export type Company = {
  id: string;
  companyName: string;
  sectorId: string | null;
  year: number | null;
  status: string;
};

// The server leaves out private companies for everybody but the own team
export function InvestorPortfolio({ orgId }: { orgId: string }) {
  const companies = useProfileList<Company>(orgId, 'portfolio', 'investors');
  const sectors = useSectors().data ?? [];
  if (!companies.data?.length) {
    return (
      <ViewCard title="Portfolio">
        <ListBody query={companies} empty="No companies shown yet.">
          {() => null}
        </ListBody>
      </ViewCard>
    );
  }
  const total = companies.data.length;
  return (
    <DataTable
      title="Portfolio"
      caption={`${total} ${total === 1 ? 'company' : 'companies'}`}
      rows={companies.data}
      rowKey={(row) => row.id}
      columns={[
        {
          header: 'Company',
          cell: (row) => <span className="break-words font-semibold">{row.companyName}</span>,
        },
        {
          header: 'Sector',
          width: 180,
          hideOnPhone: true,
          cell: (row) => sectors.find((item) => item.id === row.sectorId)?.name ?? '–',
        },
        {
          header: 'Year',
          width: 80,
          cell: (row) => <span className="font-mono text-[13px]">{row.year ?? '–'}</span>,
        },
        {
          header: 'Status',
          width: 130,
          cell: (row) => (
            <Badge variant={row.status === 'ACTIVE' ? 'verified' : 'neutral'}>
              {portfolioStatuses.find(([id]) => id === row.status)?.[1]}
            </Badge>
          ),
        },
      ]}
    />
  );
}
