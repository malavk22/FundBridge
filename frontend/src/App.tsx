import { Navigate, Route, Routes } from 'react-router-dom';
import { RedirectIfLoggedIn } from './auth/RedirectIfLoggedIn';
import { RequireOrganisation } from './auth/RequireOrganisation';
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
import InvitePage from './pages/invite/InvitePage';
import OnboardingPage from './pages/onboarding/OnboardingPage';
import ProfileEditPage from './pages/profile/ProfileEditPage';
import InvestorViewPage from './pages/view/InvestorViewPage';
import StartupViewPage from './pages/view/StartupViewPage';
import SettingsPage from './pages/settings/SettingsPage';
import RoundPage from './pages/round/RoundPage';
import LandingPage from './pages/landing/LandingPage';
import AboutPage from './pages/legal/AboutPage';
import PrivacyPage from './pages/legal/PrivacyPage';
import TermsPage from './pages/legal/TermsPage';
import { devRoutes } from './pages/dev/devRoutes';
import NotFoundPage from './pages/NotFoundPage';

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
      <Route element={<AuthLayout />}>
        <Route path="/invite/:token" element={<InvitePage />} />
      </Route>
      <Route path="/app" element={<RequireAuth />}>
        <Route path="onboarding" element={<Navigate to="organisation" replace />} />
        <Route path="onboarding/:step" element={<OnboardingPage />} />
        <Route element={<RequireOrganisation />}>
          <Route element={<UserLayout />}>
            <Route index element={<AppHomePage />} />
            <Route path="profile/edit" element={<Navigate to="basics" replace />} />
            <Route path="profile/edit/:tab" element={<ProfileEditPage />} />
            <Route path="round" element={<RoundPage />} />
            <Route path="settings" element={<Navigate to="account" replace />} />
            <Route path="settings/:tab" element={<SettingsPage />} />
            <Route path="startups/:orgId" element={<StartupViewPage />} />
            <Route path="investors/:orgId" element={<InvestorViewPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Route>
      {import.meta.env.DEV && devRoutes}
    </Routes>
  );
}
