import type { StartupProfile, Visibility } from '@prisma/client';

// Who is looking at a profile
export type Viewer = { isOwnTeam: boolean };

export type PrivacySection = 'basics' | 'team' | 'traction' | 'financials';

const visibilityOf = (profile: StartupProfile): Record<PrivacySection, Visibility> => ({
  basics: profile.privacyBasics,
  team: profile.privacyTeam,
  traction: profile.privacyTraction,
  financials: profile.privacyFinancials,
});

// The org's own team sees everything. Everyone else sees only PUBLIC sections for now.
// VERIFIED_INVESTORS needs verification badges (milestone 11) and CONNECTIONS_ONLY needs
// accepted connections (milestone 8). Until then they stay locked, which is the safe side.
export function canSee(visibility: Visibility, viewer: Viewer) {
  if (viewer.isOwnTeam) return true;
  return visibility === 'PUBLIC';
}

export function lockedSections(profile: StartupProfile, viewer: Viewer): PrivacySection[] {
  const visibility = visibilityOf(profile);
  const sections = Object.keys(visibility) as PrivacySection[];
  return sections.filter((section) => !canSee(visibility[section], viewer));
}
