// The green arrows and bracket around the match report card. Paths are drawn for a 1216 x 470 box,
// so this only shows on wide screens, where the notes are placed to match.
export function MatchArrows() {
  return (
    <svg
      width="1216"
      height="470"
      viewBox="0 0 1216 470"
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 hidden overflow-visible min-[1280px]:block"
    >
      <defs>
        <marker
          id="fb-arrowhead-match"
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
      <g fill="none" className="stroke-green" strokeLinecap="round">
        <path
          d="M232 92 C 272 94, 290 128, 314 137"
          strokeWidth="1.8"
          markerEnd="url(#fb-arrowhead-match)"
        />
        <path
          d="M986 58 C 940 52, 905 70, 890 96"
          strokeWidth="1.8"
          markerEnd="url(#fb-arrowhead-match)"
        />
        <path
          d="M986 312 C 960 300, 945 280, 930 262"
          strokeWidth="1.8"
          markerEnd="url(#fb-arrowhead-match)"
        />
        <path
          d="M928 200 C 940 200, 942 206, 942 216 L 942 330 C 942 340, 940 346, 928 346"
          strokeWidth="1.6"
        />
        <path
          d="M232 392 C 280 404, 300 410, 330 404"
          strokeWidth="1.8"
          markerEnd="url(#fb-arrowhead-match)"
        />
      </g>
    </svg>
  );
}
