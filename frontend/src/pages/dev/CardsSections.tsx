import { Badge } from '../../components/ui/Badge';
import { BarChart } from '../../components/ui/BarChart';
import { BestFitCard } from '../../components/ui/BestFitCard';
import { Button } from '../../components/ui/Button';
import { DarkCard } from '../../components/ui/DarkCard';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { KanbanCard, KanbanColumn } from '../../components/ui/KanbanColumn';
import { LockedCard } from '../../components/ui/LockedCard';
import { Section } from './Section';

type Startup = { name: string; sector: string; level: string; when: string };

const startups: Startup[] = [
  { name: 'ShikshaBox', sector: 'EdTech', level: '✓ L3 DPIIT', when: 'Today' },
  { name: 'LoomStack', sector: 'D2C', level: '✓ L2 CIN', when: 'Yesterday' },
  { name: 'MediTrack', sector: 'HealthTech', level: '✓ L2 CIN', when: '2 days' },
];

const startupColumns: Column<Startup>[] = [
  {
    header: 'Startup',
    cell: (row) => (
      <>
        <b className="font-semibold">{row.name}</b>{' '}
        <span className="text-[13px] text-body">{row.sector}</span>
      </>
    ),
  },
  { header: 'Level', width: 150, cell: (row) => <Badge variant="verified">{row.level}</Badge> },
  {
    header: 'When',
    width: 110,
    cell: (row) => <span className="font-mono text-xs text-muted">{row.when}</span>,
  },
];

const mrr = [
  { label: 'Jul', value: 1.6 },
  { label: 'Aug', value: 1.9 },
  { label: 'Sep', value: 2.2 },
  { label: 'Oct', value: 2.5 },
  { label: 'Nov', value: 2.8 },
  { label: 'Dec', value: 3.2 },
];

export function TableSection() {
  return (
    <Section title="Table" wide>
      <DataTable
        title="Newly verified startups"
        caption="Last 7 days"
        columns={startupColumns}
        rows={startups}
        rowKey={(row) => row.name}
      />
    </Section>
  );
}

export function BestFitSection() {
  return (
    <Section title="Best fit card" wide>
      <BestFitCard
        name="Krishi Grid Labs"
        badge={<Badge variant="verified">✓ Verified</Badge>}
        subtitle="AgriTech · Seed · Ahmedabad · Price discovery for small farmers"
        facts={[
          { label: 'Raising', value: '₹40L' },
          { label: 'MRR', value: '₹3.2L' },
          { label: 'Growth', value: '+14%' },
          { label: 'Trust', value: '88' },
        ]}
        rows={[
          { label: 'Sector fit', score: 30, max: 30 },
          { label: 'Stage fit', score: 20, max: 20 },
          { label: 'Ticket size', score: 22, max: 25 },
          { label: 'Location, thesis', score: 20, max: 25 },
        ]}
        score={92}
        action={<Button>View profile</Button>}
      />
    </Section>
  );
}

export function RoundSection() {
  return (
    <>
      <Section title="Dark card and locked card">
        <div className="space-y-4">
          <DarkCard
            label="Seed round"
            status="● Open · closes 28 Feb"
            amount="₹15L"
            ofText="of ₹40 lakh"
            percent={38}
            rows={[
              { label: 'Soft commitments', value: '3 investors' },
              { label: 'In due diligence', value: '2 investors' },
              { label: 'Term sheets', value: '1 (v2 sent)' },
            ]}
            action={
              <Button variant="secondary" className="w-full">
                Edit round
              </Button>
            }
          />
          <LockedCard
            title="Financials are locked"
            action={
              <Button variant="secondary" size="sm">
                Request data room
              </Button>
            }
          >
            They open after the founder accepts your request. Every file you open is watermarked
            with your email.
          </LockedCard>
        </div>
      </Section>
      <Section title="Bar chart (MRR by month, ₹ lakh)">
        <BarChart data={mrr} />
      </Section>
    </>
  );
}

export function KanbanSection() {
  return (
    <Section title="Kanban columns" wide>
      <div className="grid grid-cols-5 gap-3">
        <KanbanColumn title="Contacted" count={2}>
          <KanbanCard
            title="Sabarmati Angels"
            subtitle="Angel network · ₹10–50L"
            status="Waiting for reply · 2 days"
          />
          <KanbanCard title="M. Desai" subtitle="Angel · ₹5–15L" status="Chat open" />
        </KanbanColumn>
        <KanbanColumn title="Meeting" count={1}>
          <KanbanCard title="R. Shah" subtitle="Angel · ₹10–25L" status="Call 22 Dec, 16:00" />
        </KanbanColumn>
        <KanbanColumn title="Due diligence" count={1}>
          <KanbanCard
            title="Western Seed Fund"
            subtitle="SEBI AIF Cat I · ₹25L–1Cr"
            status="DD checklist 6 / 9"
          />
        </KanbanColumn>
        <KanbanColumn title="Term sheet" count={1}>
          <KanbanCard
            title="K. Mehta"
            subtitle="Accredited angel · ₹15L"
            status="Version 2 sent for comments"
          />
        </KanbanColumn>
        <KanbanColumn title="Closed" count={0} emptyText="Both sides confirm to close" />
      </div>
    </Section>
  );
}
