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

// Left stack: questions 1, 3, 5. Right stack: 2, 4, 6. Each stack grows and shrinks on its own,
// so closing a question moves the ones below it up instead of leaving a gap.
const stacks = [
  questions.filter((_, index) => index % 2 === 0),
  questions.filter((_, index) => index % 2 === 1),
];

// On a phone there is one column. The stacks use `contents` there so all six questions are laid out
// together, and `order` puts them back in the original order (1 to 6).
const phoneOrder = ['order-1', 'order-2', 'order-3', 'order-4', 'order-5', 'order-6'];

// Each question is a <details>, so it opens and closes with the mouse or keyboard and needs no script.
// All start open, like the design.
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
        <div className="flex flex-col md:flex-row md:gap-x-14">
          {stacks.map((stack, stackIndex) => (
            <div key={stackIndex} className="contents md:block md:flex-1">
              {stack.map((item) => (
                <details
                  key={item.question}
                  open
                  className={`group border-t border-line py-[22px] ${phoneOrder[questions.indexOf(item)]} md:order-none`}
                >
                  <summary className="group/question flex cursor-pointer list-none justify-between gap-4 [&::-webkit-details-marker]:hidden">
                    <span className="text-lg font-medium text-ink transition-colors group-hover/question:text-green-ink">
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-xl text-muted transition-colors group-hover/question:text-green-ink"
                    >
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">–</span>
                    </span>
                  </summary>
                  <p className="mt-2.5 max-w-[520px] text-[15px] leading-[1.6]">{item.answer}</p>
                </details>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
