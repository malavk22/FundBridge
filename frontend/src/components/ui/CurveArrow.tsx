// A short S-shaped green arrow from a note down to the thing it explains. Landing page only.
// Kept in one component because the design may change these later.
export function CurveArrow({ className = '' }: { className?: string }) {
  return (
    <svg width="60" height="90" viewBox="0 0 60 90" aria-hidden="true" className={className}>
      <defs>
        <marker
          id="fb-arrowhead"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="9"
          markerHeight="9"
          orient="auto-start-reverse"
        >
          <path
            d="M1 1 L8 5 L1 9"
            fill="none"
            className="stroke-green"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </marker>
      </defs>
      <path
        d="M30 2 C 54 28, 0 50, 23 80"
        fill="none"
        className="stroke-green"
        strokeWidth="1.8"
        strokeLinecap="round"
        markerEnd="url(#fb-arrowhead)"
      />
    </svg>
  );
}
