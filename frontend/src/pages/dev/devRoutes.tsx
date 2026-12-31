import { Route } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { AuthLayout } from '../../layouts/AuthLayout';
import { PublicLayout } from '../../layouts/PublicLayout';
import { founderNav } from '../../layouts/navigation';
import ComponentsPage from './ComponentsPage';
import StatusPage from './StatusPage';

function Placeholder({ title }: { title: string }) {
  return (
    <div className="px-8 py-16">
      <p className="font-mono text-label uppercase text-muted">Preview page</p>
      <h1 className="mt-2 text-title text-ink">{title}</h1>
    </div>
  );
}

const strip = [
  { label: 'New matches today', value: '14' },
  { label: 'Replies waiting', value: '3' },
];

// Development only: these routes let us look at each layout before the real pages exist.
export const devRoutes = (
  <>
    <Route path="/status" element={<StatusPage />} />
    <Route path="/dev/components" element={<ComponentsPage />} />
    <Route element={<PublicLayout />}>
      <Route path="/dev/layout-public" element={<Placeholder title="Public layout" />} />
    </Route>
    <Route
      element={
        <AppLayout
          nav={founderNav}
          initials="KG"
          userLabel="Krishi Grid Labs · Founder"
          stripItems={strip}
          hasUnread
        />
      }
    >
      <Route path="/dev/layout-app" element={<Placeholder title="App layout" />} />
    </Route>
    <Route
      element={
        <AuthLayout
          panel={<p className="font-mono text-label uppercase text-muted">Panel content</p>}
        />
      }
    >
      <Route path="/dev/layout-auth" element={<Placeholder title="Auth layout" />} />
    </Route>
  </>
);
