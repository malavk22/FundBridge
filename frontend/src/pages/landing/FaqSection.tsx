const questions = [
  {
    question: 'Does FundBridge handle money or sell shares?',
    answer:
      'No. FundBridge is for discovery and collaboration only. Any investment happens outside the platform, between you and the investor, with your own lawyers.',
  },
  {
    question: 'Is it free?',
    answer:
      'Yes for this version. Founders and investors can sign up, verify and connect at no cost.',
  },
  {
    question: 'Who can see my financials?',
    answer:
      'Only investors whose connection request you accepted, and only the folders you share with them.',
  },
  {
    question: 'How is the match score worked out?',
    answer:
      'From sector, stage, ticket size, location and thesis fit. Each part has a weight you can see on every match.',
  },
  {
    question: 'What does verified mean?',
    answer:
      'A FundBridge reviewer checked a document for that level. Each badge shows which level was checked.',
  },
  {
    question: 'Can investors ghost founders?',
    answer:
      'They can, but it shows. Reply rates and decision times are visible on every investor profile.',
  },
];

// Each question is a <details>, so it opens and closes with the keyboard and without any script. All start open, like the design.
export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-6 border-t border-line-soft bg-white">
      <div className="mx-auto max-w-site px-8 py-24">
        <div className="mb-6 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <h2 className="text-[36px] font-normal leading-[1.08] tracking-[-0.04em] text-ink md:text-[52px]">
            Questions, answered
          </h2>
          <p className="font-mono text-label uppercase text-muted">FAQ</p>
        </div>
        <div className="grid gap-x-14 md:grid-cols-2">
          {questions.map((item) => (
            <details key={item.question} open className="group border-t border-line py-[22px]">
              <summary className="flex cursor-pointer list-none justify-between gap-4 [&::-webkit-details-marker]:hidden">
                <span className="text-lg font-medium text-ink">{item.question}</span>
                <span aria-hidden="true" className="text-xl text-muted">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">–</span>
                </span>
              </summary>
              <p className="mt-2.5 max-w-[520px] text-[15px] leading-[1.6]">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
