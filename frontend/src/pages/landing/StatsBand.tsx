const stats = [
  {
    value: '4 checks',
    title: 'Verification levels',
    text: 'Identity, company, DPIIT or SEBI, and audited revenue.',
  },
  {
    value: '0–100',
    title: 'Explained match score',
    text: 'Sector, stage, ticket and thesis fit, line by line.',
  },
  {
    value: '2 sides',
    title: 'Two-way ratings',
    text: 'Founders rate investors on replies and decisions.',
  },
  {
    value: '100%',
    title: 'Logged document views',
    text: 'Watermarked files and a tamper-proof audit log.',
  },
];

export function StatsBand() {
  return (
    <section className="bg-ink text-dark-text">
      <div className="mx-auto grid max-w-site grid-cols-2 gap-6 px-8 py-16 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.title} className="border-t border-dark-rule pt-[18px]">
            <p className="font-mono text-[28px] font-medium sm:text-[40px] tracking-[-0.03em] text-white">
              {stat.value}
            </p>
            <p className="mt-2.5 text-base font-medium text-white">{stat.title}</p>
            <p className="mt-1 text-sm leading-[1.55]">{stat.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
