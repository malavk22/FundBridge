type LegalPageProps = {
  title: string;
  updated?: string;
  // Small line above the title, instead of the "Last updated" date
  label?: string;
  sections: { heading: string; paragraphs: string[] }[];
};

// Plain text page for the terms, the privacy notice and the About page.
export function LegalPage({ title, updated, label, sections }: LegalPageProps) {
  const topLine = label ?? (updated && `Last updated ${updated}`);
  return (
    <div className="mx-auto max-w-[760px] px-8 py-16">
      {topLine && (
        <p className="font-mono text-label uppercase tracking-[0.08em] text-muted">{topLine}</p>
      )}
      <h1 className="mt-2.5 text-[44px] font-medium leading-[1.1] tracking-[-0.045em] text-ink">
        {title}
      </h1>
      {sections.map((section) => (
        <section key={section.heading} className="mt-9">
          <h2 className="text-xl font-medium text-ink">{section.heading}</h2>
          {section.paragraphs.map((text) => (
            <p key={text} className="mt-2.5 text-[15px] leading-[1.7]">
              {text}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
