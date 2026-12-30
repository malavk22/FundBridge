import { LegalPage } from './LegalPage';

const sections = [
  {
    heading: 'What FundBridge is',
    paragraphs: [
      'FundBridge is a platform where fundraisers (startups, small businesses, NGOs and individuals) and investors (angels, angel networks, funds, family offices and CSR funds) find each other, check each other and talk to each other in one place.',
      'Founders outside the big cities often cannot reach investors who fit their sector, stage and ticket size. Investors get many pitches that do not fit their thesis. FundBridge puts structured, comparable profiles on both sides and lets each side see why a match makes sense.',
    ],
  },
  {
    heading: 'How it helps',
    paragraphs: [
      'Verification badges show which claims have been checked. The match score is made of simple, visible rules, so you can see exactly what it is based on. Investors can rate founders, and founders can rate investors.',
      'Once two sides connect, they can chat, book meetings, share documents through a data room that shows who opened what, and follow the deal on a pipeline board. A deal is marked closed only when both sides confirm it.',
    ],
  },
  {
    heading: 'What FundBridge does not do',
    paragraphs: [
      'FundBridge is a discovery and collaboration platform only. It does not handle money, issue securities or give investment advice. Any investment happens privately between the parties.',
    ],
  },
];

export default function AboutPage() {
  return <LegalPage title="About FundBridge" label="About" sections={sections} />;
}
