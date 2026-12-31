import { DataTable, type Column } from '../../components/ui/DataTable';
import { CheckPoints } from './CheckPoints';

type AccessRow = { investor: string; file: string; action: 'VIEW' | 'DOWNLOAD'; time: string };

// Fixed sample rows for the picture of the access log
const rows: AccessRow[] = [
  { investor: 'Western Seed Fund', file: 'FY26 P&L.pdf', action: 'VIEW', time: '12 min' },
  { investor: 'Harit Ventures', file: 'Cap table.pdf', action: 'VIEW', time: '4 min' },
  { investor: 'K. Mehta', file: 'Term sheet v2.pdf', action: 'DOWNLOAD', time: '–' },
  { investor: 'R. Shah', file: 'Pitch deck.pdf', action: 'VIEW', time: '9 min' },
];

const columns: Column<AccessRow>[] = [
  { header: 'Investor', width: 198, cell: (row) => <b className="font-medium">{row.investor}</b> },
  { header: 'File', cell: (row) => row.file },
  {
    header: 'Action',
    width: 106,
    cell: (row) => (
      <span
        className={`font-mono text-xs ${row.action === 'DOWNLOAD' ? 'text-amber-ink' : 'text-ink'}`}
      >
        {row.action}
      </span>
    ),
  },
  {
    header: 'Time',
    hideOnPhone: true,
    width: 88,
    cell: (row) => <span className="whitespace-nowrap font-mono text-xs">{row.time}</span>,
  },
];

const points = [
  {
    title: 'Watermarked with the viewer’s email',
    text: 'Every page shows who opened it and when.',
  },
  { title: 'Share folder by folder', text: 'Pick which investor sees what, and for how long.' },
  { title: 'Every view is logged', text: 'A hash-chained audit log that cannot be edited.' },
  {
    title: 'Two-factor login',
    text: 'Available for every account, and required for admins and verifiers.',
  },
];

export function DataRoomSection() {
  return (
    <section className="border-t border-line-soft bg-white">
      <div className="mx-auto flex max-w-site flex-col items-center gap-16 px-8 py-24 lg:flex-row">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-label uppercase text-green-ink">Data room and trust</p>
          <h2 className="mb-2.5 mt-3 text-balance text-[36px] font-normal leading-[1.08] tracking-[-0.04em] text-ink md:text-[52px]">
            Your documents, your rules
          </h2>
          <p className="mb-[18px] text-lg leading-[1.6]">
            Founders decide who sees what. Investors see exactly what they were given, and nothing
            else.
          </p>
          <CheckPoints points={points} />
        </div>
        <div className="flex w-full flex-col gap-4 lg:w-[560px] lg:shrink-0">
          <DataTable
            title="Document access log"
            caption={<span className="text-green-ink">✓ Audit chain intact</span>}
            columns={columns}
            rows={rows}
            rowKey={(row) => row.investor}
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1 rounded-xl border border-line bg-white p-[18px]">
              <p className="font-mono text-label uppercase text-muted">Watermark</p>
              <p className="mt-2 text-sm text-ink">r.shah@example.com · 29 Dec 2026</p>
            </div>
            <div className="flex-1 rounded-xl border border-line bg-white p-[18px]">
              <p className="font-mono text-label uppercase text-muted">Expires</p>
              <p className="mt-2 text-sm text-ink">Financials · 15 Jan 2027</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
