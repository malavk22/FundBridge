import type { ReactNode } from 'react';
import { Logo } from '../../components/ui/Logo';
import { Stepper } from './Stepper';

type ShellProps = { current: number; userName: string; aside: ReactNode; children: ReactNode };

// The page around the steps: a plain header, the progress bars, the step card and the strength card.
export function OnboardingShell({ current, userName, aside, children }: ShellProps) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Logo to="/app" />
          <span className="truncate font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
            Setting up · {userName}
          </span>
        </div>
      </header>
      <div className="mx-auto max-w-[1100px] px-5 pb-14 pt-8 sm:px-8">
        <Stepper current={current} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          {children}
          {aside}
        </div>
      </div>
    </div>
  );
}
