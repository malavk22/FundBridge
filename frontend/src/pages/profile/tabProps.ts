import type { StartupProfile } from '../../api/startups';

// What the page gives every tab
export type TabProps = {
  orgId: string;
  orgName: string;
  // null until the basics are saved for the first time
  profile: StartupProfile | null;
  // false for a VIEWER: the fields are locked and there is no save
  canEdit: boolean;
  isOwner: boolean;
  // The tab reports unsaved changes, so the page can warn before they are lost
  onDirty: (dirty: boolean) => void;
};
