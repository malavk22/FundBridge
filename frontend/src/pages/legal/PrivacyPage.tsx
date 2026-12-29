import { LegalPage } from './LegalPage';

const sections = [
  {
    heading: 'What we collect',
    paragraphs: [
      'Your name and email, your password (stored only as a one-way hash), the details you put on your profile and organisation, and the documents you upload.',
      'We also log actions on the site, such as sign-ins and document views, with the time, the IP address and the browser name. This log is how we show who viewed a document and how we investigate abuse.',
    ],
  },
  {
    heading: 'What we use it for',
    paragraphs: [
      'To run your account, work out matches, send you the emails you need (for example your sign-up code), and keep the platform safe.',
      'We do not sell your data and we do not show adverts.',
    ],
  },
  {
    heading: 'Who can see it',
    paragraphs: [
      'Your public profile fields can be seen by other verified users. Financial details stay hidden until you accept a connection request. Documents are visible only to the people you share them with.',
    ],
  },
  {
    heading: 'Cookies',
    paragraphs: [
      'We use one cookie that keeps you signed in. It is not readable by scripts on the page. We do not use tracking or advertising cookies.',
    ],
  },
  {
    heading: 'Your choices',
    paragraphs: [
      'You can edit your profile at any time. To get a copy of your data or have your account deleted, write to us. Some records, such as the audit log, may be kept so the history stays trustworthy.',
    ],
  },
  {
    heading: 'Contact',
    paragraphs: ['Questions about your data: support@fundbridge.app'],
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy notice" updated="30 December 2026" sections={sections} />;
}
