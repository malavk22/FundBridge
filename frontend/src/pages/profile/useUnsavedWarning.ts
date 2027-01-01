import { useCallback, useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';

// For an edit page. A tab reports unsaved changes with onDirty. While there are some, moving to another
// address (links and the back button) is blocked until the person decides, and closing or reloading the
// browser tab shows the browser's own warning.
export function useUnsavedWarning() {
  const [dirty, setDirty] = useState(false);
  const onDirty = useCallback((value: boolean) => setDirty(value), []);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return { onDirty, blocker };
}
