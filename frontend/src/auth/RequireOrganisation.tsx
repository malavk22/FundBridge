import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

const ORG_ROLES = ['FOUNDER_OWNER', 'FOUNDER_MEMBER', 'INVESTOR_OWNER', 'INVESTOR_ANALYST'];

// Founders and investors without an organisation must set one up first. Use inside RequireAuth.
// Admins and verifiers never have one, so they pass.
export function RequireOrganisation() {
  const { user } = useAuth();
  if (user && ORG_ROLES.includes(user.role) && !user.org) {
    return <Navigate to="/app/onboarding/organisation" replace />;
  }
  return <Outlet />;
}
