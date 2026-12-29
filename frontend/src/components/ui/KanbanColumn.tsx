import type { ReactNode } from 'react';

type KanbanColumnProps = {
  title: string;
  count: number;
  // Shown in a dashed box when the column has no cards
  emptyText?: string;
  children?: ReactNode;
};

export function KanbanColumn({ title, count, emptyText, children }: KanbanColumnProps) {
  return (
    <div className="rounded-lg bg-kanban p-2.5">
      <div className="flex justify-between px-1.5 pb-2.5 pt-1 font-mono text-[11px] uppercase text-body">
        <span>{title}</span>
        <span>{count}</span>
      </div>
      {count === 0 && emptyText ? (
        <div className="rounded-[10px] border border-dashed border-line-dashed px-2.5 py-[18px] text-center text-xs text-muted">
          {emptyText}
        </div>
      ) : (
        <div className="flex flex-col gap-2">{children}</div>
      )}
    </div>
  );
}

// subtitle and status are optional: the small picture on the landing page shows names only
type KanbanCardProps = { title: string; subtitle?: string; status?: string };

export function KanbanCard({ title, subtitle, status }: KanbanCardProps) {
  return (
    <div className="rounded-[10px] border border-line bg-white p-3">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {subtitle && <p className="mt-[3px] text-xs">{subtitle}</p>}
      {status && <p className="mt-2.5 border-t border-line-soft pt-2 text-xs text-ink">{status}</p>}
    </div>
  );
}
