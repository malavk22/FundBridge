import { AppHeader } from '../../components/ui/AppHeader';
import { CurveArrow } from '../../components/ui/CurveArrow';
import { CurveUnderline } from '../../components/ui/CurveUnderline';
import { Footer } from '../../components/ui/Footer';
import { LiveStrip } from '../../components/ui/LiveStrip';
import { PublicHeader } from '../../components/ui/PublicHeader';
import { Ticker } from '../../components/ui/Ticker';
import { Section } from './Section';

const appNav = [
  { to: '/dev/components', label: 'Dashboard' },
  { to: '/dev/find', label: 'Find investors' },
  { to: '/dev/requests', label: 'Requests' },
  { to: '/dev/messages', label: 'Messages' },
  { to: '/dev/pipeline', label: 'Pipeline' },
  { to: '/dev/meetings', label: 'Meetings' },
];

const strip = [
  { label: 'Profile views this week', value: '64' },
  { label: 'Docs opened', value: '23' },
  { label: 'Soft committed', value: '₹15L / ₹40L' },
  { label: 'Next call', value: '22 Dec 16:00 · R. Shah' },
];

const ticker = [
  { label: 'Verified this week', value: '1,248', change: '6%' },
  { label: 'Matches today', value: '3,412', change: '12%' },
  { label: 'Meetings booked', value: '186', change: '4%' },
  { label: 'Docs viewed', value: '9,903' },
];

const publicLinks = [
  { href: '#investors', label: 'For investors' },
  { href: '#founders', label: 'For founders' },
  { href: '#how', label: 'How it works' },
  { href: '#trust', label: 'Trust' },
];

const footerColumns = [
  {
    title: 'Product',
    links: [
      { to: '/dev/components', label: 'For founders' },
      { to: '/dev/components', label: 'For investors' },
      { to: '/dev/components', label: 'Verification' },
    ],
  },
  {
    title: 'Company',
    links: [
      { to: '/dev/components', label: 'About' },
      { to: '/dev/components', label: 'Contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { to: '/dev/components', label: 'Privacy policy' },
      { to: '/dev/components', label: 'Terms of use' },
    ],
  },
];

export function ShellSections() {
  return (
    <>
      <Section title="App header and live strip" wide>
        <div className="overflow-hidden rounded-lg border border-line">
          <AppHeader nav={appNav} initials="KG" userLabel="Krishi Grid Labs · Founder" hasUnread />
          <LiveStrip items={strip} />
        </div>
      </Section>
      <Section title="Ticker, public header and footer" wide>
        <div className="overflow-hidden rounded-lg border border-line">
          <Ticker items={ticker} note="Sample numbers" />
          <PublicHeader links={publicLinks} />
          <Footer
            tagline="Verified founders meet verified investors."
            columns={footerColumns}
            disclaimer="Discovery and collaboration only. FundBridge never handles money, sells shares or gives investment advice."
          />
        </div>
      </Section>
      <Section title="Curves">
        <p className="pb-4 text-[32px] font-medium tracking-[-0.045em] text-ink">
          Checked from <CurveUnderline>both sides.</CurveUnderline>
        </p>
        <CurveArrow />
      </Section>
    </>
  );
}
