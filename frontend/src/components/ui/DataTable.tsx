import type { ReactNode } from 'react';

export type Column<Row> = {
  header: string;
  cell: (row: Row) => ReactNode;
  width?: number;
  // Hide this column on phones (below 640px)
  hideOnPhone?: boolean;
};

type DataTableProps<Row> = {
  title?: string;
  // Small mono text on the right of the title, like "LAST 7 DAYS"
  caption?: ReactNode;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
};

function phoneClass(column: { hideOnPhone?: boolean }) {
  return column.hideOnPhone ? 'hidden sm:table-cell' : '';
}

export function DataTable<Row>({ title, caption, columns, rows, rowKey }: DataTableProps<Row>) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      {title && (
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-3.5">
          <h3 className="text-base font-semibold text-ink">{title}</h3>
          {caption && (
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
              {caption}
            </span>
          )}
        </div>
      )}
      <table className="w-full text-sm text-ink">
        <thead>
          <tr className="border-b border-line-soft">
            {columns.map((column) => (
              <th
                key={column.header}
                scope="col"
                style={{ width: column.width }}
                className={`px-2 py-[11px] text-left first:pl-5 last:pr-5 font-mono text-[11px] font-normal uppercase tracking-[0.04em] text-muted ${phoneClass(column)}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line-soft last:border-b-0">
              {columns.map((column) => (
                <td
                  key={column.header}
                  className={`px-2 py-[13px] first:pl-5 last:pr-5 ${phoneClass(column)}`}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
