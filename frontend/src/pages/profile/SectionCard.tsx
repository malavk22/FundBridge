import type { ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { FormError } from '../../components/ui/FormError';
import { sections, type SectionId } from './sections';

// The title block of a tab. The startup tabs come from sections.ts, the investor tabs bring their own.
export type SectionInfo = { index: number; total: number; label: string; intro: string };

type SectionCardProps = {
  id?: SectionId;
  info?: SectionInfo;
  // The who-can-see-this switch, for the sections that have one
  visibility?: ReactNode;
  children: ReactNode;
  error?: string;
  // A tab that saves each item on its own leaves these out, and has no save bar
  onSave?: () => void;
  saved?: boolean;
  saving?: boolean;
  canSave?: boolean;
};

// The white card of every tab: section number and title on top, the form, and the save bar.
// Each tab brings its own form, and calls onSave from the button here.
export function SectionCard({
  id,
  info,
  visibility,
  children,
  error,
  onSave,
  saved = false,
  saving = false,
  canSave = true,
}: SectionCardProps) {
  const index = sections.findIndex((section) => section.id === id);
  const shown = info ?? { index: index + 1, total: sections.length, ...sections[index] };
  return (
    <section className="min-w-0 rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line-soft p-5 sm:p-6">
        <div className="max-w-[460px]">
          <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">
            Section {shown.index} of {shown.total}
          </p>
          <h1 className="mt-1.5 text-[28px] font-medium tracking-[-0.03em] text-ink">
            {shown.label}
          </h1>
          <p className="mt-1 text-sm">{shown.intro}</p>
        </div>
        {visibility}
      </div>
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <FormError message={error} />
        {children}
      </div>
      {onSave && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-line-soft bg-canvas px-5 py-4 sm:px-6">
          <p
            role="status"
            className="font-mono text-label uppercase tracking-[0.06em] text-green-ink"
          >
            {saved ? '✓ Saved' : ''}
          </p>
          <Button onClick={onSave} disabled={saving || !canSave}>
            {saving ? 'Saving...' : `Save ${shown.label.toLowerCase()}`}
          </Button>
        </div>
      )}
    </section>
  );
}
