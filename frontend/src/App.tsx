import { Route, Routes } from 'react-router-dom';
import { useHealth } from './api/health';
import { RedirectIfLoggedIn } from './auth/RedirectIfLoggedIn';
import { RequireAuth } from './auth/RequireAuth';
import { AuthLayout } from './layouts/AuthLayout';
import { NotFoundLayout } from './layouts/NotFoundLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { UserLayout } from './layouts/UserLayout';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import LoginPage from './pages/auth/LoginPage';
import { LoginPanel } from './pages/auth/LoginPanel';
import RegisterPage from './pages/auth/RegisterPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import { SecurityPanel } from './pages/auth/SecurityPanel';
import { SignUpPanel } from './pages/auth/SignUpPanel';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import AppHomePage from './pages/app/AppHomePage';
import LandingPage from './pages/landing/LandingPage';
import AboutPage from './pages/legal/AboutPage';
import PrivacyPage from './pages/legal/PrivacyPage';
import TermsPage from './pages/legal/TermsPage';
import { devRoutes } from './pages/dev/devRoutes';
import NotFoundPage from './pages/NotFoundPage';

function HomePage() {
  const { data, isLoading, isError } = useHealth();

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-title text-ink">FundBridge</h1>
      <p className="mt-2">Verified platform for fundraisers and investors.</p>

      <section className="mt-6 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-semibold text-ink">API status</h2>
        {isLoading && <p className="mt-2">Checking...</p>}
        {isError && <p className="mt-2 text-danger">Error: cannot reach the API.</p>}
        {data && (
          <ul className="mt-2">
            {Object.entries(data.data.services).map(([name, status]) => (
              <li key={name}>
                {name}:{' '}
                <strong className={status === 'up' ? 'text-green-ink' : 'text-danger'}>
                  {status}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Route>
      <Route element={<NotFoundLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<AuthLayout panel={<SignUpPanel />} />}>
        <Route element={<RedirectIfLoggedIn />}>
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>
      <Route element={<AuthLayout panel={<LoginPanel />} />}>
        <Route element={<RedirectIfLoggedIn />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>
      </Route>
      <Route element={<AuthLayout panel={<SecurityPanel />} />}>
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>
      <Route path="/app" element={<RequireAuth />}>
        <Route element={<UserLayout />}>
          <Route index element={<AppHomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
      <Route path="/status" element={<HomePage />} />
      {import.meta.env.DEV && devRoutes}
    </Routes>
  );
}
