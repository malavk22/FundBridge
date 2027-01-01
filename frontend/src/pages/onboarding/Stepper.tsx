import { ScoreBar } from '../../components/ui/ScoreBar';
import { steps } from './steps';

// Three bars with a label under each: done steps are green, the current one is half filled.
export function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-7 grid grid-cols-3 gap-4 sm:gap-6">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step.id} aria-current={active ? 'step' : undefined}>
            <div className="mb-2.5">
              <ScoreBar
                value={done ? 100 : active ? 50 : 0}
                tone={done ? 'green' : 'ink'}
                size="slim"
              />
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
              <span
                className={`font-mono text-label uppercase tracking-[0.06em] ${
                  done ? 'text-green-ink' : active ? 'text-ink' : 'text-muted'
                }`}
              >
                {done ? `✓ Step ${index + 1}` : `Step ${index + 1}`}
              </span>
              <span
                className={`text-sm ${active ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-muted'}`}
              >
                {step.label}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
