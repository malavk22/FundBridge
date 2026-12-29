import { Link } from 'react-router-dom';
import { buttonClass } from '../../components/ui/Button';
import { CurveUnderline } from '../../components/ui/CurveUnderline';
import { DashboardPreview } from './DashboardPreview';

export function HeroSection() {
  return (
    <section className="border-b border-line-soft bg-white bg-dots">
      <div className="mx-auto max-w-site px-8 pb-[72px] pt-[84px] text-center">
        <span className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-ink">
          <span className="text-green">●</span> 1,248 profiles verified this week
        </span>
        <h1 className="mx-auto mt-6 max-w-[1080px] text-[44px] font-medium leading-[1.05] tracking-[-0.04em] text-ink md:text-hero">
          Funding conversations, checked from <CurveUnderline>both sides.</CurveUnderline>
        </h1>
        <p className="mx-auto mt-[34px] max-w-[640px] text-xl leading-[1.6]">
          Verified founders meet verified investors. Every match shows its working. Chat, meetings
          and documents in one secure place.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/register?role=founder" className={buttonClass('primary')}>
            I’m raising funds
          </Link>
          <Link to="/register?role=investor" className={buttonClass('secondary')}>
            I’m an investor
          </Link>
        </div>
        <DashboardPreview />
      </div>
    </section>
  );
}
