import type { NavItem } from '../components/ui/AppHeader';

// Links and sample text used by the layouts. Real numbers for the ticker and strip come from the API later.

export const founderNav: NavItem[] = [
  { to: '/app', label: 'Dashboard' },
  { to: '/app/investors', label: 'Find investors' },
  { to: '/app/requests', label: 'Requests' },
  { to: '/app/messages', label: 'Messages' },
  { to: '/app/pipeline', label: 'Pipeline' },
  { to: '/app/meetings', label: 'Meetings' },
];

export const investorNav: NavItem[] = [
  { to: '/app', label: 'Dashboard' },
  { to: '/app/startups', label: 'Discover' },
  { to: '/app/shortlists', label: 'Shortlists' },
  { to: '/app/requests', label: 'Requests' },
  { to: '/app/messages', label: 'Messages' },
  { to: '/app/pipeline', label: 'Pipeline' },
  { to: '/app/meetings', label: 'Meetings' },
];

// Verifiers and admins: the /admin pages are not built yet
export const staffNav: NavItem[] = [{ to: '/app', label: 'Dashboard' }];

export const publicLinks = [
  { href: '/#investors', label: 'For investors' },
  { href: '/#founders', label: 'For founders' },
  { href: '/#how', label: 'How it works' },
  { href: '/#trust', label: 'Trust' },
];

export const tickerItems = [
  { label: 'Verified this week', value: '1,248', change: '6%' },
  { label: 'Matches today', value: '3,412', change: '12%' },
  { label: 'Meetings booked', value: '186', change: '4%' },
  { label: 'Docs viewed', value: '9,903' },
];

export const footerColumns = [
  {
    title: 'Product',
    links: [
      { to: '/#founders', label: 'For founders' },
      { to: '/#investors', label: 'For investors' },
      { to: '/#trust', label: 'Verification' },
    ],
  },
  {
    title: 'Company',
    links: [{ to: '/about', label: 'About' }],
  },
  {
    title: 'Legal',
    links: [
      { to: '/privacy', label: 'Privacy policy' },
      { to: '/terms', label: 'Terms of use' },
    ],
  },
];

export const footerTagline = 'Verified founders meet verified investors.';

export const footerDisclaimer =
  'Discovery and collaboration only. FundBridge never handles money, sells shares or gives investment advice.';
