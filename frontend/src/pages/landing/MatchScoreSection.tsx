import { useRef } from 'react';
import { CurveUnderline } from '../../components/ui/CurveUnderline';
import { MatchArrows } from './MatchArrows';
import { MatchReportCard } from './MatchReportCard';
import { SectionHeading } from './SectionHeading';

// "pos" places each note beside the card on wide screens (the box is 1216 x 470). On smaller screens they stack below it.
const notes = [
  {
    label: 'Verified',
    // the arrow starts at this note's title and is measured, see MatchArrows
    arrowFrom: 'verified-from',
    title: 'Checked before you talk',
    text: 'Company and DPIIT checks become badges.',
    pos: 'min-[1280px]:left-0 min-[1280px]:top-14 min-[1280px]:text-right',
  },
  {
    label: 'Score',
    arrowFrom: 'score-from',
    title: 'One clear number',
    text: 'Built from your thesis, not from ads.',
    pos: 'min-[1280px]:left-[996px] min-[1280px]:top-6',
  },
  {
    label: 'Explained',
    title: 'Every point is shown',
    text: 'Each factor has its own weight and bar.',
    pos: 'min-[1280px]:left-[996px] min-[1280px]:top-[296px]',
  },
  {
    label: 'Consent',
    title: 'Financials stay locked',
    text: 'They open only after the founder accepts.',
    pos: 'min-[1280px]:left-0 min-[1280px]:top-[356px] min-[1280px]:text-right',
  },
];

export function MatchScoreSection() {
  const boxRef = useRef<HTMLDivElement>(null);

  return (
    <section className="border-t border-line-soft bg-canvas">
      <div className="mx-auto max-w-site px-8 py-24">
        <SectionHeading
          label="Match score"
          title={
            <>
              A score that <CurveUnderline>shows its working</CurveUnderline>
            </>
          }
          intro="No black box. Investors and founders see the same breakdown, so both sides know why a match was suggested."
        />
        <div
          ref={boxRef}
          className="relative mx-auto min-[1280px]:h-[470px] min-[1280px]:w-[1216px]"
        >
          <div className="mx-auto max-w-[616px] min-[1280px]:absolute min-[1280px]:left-[300px] min-[1280px]:top-0 min-[1280px]:w-[616px]">
            <MatchReportCard />
          </div>
          <MatchArrows boxRef={boxRef} />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 min-[1280px]:mt-0 min-[1280px]:block">
            {notes.map((note) => (
              <div
                key={note.label}
                className={`min-[1280px]:absolute min-[1280px]:w-[220px] ${note.pos}`}
              >
                <p className="font-mono text-label uppercase text-green-ink">{note.label}</p>
                <p data-arrow={note.arrowFrom} className="mt-1 text-base font-medium text-ink">
                  {note.title}
                </p>
                <p className="mt-1 text-[13px] leading-normal">{note.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
