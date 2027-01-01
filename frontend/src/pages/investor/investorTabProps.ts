import type { InvestorProfile } from '../../api/investors';

// What the page gives every investor tab
export type InvestorTabProps = {
  orgId: string;
  // null until the basics are saved for the first time
  profile: InvestorProfile | null;
  // false for a VIEWER: the fields are locked and there is no save
  canEdit: boolean;
  onDirty: (dirty: boolean) => void;
};
