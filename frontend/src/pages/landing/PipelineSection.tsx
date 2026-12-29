import { KanbanCard, KanbanColumn } from '../../components/ui/KanbanColumn';
import { SectionHeading } from './SectionHeading';

// A small picture of the pipeline board. Fixed sample names.
const columns = [
  { title: 'Contacted', deals: ['Sabarmati Angels', 'M. Desai'] },
  { title: 'Meeting', deals: ['R. Shah'] },
  { title: 'Due diligence', deals: ['Western Seed Fund', 'Harit Ventures'] },
  { title: 'Term sheet', deals: ['K. Mehta'] },
];

export function PipelineSection() {
  return (
    <section className="border-t border-line-soft bg-canvas">
      <div className="mx-auto max-w-site px-8 py-24">
        <SectionHeading
          label="Pipeline and meetings"
          title="From hello to handshake"
          intro="A board for every round. Drag a deal forward, book a call from the same card, keep notes in one place."
        />
        <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((column) => (
            <KanbanColumn key={column.title} title={column.title} count={column.deals.length}>
              {column.deals.map((deal) => (
                <KanbanCard key={deal} title={deal} />
              ))}
            </KanbanColumn>
          ))}
        </div>
      </div>
    </section>
  );
}
