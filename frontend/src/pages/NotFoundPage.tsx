import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { buttonClass } from '../components/ui/Button';

// Shown for any address that no route matches.
export default function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-[760px] px-8 py-16">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">Error 404</p>
      <h1 className="mt-2.5 text-[44px] font-medium leading-[1.1] tracking-[-0.045em] text-ink">
        Page not found
      </h1>
      <p className="mt-4 text-[15px] leading-[1.7]">
        This page does not exist, or the link is old. Check the address, or go back to the home
        page.
      </p>
      <Link to={user ? '/app' : '/'} className={`${buttonClass('primary')} mt-6`}>
        Go to the home page
      </Link>
    </div>
  );
}
