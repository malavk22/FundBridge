type ToggleProps = { checked: boolean; onChange: (checked: boolean) => void; label: string };

// A switch. "label" is read by screen readers; show visible text next to it yourself.
export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${checked ? 'bg-ink' : 'bg-field'}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${checked ? 'right-0.5' : 'left-0.5'}`}
      />
    </button>
  );
}
