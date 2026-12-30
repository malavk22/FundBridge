import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';

// Form on the left, a grey dotted panel on the right (hidden below 1280px). Pages without a panel get the form only.
// The page picks the panel content, for example "What you get" on sign up.
export function AuthLayout({ panel }: { panel?: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4 sm:px-10">
        <Logo size="lg" />
        <span className="hidden font-mono text-label uppercase tracking-[0.06em] text-muted sm:inline">
          Need help? support@fundbridge.app
        </span>
      </header>
      <div className="flex min-h-[calc(100vh-69px)]">
        <main
          className={`flex w-full justify-center px-6 py-12 sm:px-10 sm:py-16 ${panel ? 'xl:w-[640px] xl:shrink-0' : ''}`}
        >
          <div className="w-full max-w-[460px]">
            <Outlet />
          </div>
        </main>
        {panel && (
          <aside className="hidden min-w-0 flex-1 items-center justify-center border-l border-line bg-canvas bg-dots p-12 xl:flex">
            {panel}
          </aside>
        )}
      </div>
    </div>
  );
}
