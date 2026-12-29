import { LegalPage } from './LegalPage';

const sections = [
  {
    heading: 'What FundBridge is',
    paragraphs: [
      'FundBridge is a website where fundraisers and investors find each other, check each other’s verification, chat, book meetings and share documents.',
      'It is for discovery and collaboration only.',
    ],
  },
  {
    heading: 'What FundBridge is not',
    paragraphs: [
      'FundBridge never holds, collects or moves money. It does not sell shares or any other security. It does not give investment, legal or tax advice.',
      'Match scores and trust scores are a guide built from the information on the profiles. They are not a recommendation to invest or to accept an investment.',
      'Any investment happens outside FundBridge, between the founder and the investor, with their own advisers.',
    ],
  },
  {
    heading: 'Your account',
    paragraphs: [
      'Give true information and keep your password private. You are responsible for what happens under your account.',
      'A "Verified" badge means a FundBridge reviewer checked the document for that level at that time. It is not a guarantee about the person or the company.',
    ],
  },
  {
    heading: 'Documents and data rooms',
    paragraphs: [
      'You choose who can see your documents. Files in a data room are watermarked with the viewer’s email, and every view is logged.',
      'Do not copy or share documents you have been shown in confidence.',
    ],
  },
  {
    heading: 'How to behave',
    paragraphs: [
      'No fake profiles, no spam, no pressure on others to send money outside the agreed process, and no attempts to break into the site or other people’s accounts.',
      'We can suspend or close an account that breaks these rules.',
    ],
  },
  {
    heading: 'Changes and contact',
    paragraphs: [
      'We may update these terms. When we do, we will show the new date at the top and ask you to accept the new version.',
      'Questions: support@fundbridge.app',
    ],
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms of use" updated="30 December 2026" sections={sections} />;
}
