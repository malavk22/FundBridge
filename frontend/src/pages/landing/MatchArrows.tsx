import { useLayoutEffect, useState, type RefObject } from 'react';

type Point = { x: number; y: number };
type Curve = { start: Point; end: Point };
type Measured = { verified: Curve; score: Curve };

function find(box: HTMLElement, name: string) {
  return box.querySelector<HTMLElement>(`[data-arrow="${name}"]`);
}

// The VERIFIED and SCORE arrows are not fixed pixels. They start at the note's title and end next to
// the element they explain, found by its data-arrow name, so they stay right if the card's text wraps differently.
function measure(box: HTMLElement): Measured | null {
  const verifiedFrom = find(box, 'verified-from');
  const scoreFrom = find(box, 'score-from');
  const badgesTo = find(box, 'badges-to');
  const scoreTo = find(box, 'score-to');
  const scoreText = scoreTo?.querySelector('p');
  const firstBadge = badgesTo?.firstElementChild;
  if (!verifiedFrom || !scoreFrom || !badgesTo || !scoreText || !firstBadge) return null;

  const origin = box.getBoundingClientRect();
  const point = (x: number, y: number): Point => ({ x: x - origin.left, y: y - origin.top });

  const verifiedRect = verifiedFrom.getBoundingClientRect();
  const scoreNoteRect = scoreFrom.getBoundingClientRect();
  const badgeRect = firstBadge.getBoundingClientRect();
  // The number only, without the empty space in the block around it
  const range = document.createRange();
  range.selectNodeContents(scoreText);
  const numberRect = range.getBoundingClientRect();

  return {
    verified: {
      start: point(verifiedRect.right + 12, verifiedRect.top + verifiedRect.height / 2),
      end: point(badgeRect.left - 10, badgeRect.top + badgeRect.height / 2),
    },
    score: {
      start: point(scoreNoteRect.left - 10, scoreNoteRect.top + scoreNoteRect.height / 2),
      // The arrow comes from the note on the right, so it stops just right of the number
      end: point(numberRect.right + 12, numberRect.top + numberRect.height / 2),
    },
  };
}

function curvePath({ start, end }: Curve) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return `M${start.x} ${start.y} C ${start.x + dx * 0.5} ${start.y}, ${end.x - dx * 0.25} ${end.y - dy * 0.4}, ${end.x} ${end.y}`;
}

// The green arrows and bracket around the match report card. The EXPLAINED and CONSENT paths are drawn for a
// 1216 x 470 box. The whole thing only shows on wide screens, where the notes are placed to match.
export function MatchArrows({ boxRef }: { boxRef: RefObject<HTMLElement | null> }) {
  const [measured, setMeasured] = useState<Measured | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const update = () => setMeasured(measure(box));
    update();

    const observer = new ResizeObserver(update);
    observer.observe(box);
    box.querySelectorAll('[data-arrow]').forEach((element) => observer.observe(element));
    // Text moves a little when the web fonts finish loading
    void document.fonts.ready.then(update);
    return () => observer.disconnect();
  }, [boxRef]);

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
        {measured && (
          <>
            <path
              d={curvePath(measured.verified)}
              strokeWidth="1.8"
              markerEnd="url(#fb-arrowhead-match)"
            />
            <path
              d={curvePath(measured.score)}
              strokeWidth="1.8"
              markerEnd="url(#fb-arrowhead-match)"
            />
          </>
        )}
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
