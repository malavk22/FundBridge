import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonClass } from '../../components/ui/Button';
import { RoundSample, ThesisSample } from './AudienceSamples';
import { SectionHeading } from './SectionHeading';

type AudienceCardProps = {
  id: string;
  label: string;
  title: string;
  points: { title: string; text: string }[];
  sample: ReactNode;
  cta: { to: string; label: string };
};

function AudienceCard({ id, label, title, points, sample, cta }: AudienceCardProps) {
  return (
    <div id={id} className="flex-1 scroll-mt-6 rounded-2xl border border-line bg-white p-8">
      <p className="font-mono text-label uppercase text-green-ink">{label}</p>
      <h3 className="mb-[18px] mt-2.5 text-[32px] font-medium tracking-[-0.03em] text-ink">
        {title}
      </h3>
      {points.map((point) => (
        <div key={point.title} className="flex gap-3 border-t border-line-soft py-3">
          <span aria-hidden="true" className="font-semibold text-green-ink">
            ✓
          </span>
          <div>
            <p className="text-base font-medium text-ink">{point.title}</p>
            <p className="mt-0.5 text-sm leading-normal">{point.text}</p>
          </div>
        </div>
      ))}
      <div className="mt-[22px]">{sample}</div>
      <div className="mt-[22px]">
        <Link to={cta.to} className={buttonClass('primary')}>
          {cta.label}
        </Link>
      </div>
    </div>
  );
}

export function AudienceSection() {
  return (
    <section className="border-t border-line-soft bg-white">
      <div className="mx-auto max-w-site px-8 py-24">
        <SectionHeading
          label="Two sides, one platform"
          title={
            <>
              Built for founders <i className="not-italic text-muted">and</i> investors
            </>
          }
        />
        <div className="flex flex-col gap-5 lg:flex-row">
          <AudienceCard
            id="founders"
            label="For founders"
            title="Raise with less noise"
            points={[
              {
                title: 'Find investors who actually fit',
                text: 'Sector, stage, ticket size and location, matched to your round.',
              },
              {
                title: 'Know who is serious',
                text: 'Investors show reply rates and decision times.',
              },
              {
                title: 'Share documents safely',
                text: 'Watermarked data room, expiry dates, view logs.',
              },
              { title: 'Run your round in one board', text: 'From first message to term sheet.' },
            ]}
            sample={<RoundSample />}
            cta={{ to: '/register?role=founder', label: 'Create a free account' }}
          />
          <AudienceCard
            id="investors"
            label="For investors"
            title="Spend time on the right deals"
            points={[
              {
                title: 'Only verified startups',
                text: 'Company, DPIIT and revenue checks shown as badges.',
              },
              {
                title: 'A score that explains itself',
                text: 'See why each startup fits your thesis.',
              },
              {
                title: 'Compare side by side',
                text: 'Traction, team and round terms in one table.',
              },
              {
                title: 'Track your pipeline',
                text: 'Notes, meetings and due diligence checklist.',
              },
            ]}
            sample={<ThesisSample />}
            cta={{ to: '/register?role=investor', label: 'Start discovering' }}
          />
        </div>
      </div>
    </section>
  );
}
