import { useLayoutEffect } from 'react';

// A tab tells the page whether it holds changes that are not saved yet. When the tab goes away
// it says "no changes", so the page never warns about something that is already gone.
export function useReportDirty(onDirty: (dirty: boolean) => void, dirty: boolean) {
  // a layout effect, so the page knows before the screen is painted (no gap in which a click could be blocked)
  useLayoutEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);
}
