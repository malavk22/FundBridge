import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// React Router changes the address but does not scroll to /#founders by itself.
export function ScrollToHash() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return null;
}
