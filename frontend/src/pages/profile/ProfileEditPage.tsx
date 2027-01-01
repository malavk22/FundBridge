import { useAuth } from '../../auth/AuthContext';
import InvestorEditPage from '../investor/InvestorEditPage';
import StartupEditPage from './StartupEditPage';

// /app/profile/edit/:tab shows the edit page that fits the organisation
export default function ProfileEditPage() {
  const { user } = useAuth();
  return user?.org?.kind === 'INVESTOR' ? <InvestorEditPage /> : <StartupEditPage />;
}
