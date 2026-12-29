import { CurveUnderline } from '../../components/ui/CurveUnderline';

const steps = [
  {
    number: '01',
    title: 'Get verified',
    text: 'Company, DPIIT, SEBI and revenue checks become badges on your profile.',
  },
  {
    number: '02',
    title: 'Discover and match',
    text: '15+ filters and a match score that shows its working.',
  },
  {
    number: '03',
    title: 'Connect and meet',
    text: 'Requests, live chat and meeting slots with calendar invites.',
  },
  {
    number: '04',
    title: 'Share and close',
    text: 'A watermarked data room and a close both sides confirm.',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how" className="scroll-mt-6 border-t border-line-soft bg-canvas">
      <div className="mx-auto max-w-site px-8 py-24">
        <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <h2 className="text-[36px] font-normal leading-[1.08] tracking-[-0.04em] text-ink md:text-[52px]">
            From first search to <CurveUnderline>closed deal</CurveUnderline>
          </h2>
          <p className="font-mono text-label uppercase text-muted">How it works</p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li key={step.number} className="rounded-xl border border-line bg-white p-6">
              <p className="text-[56px] font-light leading-none tracking-[-0.04em] text-ink">
                {step.number}
              </p>
              <p className="mb-1.5 mt-[22px] text-lg font-medium text-ink">{step.title}</p>
              <p className="text-[15px] leading-[1.55]">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
