const audiences = [
  'Angel investors',
  'Angel networks',
  'SEBI AIF funds',
  'Family offices',
  'DPIIT startups',
  'Incubators',
];

export function BuiltForStrip() {
  return (
    <section className="border-b border-line-soft">
      <div className="mx-auto flex max-w-site flex-wrap items-center justify-center gap-x-9 gap-y-2 px-8 py-7">
        <p className="font-mono text-label uppercase text-muted">Built for</p>
        {audiences.map((name) => (
          <span key={name} className="text-[17px] font-medium text-muted">
            {name}
          </span>
        ))}
      </div>
    </section>
  );
}
