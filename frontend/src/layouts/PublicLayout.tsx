import { Outlet } from 'react-router-dom';
import { Footer } from '../components/ui/Footer';
import { PublicHeader } from '../components/ui/PublicHeader';
import { Ticker } from '../components/ui/Ticker';
import { ScrollToHash } from './ScrollToHash';
import {
  footerColumns,
  footerDisclaimer,
  footerTagline,
  publicLinks,
  tickerItems,
} from './navigation';

// Ticker, header, page, footer. For the landing page and other pages anyone can open.
export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollToHash />
      <Ticker items={tickerItems} note="Sample numbers" />
      <PublicHeader links={publicLinks} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer tagline={footerTagline} columns={footerColumns} disclaimer={footerDisclaimer} />
    </div>
  );
}
